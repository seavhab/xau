
import React, { useState, useEffect } from 'react';
import { AnalysisData } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { Rss, Copy, Terminal, Share2, ExternalLink, ShieldCheck, Zap } from 'lucide-react';

const RssPage: React.FC = () => {
  const [xmlContent, setXmlContent] = useState<string>("");
  const [history, setHistory] = useState<AnalysisData[]>([]);
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'visual' | 'raw'>('visual');

  useEffect(() => {
    const historyStr = localStorage.getItem('xau_saved_analyses');
    const savedHistory: AnalysisData[] = historyStr ? JSON.parse(historyStr) : [];
    
    // Sort by newest first
    const sorted = [...savedHistory].sort((a, b) => b.timestampValue - a.timestampValue);
    setHistory(sorted);

    let items = '';
    sorted.forEach(scan => {
        scan.globalNews.forEach((news, idx) => {
            const pubDate = new Date(scan.timestampValue).toUTCString();
            const sourceLink = scan.sources[0]?.web?.uri || "https://xau.news";
            const category = news.category || "MARKET_ALPHA";
            
            items += `
    <item>
      <title><![CDATA[[${news.impact}] ${news.headline}]]></title>
      <link>${sourceLink}</link>
      <description><![CDATA[Sentinel Signal: ${scan.signal} | Sentiment: ${scan.sentimentScore}% | Trend: ${scan.trend}]]></description>
      <pubDate>${pubDate}</pubDate>
      <category>${category}</category>
      <guid isPermaLink="false">xau-node-${scan.timestampValue}-${idx}</guid>
    </item>`;
        });
    });

    const rssTemplate = `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>XAU.NEWS | Institutional Intelligence RSS</title>
    <link>https://xau.news</link>
    <description>Raw verified gold market technical triggers and news intercepts.</description>
    <language>en-us</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="https://xau.news/#/rss/" rel="self" type="application/rss+xml" />
    ${items}
  </channel>
</rss>`;

    setXmlContent(rssTemplate);
  }, []);

  const handleCopy = () => {
    navigator.clipboard.writeText(xmlContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#050505] text-slate-300 font-sans selection:bg-emerald-500/30">
      <div className="max-w-6xl mx-auto px-6 py-12">
        {/* Header Section */}
        <header className="mb-16">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
              <Rss className="w-6 h-6 text-emerald-500" />
            </div>
            <div>
              <h1 className="text-4xl font-black text-white tracking-tighter uppercase">Intelligence <span className="text-emerald-500">Relay</span></h1>
              <p className="text-slate-500 text-sm font-mono uppercase tracking-widest">Protocol: RSS_FEED_V4.2 // Node: Sentinel_Hub</p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 backdrop-blur-sm">
              <div className="flex items-center gap-2 mb-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Verification</span>
              </div>
              <p className="text-xl font-bold text-white">Institutional Grade</p>
              <p className="text-xs text-slate-500 mt-1">All feed items are cross-referenced with institutional wires.</p>
            </div>
            <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 backdrop-blur-sm">
              <div className="flex items-center gap-2 mb-2">
                <Zap className="w-4 h-4 text-yellow-500" />
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Latency</span>
              </div>
              <p className="text-xl font-bold text-white">Sub-Second</p>
              <p className="text-xs text-slate-500 mt-1">Direct intercept from global news nodes and AI scanners.</p>
            </div>
            <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 backdrop-blur-sm">
              <div className="flex items-center gap-2 mb-2">
                <Terminal className="w-4 h-4 text-blue-500" />
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Integration</span>
              </div>
              <p className="text-xl font-bold text-white">API Ready</p>
              <p className="text-xs text-slate-500 mt-1">Standard RSS 2.0 format for easy integration into custom bots.</p>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <div className="bg-slate-900/30 border border-slate-800 rounded-[2.5rem] overflow-hidden backdrop-blur-md shadow-2xl">
          {/* Tabs */}
          <div className="flex items-center justify-between px-8 py-6 border-b border-slate-800 bg-slate-950/50">
            <div className="flex gap-8">
              <button 
                onClick={() => setActiveTab('visual')}
                className={`text-xs font-black uppercase tracking-widest transition-all pb-2 border-b-2 ${activeTab === 'visual' ? 'text-emerald-400 border-emerald-500' : 'text-slate-500 border-transparent hover:text-slate-300'}`}
              >
                Visual Feed
              </button>
              <button 
                onClick={() => setActiveTab('raw')}
                className={`text-xs font-black uppercase tracking-widest transition-all pb-2 border-b-2 ${activeTab === 'raw' ? 'text-emerald-400 border-emerald-500' : 'text-slate-500 border-transparent hover:text-slate-300'}`}
              >
                Raw XML
              </button>
            </div>
            
            <button 
              onClick={handleCopy}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 text-[10px] font-black uppercase tracking-widest hover:bg-emerald-400 transition-all active:scale-95 shadow-lg shadow-emerald-500/20"
            >
              {copied ? <Zap className="w-3 h-3 fill-current" /> : <Copy className="w-3 h-3" />}
              {copied ? "Copied!" : "Copy XML Buffer"}
            </button>
          </div>

          <div className="p-8">
            <AnimatePresence mode="wait">
              {activeTab === 'visual' ? (
                <motion.div 
                  key="visual"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  {history.length > 0 ? (
                    history.map((scan, sIdx) => (
                      <div key={sIdx} className="space-y-4">
                        <div className="flex items-center gap-4 mb-2">
                          <div className="h-px flex-grow bg-slate-800"></div>
                          <span className="text-[10px] font-mono text-slate-600 uppercase tracking-widest">{new Date(scan.timestampValue).toLocaleString()}</span>
                          <div className="h-px flex-grow bg-slate-800"></div>
                        </div>
                        {scan.globalNews.map((news, nIdx) => (
                          <div key={nIdx} className="group bg-slate-950/50 border border-slate-800/50 rounded-2xl p-6 hover:border-emerald-500/30 transition-all hover:shadow-xl hover:shadow-emerald-500/5">
                            <div className="flex items-start justify-between gap-4">
                              <div className="space-y-3">
                                <div className="flex items-center gap-3">
                                  <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest ${
                                    news.impact === 'High' ? 'bg-rose-500/10 text-rose-500' :
                                    news.impact === 'Medium' ? 'bg-amber-500/10 text-amber-500' :
                                    'bg-blue-500/10 text-blue-500'
                                  }`}>
                                    {news.impact} Impact
                                  </span>
                                  <span className="text-[9px] font-mono text-slate-600 uppercase tracking-widest">{news.category || 'MARKET_ALPHA'}</span>
                                </div>
                                <h3 className="text-xl font-bold text-white group-hover:text-emerald-400 transition-colors leading-tight">{news.headline}</h3>
                                <div className="flex items-center gap-4 text-[10px] font-mono text-slate-500 uppercase tracking-tighter">
                                  <span className="flex items-center gap-1"><Zap className="w-3 h-3 text-yellow-500" /> Signal: <span className="text-white">{scan.signal}</span></span>
                                  <span className="flex items-center gap-1"><Zap className="w-3 h-3 text-emerald-500" /> Sentiment: <span className="text-white">{scan.sentimentScore}%</span></span>
                                </div>
                              </div>
                              <div className="flex flex-col gap-2">
                                <button className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-500 hover:text-white transition-all">
                                  <Share2 className="w-4 h-4" />
                                </button>
                                <a 
                                  href={scan.sources[0]?.web?.uri || "#"} 
                                  target="_blank" 
                                  rel="noreferrer"
                                  className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-500 hover:text-white transition-all"
                                >
                                  <ExternalLink className="w-4 h-4" />
                                </a>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ))
                  ) : (
                    <div className="flex flex-col items-center justify-center py-20 text-center">
                      <div className="w-16 h-16 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center mb-6">
                        <Rss className="w-8 h-8 text-slate-700" />
                      </div>
                      <h4 className="text-lg font-bold text-white mb-2">No Intelligence Logged</h4>
                      <p className="text-slate-500 text-sm max-w-xs mx-auto">The Sentinel Node has not yet intercepted any market analysis data for this session.</p>
                    </div>
                  )}
                </motion.div>
              ) : (
                <motion.div 
                  key="raw"
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  className="bg-black/50 rounded-2xl p-8 border border-slate-800 font-mono text-[11px] leading-relaxed text-emerald-500/80 overflow-x-auto selection:bg-emerald-500/30"
                >
                  <pre className="whitespace-pre-wrap break-all">
                    {xmlContent}
                  </pre>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Footer Info */}
        <footer className="mt-12 flex flex-col md:flex-row justify-between items-center gap-6 px-4">
          <div className="flex items-center gap-6 text-[10px] font-mono text-slate-600 uppercase tracking-widest">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
              <span>Status: Operational</span>
            </div>
            <span>Node: Sentinel_Relay_Alpha</span>
            <span>Uptime: 99.99%</span>
          </div>
          
          <div className="flex items-center gap-4">
            <span className="text-[10px] font-mono text-slate-600 uppercase tracking-widest">Powered by Sentinel Intelligence Grid</span>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default RssPage;
