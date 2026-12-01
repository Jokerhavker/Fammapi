import React, { useState } from 'react';
import { 
  Search, 
  IndianRupee, 
  Hash, 
  Receipt, 
  User, 
  AlertCircle, 
  CheckCircle2, 
  Key, 
  FileText, 
  Clipboard, 
  ArrowRight, 
  Settings, 
  ExternalLink, 
  Check, 
  Info,
  HelpCircle
} from 'lucide-react';

export default function App() {
  const [transactionId, setTransactionId] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');
  const [apiDisabled, setApiDisabled] = useState(false);
  const [consoleUrl, setConsoleUrl] = useState('');
  const [activeTab, setActiveTab] = useState<'api_enable' | 'get_refresh_token' | 'env_vars'>('api_enable');
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [origin, setOrigin] = useState('https://app.com');

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      setOrigin(window.location.origin);
    }
  }, []);

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 2000);
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transactionId.trim()) return;

    setLoading(true);
    setError('');
    setResult(null);
    setApiDisabled(false);
    setConsoleUrl('');

    try {
      const res = await fetch(`/api/fampay?id=${encodeURIComponent(transactionId.trim())}`);
      const data = await res.json();

      if (!res.ok) {
        if (data.apiDisabled) {
          setApiDisabled(true);
          setConsoleUrl(data.consoleUrl || '');
        }
        throw new Error(data.error || 'Failed to fetch transaction details.');
      }

      setResult(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0d0e12] text-neutral-100 font-sans selection:bg-indigo-500/30">
      <div className="max-w-4xl mx-auto px-6 py-12">
        
        {/* Header */}
        <div className="mb-12 text-center">
          <div className="bg-indigo-500/10 text-indigo-400 p-4 rounded-3xl inline-flex mb-4 ring-1 ring-indigo-500/20">
            <Receipt className="w-10 h-10" />
          </div>
          <h1 className="text-4xl font-semibold tracking-tight text-white mb-2">Fampay Email Parser</h1>
          <p className="text-neutral-400 max-w-lg mx-auto text-sm md:text-base leading-relaxed">
            API and UI utility to fetch, decode, and parse Fampay transaction alerts from your Gmail inbox using UTR or Transaction ID.
          </p>
        </div>

        {/* Main Grid: Left is action/results, Right is interactive helper info */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Search & Results (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-neutral-900/60 border border-neutral-800 rounded-2xl p-6 backdrop-blur-md">
              <h2 className="text-lg font-medium text-white mb-4">Transaction Lookup</h2>
              <form onSubmit={handleSearch} className="space-y-4">
                <div className="relative">
                  <input
                    type="text"
                    className="w-full bg-neutral-950/80 border border-neutral-800 text-neutral-100 focus:border-indigo-500/50 rounded-xl px-5 py-3.5 pl-12 focus:outline-none focus:ring-1 focus:ring-indigo-500/50 transition-all font-mono text-sm placeholder:text-neutral-600 placeholder:font-sans"
                    placeholder="Enter UTR (12 digits), Txn ID (e.g., FMPY...), or Purpose"
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    disabled={loading}
                    id="transaction-input"
                  />
                  <Search className="w-5 h-5 text-neutral-500 absolute left-4 top-4" />
                </div>
                <button
                  type="submit"
                  disabled={loading || !transactionId.trim()}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/10"
                  id="lookup-button"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                      Parsing Gmail Inbox...
                    </>
                  ) : (
                    'Lookup Transaction'
                  )}
                </button>
              </form>
            </div>

            {/* Live API Endpoint Card */}
            <div className="bg-neutral-900/60 border border-neutral-800 rounded-2xl p-6 backdrop-blur-md space-y-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm font-semibold text-white">
                  <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse inline-block" />
                  Your Live JSON API Route
                </span>
                <span className="text-[10px] bg-emerald-500/10 text-emerald-400 font-bold px-2 py-0.5 rounded uppercase font-mono">
                  Active
                </span>
              </div>
              <p className="text-xs text-neutral-400 leading-relaxed font-sans">
                Send direct HTTP requests using any of these routes to fetch decoded Fampay email details as raw structured JSON:
              </p>

              <div className="space-y-3">
                {/* Route A - utr */}
                <div className="bg-neutral-950/80 p-3.5 rounded-xl border border-neutral-800/60 flex items-center justify-between gap-3 group">
                  <div className="min-w-0 flex-1">
                    <span className="text-[9px] text-indigo-400 font-mono uppercase tracking-wider block mb-0.5 font-bold">1. Query by UTR Parameter (?utr=)</span>
                    <code className="text-xs text-neutral-300 font-mono block truncate select-all">
                      {`${origin}/fampay?utr=YOUR_UTR_NUMBER`}
                    </code>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      onClick={() => handleCopy(`${origin}/fampay?utr=YOUR_UTR` || '123456789012', 'api_utr')}
                      className="p-1.5 hover:bg-neutral-800 text-neutral-400 hover:text-white rounded-lg transition-colors cursor-pointer"
                      title="Copy URL"
                    >
                      {copiedText === 'api_utr' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Clipboard className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <a
                      href={`${origin}/fampay?utr=YOUR_UTR`}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 hover:bg-neutral-800 text-neutral-400 hover:text-white rounded-lg transition-colors"
                      title="Open JSON in New Tab"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>

                {/* Route B - id */}
                <div className="bg-neutral-950/80 p-3.5 rounded-xl border border-neutral-800/60 flex items-center justify-between gap-3 group">
                  <div className="min-w-0 flex-1">
                    <span className="text-[9px] text-indigo-400 font-mono uppercase tracking-wider block mb-0.5 font-bold">2. Query by ID Parameter (?id=)</span>
                    <code className="text-xs text-neutral-300 font-mono block truncate select-all">
                      {`${origin}/fampay?id=YOUR_TRANSACTION_ID`}
                    </code>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      onClick={() => handleCopy(`${origin}/fampay?id=YOUR_TRANSACTION`, 'api_id')}
                      className="p-1.5 hover:bg-neutral-800 text-neutral-400 hover:text-white rounded-lg transition-colors cursor-pointer"
                      title="Copy URL"
                    >
                      {copiedText === 'api_id' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Clipboard className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <a
                      href={`${origin}/fampay?id=YOUR_TRANSACTION`}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 hover:bg-neutral-800 text-neutral-400 hover:text-white rounded-lg transition-colors"
                      title="Open JSON in New Tab"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>

                {/* Route C - purpose */}
                <div className="bg-neutral-950/80 p-3.5 rounded-xl border border-neutral-800/60 flex items-center justify-between gap-3 group">
                  <div className="min-w-0 flex-1">
                    <span className="text-[9px] text-indigo-400 font-mono uppercase tracking-wider block mb-0.5 font-bold">3. Query by Purpose Parameter (?purpose=)</span>
                    <code className="text-xs text-neutral-300 font-mono block truncate select-all">
                      {`${origin}/fampay?purpose=PURPOSE`}
                    </code>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      onClick={() => handleCopy(`${origin}/fampay?purpose=PURPOSE`, 'api_purpose')}
                      className="p-1.5 hover:bg-neutral-800 text-neutral-400 hover:text-white rounded-lg transition-colors cursor-pointer"
                      title="Copy URL"
                    >
                      {copiedText === 'api_purpose' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Clipboard className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <a
                      href={`${origin}/fampay?purpose=PURPOSE`}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 hover:bg-neutral-800 text-neutral-400 hover:text-white rounded-lg transition-colors"
                      title="Open JSON in New Tab"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Error States */}
            {error && (
              <div className="bg-red-500/5 border border-red-500/20 rounded-2xl p-5 space-y-4">
                <div className="flex gap-3 text-red-400">
                  <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-semibold text-red-300">Lookup Error</h4>
                    <p className="text-xs md:text-sm text-neutral-400 mt-1 leading-relaxed">{error}</p>
                  </div>
                </div>

                {apiDisabled && (
                  <div className="bg-neutral-950/50 rounded-xl p-4 border border-neutral-800/80 space-y-3">
                    <div className="flex items-start gap-2.5">
                      <Settings className="w-4.5 h-4.5 text-amber-500 mt-0.5 flex-shrink-0" />
                      <div className="text-xs text-neutral-300 leading-relaxed">
                        <strong className="text-amber-400">Gmail API has not been enabled</strong> in your Google console project. Click the button below to enable it.
                      </div>
                    </div>
                    {consoleUrl && (
                      <a
                        href={consoleUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 text-xs bg-indigo-600 hover:bg-indigo-500 text-white px-3.5 py-2 rounded-lg font-medium transition-colors"
                      >
                        Enable Gmail API Now
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                )}

                {error.includes('credentials') && (
                  <div className="bg-neutral-950/50 rounded-xl p-4 border border-neutral-800 text-xs text-neutral-400 leading-relaxed">
                    Make sure to set the environment secrets (<code className="text-indigo-400">CLIENT_ID</code>, <code className="text-indigo-400">CLIENT_SECRET</code>, and <code className="text-indigo-400">REFRESH_TOKEN</code>) inside the App Settings.
                  </div>
                )}
              </div>
            )}

            {/* Response Results */}
            {result && (
              <div className="transition-all duration-300">
                {(!result.results || result.results.length === 0) ? (
                  <div className="bg-neutral-900/40 border border-neutral-800/80 rounded-2xl p-8 text-center text-neutral-400">
                    <Receipt className="w-10 h-10 mx-auto text-neutral-600 mb-3" />
                    <p className="font-medium text-neutral-300 text-base">No matching email found</p>
                    <p className="text-xs text-neutral-500 mt-1.5 max-w-sm mx-auto leading-normal">
                      We searched for an email containing <code className="text-indigo-400 font-mono bg-indigo-500/10 px-1 rounded">{transactionId}</code> but didn't find any Gmail matches. Make sure the ID is correct and exists in your inbox.
                    </p>
                  </div>
                ) : (
                  <div className="bg-neutral-900/60 border border-neutral-800 rounded-2xl overflow-hidden shadow-xl" id="transaction-result-card">
                    
                    {/* Status header */}
                    <div className="p-6 border-b border-neutral-800 bg-neutral-900/20 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                      <div>
                        <div className="flex items-center gap-2 text-emerald-400 text-sm font-medium">
                          <CheckCircle2 className="w-4 h-4 ml-0.5" />
                          <span>Email Found & Decoded</span>
                        </div>
                        <p className="text-xs text-neutral-500 font-mono mt-1">ID Query: {result.query || transactionId}</p>
                      </div>

                      {result.results[0].money ? (
                        <div className="sm:text-right">
                          <span className="text-[10px] text-neutral-500 uppercase tracking-widest block mb-0.5 font-semibold">Amount parsed</span>
                          <span className="text-2xl font-bold text-white font-mono flex items-center sm:justify-end">
                            <span className="text-indigo-400 text-lg mr-0.5">₹</span>
                            {result.results[0].money}
                          </span>
                        </div>
                      ) : (
                        <div className="bg-neutral-800/50 px-3 py-1.5 rounded-lg text-xs text-neutral-500 italic">
                          Amount not matched
                        </div>
                      )}
                    </div>

                    {/* Parser output details */}
                    <div className="p-6 space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        
                        {/* Sender */}
                        <div className="bg-neutral-950/40 p-4 rounded-xl border border-neutral-800/50">
                          <div className="flex items-center gap-2 text-neutral-500 mb-2">
                            <User className="w-3.5 h-3.5" />
                            <span className="text-[10px] uppercase tracking-wider font-semibold">Sender / Payer</span>
                          </div>
                          <span className="text-sm font-medium text-neutral-200">
                            {result.results[0].name || <span className="text-neutral-600 italic text-xs">Not found in email</span>}
                          </span>
                        </div>

                        {/* UTR Number */}
                        <div className="bg-neutral-950/40 p-4 rounded-xl border border-neutral-800/50">
                          <div className="flex items-center gap-2 text-neutral-500 mb-2">
                            <Hash className="w-3.5 h-3.5" />
                            <span className="text-[10px] uppercase tracking-wider font-semibold">UTR / Ref Number</span>
                          </div>
                          <span className="text-sm font-mono text-neutral-200 block truncate">
                            {result.results[0].utr || <span className="text-neutral-600 italic text-xs">Not found in email</span>}
                          </span>
                        </div>
                      </div>

                      {/* Transaction ID & Purpose */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="bg-neutral-950/40 p-4 rounded-xl border border-neutral-800/50">
                          <div className="flex items-center gap-2 text-neutral-500 mb-2">
                            <Receipt className="w-3.5 h-3.5" />
                            <span className="text-[10px] uppercase tracking-wider font-semibold">Fampay Txn ID</span>
                          </div>
                          <span className="text-sm font-mono text-neutral-200 block break-all">
                            {result.results[0].txn_id || <span className="text-neutral-600 italic text-xs">Not found in email</span>}
                          </span>
                        </div>

                        <div className="bg-neutral-950/40 p-4 rounded-xl border border-neutral-800/50">
                          <div className="flex items-center gap-2 text-neutral-500 mb-2">
                            <FileText className="w-3.5 h-3.5" />
                            <span className="text-[10px] uppercase tracking-wider font-semibold">Purpose</span>
                          </div>
                          <span className="text-sm font-medium text-neutral-200 block break-words">
                            {result.results[0].purpose || <span className="text-neutral-600 italic text-xs">Not found in email</span>}
                          </span>
                        </div>
                      </div>

                      {/* Timestamp metadata */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Received Date */}
                        <div className="bg-neutral-950/40 p-4 rounded-xl border border-neutral-800/50">
                          <span className="text-[10px] text-neutral-500 uppercase tracking-wider font-semibold block mb-1">Message Date</span>
                          <span className="text-sm font-mono text-neutral-200">
                            {result.results[0].date || <span className="text-neutral-600 italic text-xs">Not available</span>}
                          </span>
                        </div>

                        {/* Received Time */}
                        <div className="bg-neutral-950/40 p-4 rounded-xl border border-neutral-800/50">
                          <span className="text-[10px] text-neutral-500 uppercase tracking-wider font-semibold block mb-1">Message Time</span>
                          <span className="text-sm font-mono text-neutral-200">
                            {result.results[0].time || <span className="text-neutral-600 italic text-xs">Not available</span>}
                          </span>
                        </div>
                      </div>

                      {/* Payment status line */}
                      <div className="bg-neutral-950/40 p-4 rounded-xl border border-neutral-800/50 flex justify-between items-center">
                        <span className="text-[10px] text-neutral-500 uppercase tracking-wider font-semibold">Payment Status</span>
                        <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                          result.results[0].Payment === 'Success' 
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25' 
                            : 'bg-red-500/10 text-red-500/25 border border-red-500/25'
                        }`}>
                          {result.results[0].Payment || 'Success'}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Column: Setup & Token Guide (5 cols) */}
          <div className="lg:col-span-5 bg-neutral-900/60 border border-neutral-800 rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-neutral-800 flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-semibold text-white">
                <Settings className="w-4 h-4 text-indigo-400 animate-pulse" />
                Setup & Guide
              </span>
              <span className="text-[11px] bg-indigo-500/10 text-indigo-400 px-2.5 py-0.5 rounded-full font-medium">
                Gmail API
              </span>
            </div>

            {/* Quick tabs */}
            <div className="flex border-b border-neutral-800/60 bg-neutral-950/20 p-1.5 gap-1.5">
              <button
                onClick={() => setActiveTab('api_enable')}
                className={`flex-1 text-center py-2 text-xs font-semibold rounded-lg transition-all ${
                  activeTab === 'api_enable'
                    ? 'bg-neutral-800 text-white'
                    : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/30'
                }`}
                id="tab-api-enable"
              >
                1. Enable API
              </button>
              <button
                onClick={() => setActiveTab('get_refresh_token')}
                className={`flex-1 text-center py-2 text-xs font-semibold rounded-lg transition-all ${
                  activeTab === 'get_refresh_token'
                    ? 'bg-neutral-800 text-white'
                    : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/30'
                }`}
                id="tab-refresh-token"
              >
                2. Refresh Token
              </button>
              <button
                onClick={() => setActiveTab('env_vars')}
                className={`flex-1 text-center py-2 text-xs font-semibold rounded-lg transition-all ${
                  activeTab === 'env_vars'
                    ? 'bg-neutral-800 text-white'
                    : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/30'
                }`}
                id="tab-env-vars"
              >
                3. App Secrets
              </button>
            </div>

            {/* Tab contents */}
            <div className="p-6 space-y-4">
              
              {/* Tab 1: API Enabling */}
              {activeTab === 'api_enable' && (
                <div className="space-y-4 text-xs md:text-sm text-neutral-300 leading-relaxed">
                  <h3 className="text-white font-medium text-sm flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-emerald-500" />
                    How to fix "Gmail API has not been used" error?
                  </h3>
                  <p>
                    When Google APIs return this, Google is simply telling you that your developer project does not have the <strong>Gmail service</strong> enabled.
                  </p>
                  
                  <div className="space-y-3 bg-neutral-950/50 p-4 rounded-xl border border-neutral-800">
                    <p className="font-semibold text-neutral-200 text-xs">Steps to enable:</p>
                    <ol className="list-decimal list-inside space-y-1.5 text-xs text-neutral-400">
                      <li>Go to Google developer console project dashboard.</li>
                      <li>
                        Enable the API directly of your project using this link:<br/>
                        <a 
                          href="https://console.cloud.google.com/apis/library/gmail.googleapis.com" 
                          target="_blank" 
                          rel="noreferrer" 
                          className="text-indigo-400 hover:underline inline-flex items-center gap-1 ml-4 mt-1 font-mono break-all"
                        >
                          Enable Gmail API Library 
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </li>
                      <li>Click the button "Enable".</li>
                      <li>Wait inside that screen for 1-2 minutes to let propagate!</li>
                    </ol>
                  </div>
                </div>
              )}

              {/* Tab 2: Obtaining a Refresh Token */}
              {activeTab === 'get_refresh_token' && (
                <div className="space-y-4 text-xs md:text-sm text-neutral-300 leading-relaxed">
                  <h3 className="text-white font-medium text-sm flex items-center gap-1.5">
                    <Key className="w-4 h-4 text-indigo-400" />
                    Step-by-step Refresh Token Guide
                  </h3>
                  <p>
                    To fetch Gmail messages without interactive screen prompts every time, Google uses a persistent <strong>Refresh Token</strong>.
                  </p>

                  <div className="space-y-3.5 bg-neutral-950/50 p-4 rounded-xl border border-neutral-800 text-xs">
                    <div>
                      <span className="font-bold text-neutral-300 block mb-1">Step A: Setup Consent & Credentials</span>
                      <p className="text-neutral-400 leading-normal">
                        Go to your GCP credentials panel, find your Web Application credential, and set the <strong>Authorized Redirect URI</strong> to exactly:
                      </p>
                      <div className="flex items-center gap-2 mt-1.5">
                        <code className="bg-neutral-900 border border-neutral-800 px-2 py-1 text-indigo-400 rounded block font-mono select-all flex-1 text-[10px]">
                          https://developers.google.com/oauthplayground
                        </code>
                        <button 
                          onClick={() => handleCopy('https://developers.google.com/oauthplayground', 'redirect_uri')}
                          className="p-1 px-2 hover:bg-neutral-800 text-neutral-500 hover:text-white rounded transition-colors"
                          title="Copy Link"
                        >
                          {copiedText === 'redirect_uri' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Clipboard className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-neutral-850">
                      <span className="font-bold text-neutral-300 block mb-1">Step B: Obtain Refresh Token via Playground</span>
                      <ol className="list-decimal list-inside space-y-1.5 text-neutral-400">
                        <li>
                          Open{' '}
                          <a href="https://developers.google.com/oauthplayground" target="_blank" rel="noreferrer" className="text-indigo-400 hover:underline inline-flex items-center gap-0.5 font-bold">
                            Google OAuth Playground
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </li>
                        <li>Click the <strong>Gear icon</strong> on top right.</li>
                        <li>Check "Use your own OAuth credentials".</li>
                        <li>Paste your <strong>OAuth CLIENT_ID</strong> and <strong>CLIENT_SECRET</strong>.</li>
                        <li>
                          In Scope Input (left side bottom), type:<br/>
                          <div className="flex items-center gap-1.5 my-1">
                            <code className="bg-neutral-900 border border-neutral-800 px-1.5 py-0.5 text-neutral-300 rounded font-mono text-[9px] flex-1">
                              https://www.googleapis.com/auth/gmail.readonly
                            </code>
                            <button 
                              onClick={() => handleCopy('https://www.googleapis.com/auth/gmail.readonly', 'scope')}
                              className="p-1 hover:bg-neutral-800 text-neutral-500 hover:text-white rounded transition-colors"
                            >
                              {copiedText === 'scope' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Clipboard className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </li>
                        <li>Click the blue <strong>Authorize APIs</strong> button and select your Google/Gmail Account.</li>
                        <li>Click <strong>Exchange authorization code for tokens</strong>.</li>
                        <li>Copy the generated <strong>Refresh Token</strong>!</li>
                      </ol>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 3: Environment Variables configuration info */}
              {activeTab === 'env_vars' && (
                <div className="space-y-4 text-xs md:text-sm text-neutral-300 leading-relaxed">
                  <h3 className="text-white font-medium text-sm">
                    Configure Keys in environment
                  </h3>
                  <p>
                    Keep all OAuth client values perfectly encrypted as environment secrets in your server configuration.
                  </p>

                  <div className="space-y-2 bg-neutral-950/50 p-4 rounded-xl border border-neutral-800 text-xs text-neutral-400">
                    <div className="space-y-1">
                      <strong className="text-neutral-200">CLIENT_ID</strong>
                      <p>Your Google API desktop / web application client ID.</p>
                    </div>
                    <div className="space-y-1 pt-2 border-t border-neutral-850">
                      <strong className="text-neutral-200">CLIENT_SECRET</strong>
                      <p>Your Google Cloud App client secret code.</p>
                    </div>
                    <div className="space-y-1 pt-2 border-t border-neutral-850">
                      <strong className="text-neutral-200">REFRESH_TOKEN</strong>
                      <p>Persistent authorization exchange token fetched from Google OAuth Playground.</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
