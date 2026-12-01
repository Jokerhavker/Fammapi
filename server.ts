import 'dotenv/config';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { google } from 'googleapis';

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Setup Gmail API client
  const initializeGmailClient = () => {
    try {
      const clientId = process.env.CLIENT_ID;
      const clientSecret = process.env.CLIENT_SECRET;
      const refreshToken = process.env.REFRESH_TOKEN;

      if (!clientId || !clientSecret || !refreshToken) {
        throw new Error('Google OAuth credentials not configured in environment.');
      }

      const auth = new google.auth.OAuth2(clientId, clientSecret);
      auth.setCredentials({ refresh_token: refreshToken });
      
      return google.gmail({ version: 'v1', auth });
    } catch (e: any) {
      console.warn('Gmail client not initialized:', e.message);
      return null;
    }
  };

  const getGmailClient = () => {
    const client = initializeGmailClient();
    if (!client) {
      throw new Error('Server improperly configured: missing Google OAuth variables.');
    }
    return client;
  };

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  // Vercel-like API route behavior
  app.get(['/api/fampay', '/fampay'], async (req, res) => {
    const id = ((req.query.id || req.query.utr || req.query.purpose) as string | undefined)?.trim();

    if (!id) {
      return res.status(400).json({ error: 'Provide UTR, Transaction ID, or Purpose via id=, utr=, or purpose= query parameters' });
    }

    try {
      const gmail = getGmailClient();

      const result = await gmail.users.messages.list({
        userId: 'me',
        q: `"${id}"`,
      });

      if (!result.data.messages?.length) {
        return res.json({
          query: id,
          results: [],
          found: false
        });
      }

      const messageId = result.data.messages[0].id;
      if (!messageId) {
        return res.json({
          query: id,
          results: [],
          found: false
        });
      }

      const msg = await gmail.users.messages.get({
        userId: 'me',
        id: messageId,
        format: 'full',
      });

      // Helper function to decode standard base64 and url-safe base64
      const decodeBase64 = (data: string) => {
        const cleaned = data.replace(/-/g, '+').replace(/_/g, '/');
        return Buffer.from(cleaned, 'base64').toString('utf-8');
      };

      // Helper function to recursively find and gather text/plain or text/html contents
      const extractParts = (part: any): string => {
        let text = '';
        if (part.body?.data) {
          text += decodeBase64(part.body.data) + '\n';
        }
        if (part.parts) {
          for (const subPart of part.parts) {
            text += extractParts(subPart);
          }
        }
        return text;
      };

      const rawBody = extractParts(msg.data.payload || {});

      // Helper function to clean HTML tags and normalise special entities to optimize regex matches
      const cleanBody = (text: string) => {
        let cleaned = text
          .replace(/&nbsp;/ig, ' ')
          .replace(/&amp;/ig, '&')
          .replace(/&lt;/ig, '<')
          .replace(/&gt;/ig, '>')
          .replace(/&quot;/ig, '"')
          .replace(/&#39;/ig, "'")
          .replace(/[\r\n]+/g, ' ');
        
        // Strip out HTML tags robustly
        cleaned = cleaned.replace(/<[^>]*>/g, ' ');
        // Collapse excess spaces
        return cleaned.replace(/\s+/g, ' ').trim();
      };

      const cleanBodyLines = (text: string) => {
        let cleaned = text
          .replace(/&nbsp;/ig, ' ')
          .replace(/&amp;/ig, '&')
          .replace(/&lt;/ig, '<')
          .replace(/&gt;/ig, '>')
          .replace(/&quot;/ig, '"')
          .replace(/&#39;/ig, "'")
          .replace(/<br\s*\/?>/gi, '\n')
          .replace(/<\/(?:tr|p|div|li|h[1-6]|table|section)>/gi, '\n');

        cleaned = cleaned.replace(/<[^>]*>/g, ' ');
        return cleaned
          .split(/[\r\n]+/)
          .map((line) => line.replace(/\s+/g, ' ').trim())
          .filter(Boolean)
          .join('\n');
      };

      const body = cleanBody(rawBody);
      const lineBody = cleanBodyLines(rawBody);

      // Attempt extracting details using multi-pattern regexes
      const amount = 
        body.match(/₹\s*([\d,.]+)/i)?.[1] || 
        body.match(/Rs\.?\s*([\d,.]+)/i)?.[1] || 
        body.match(/INR\s*([\d,.]+)/i)?.[1];
        
      const utr = 
        body.match(/UTR\s*:\s*(\d+)/i)?.[1] || 
        body.match(/Ref\s*(?:No|Number)?\s*:\s*(\d+)/i)?.[1] ||
        body.match(/UPI\s*Ref(?:\s*No)?\s*:\s*(\d+)/i)?.[1] ||
        body.match(/\b\d{12}\b/)?.[0]; // 12 digit standard Indian UPI reference

      const txn = 
        body.match(/Transaction\s*ID\s*:\s*([A-Z0-9]+)/i)?.[1] || 
        body.match(/Txn\s*ID\s*:\s*([A-Z0-9]+)/i)?.[1] ||
        body.match(/Fampay\s*Txn\s*:\s*([A-Z0-9]+)/i)?.[1];

      const sender = 
        body.match(/from\s+([A-Z\s]+?)(?=\s+(?:to|on|via|at|for|UTR|Ref)\b)/i)?.[1]?.trim() ||
        body.match(/Paid\s+by\s+([A-Z\s]+?)(?=\s+(?:to|on|via|at)\b)/i)?.[1]?.trim() ||
        body.match(/from\s+([A-Z\s]{2,30})/i)?.[1]?.trim();

      const rawPurpose =
        lineBody.match(/(?:^|\n)\s*Purpose\s*[:\-]\s*([^\n]+)/i)?.[1]?.trim() ||
        lineBody.match(/(?:^|\n)\s*Purpose\s*[:\-]\s*\n\s*([^\n]+)/i)?.[1]?.trim() ||
        body.match(/\bPurpose\s*[:\-]\s*(.+?)(?=\s+(?:Transaction\s*ID|Txn\s*ID|Date|Updated\s*Balance|Balance|UTR|Ref\s*(?:No|Number)?|UPI\s*Ref|Amount|Payment|Status)\b|$)/i)?.[1]?.trim() ||
        '';

      const purpose = /^(?:Transaction\s*ID|Txn\s*ID|Date|Updated\s*Balance|Balance|UTR|Ref\s*(?:No|Number)?|UPI\s*Ref|Amount|Payment|Status)\s*[:\-]/i.test(rawPurpose)
        ? ''
        : rawPurpose;

      // Parse date header or internalDate safely
      const headers = msg.data.payload?.headers || [];
      const dateHeader = headers.find((h: any) => h.name?.toLowerCase() === 'date')?.value || '';
      const internalDateMs = msg.data.internalDate ? parseInt(msg.data.internalDate, 10) : 0;
      const dateObj = dateHeader ? new Date(dateHeader) : (internalDateMs ? new Date(internalDateMs) : new Date());

      const formatCustomDate = (d: Date) => {
        try {
          if (isNaN(d.getTime())) return '';
          const day = d.getDate();
          const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
          const month = months[d.getMonth()];
          const year = d.getFullYear();
          const hours = String(d.getHours()).padStart(2, '0');
          const minutes = String(d.getMinutes()).padStart(2, '0');
          const seconds = String(d.getSeconds()).padStart(2, '0');
          return `${day} ${month} ${year} ${hours}:${minutes}:${seconds} `;
        } catch {
          return '';
        }
      };

      const formatCustomTime = (d: Date) => {
        try {
          if (isNaN(d.getTime())) return '';
          let hours = d.getHours();
          const minutes = String(d.getMinutes()).padStart(2, '0');
          const ampm = hours >= 12 ? 'PM' : 'AM';
          hours = hours % 12;
          hours = hours ? hours : 12;
          const hoursStr = String(hours).padStart(2, '0');
          return `${hoursStr}:${minutes} ${ampm}`;
        } catch {
          return '';
        }
      };

      const isFailed = /fail|decline|unsuccessful|reversed/i.test(body);
      const paymentStatus = isFailed ? "Failed" : "Success";

      return res.json({
        query: id,
        results: [
          {
            date: formatCustomDate(dateObj),
            money: amount || "0.0",
            name: sender || "Unknown",
            time: formatCustomTime(dateObj),
            txn_id: txn || "",
            utr: utr || "",
            purpose: purpose || "",
            Payment: paymentStatus
          }
        ],
        found: true
      });
    } catch (e: any) {
      console.error(e);
      let apiDisabled = false;
      let consoleUrl = '';
      const msgLower = (e.message || '').toLowerCase();
      
      if (
        msgLower.includes('has not been used') || 
        msgLower.includes('disabled') || 
        msgLower.includes('gmail.googleapis.com') ||
        e.code === 403
      ) {
        apiDisabled = true;
        const match = (e.message || '').match(/(https:\/\/console\S+)/i);
        if (match) {
          consoleUrl = match[1];
        } else {
          consoleUrl = 'https://console.cloud.google.com/apis/library/gmail.googleapis.com';
        }
      }

      return res.status(500).json({ 
        error: e.message,
        apiDisabled,
        consoleUrl
      });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Static production build
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
