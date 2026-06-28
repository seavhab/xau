
import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { AnalysisData } from '../types';

interface EASignalPanelProps {
  data: AnalysisData;
}

const NEWS_SOURCES = ['BLOOMBERG_WIRE', 'REUTERS_ALPHA', 'GOLD_SENTINEL', 'FINANCIAL_TIMES', 'HSBC_ANALYTICS', 'CENTRAL_BANK_FEED'];

const EASignalPanel: React.FC<EASignalPanelProps> = ({ data }) => {
  const { eaParams, signal, globalNews, timestamp, bbStatus, fibLevel, volumeProfile } = data;
  const [countdown, setCountdown] = useState(180); // Linked to 3m auto-scan
  const [activeScraperSource, setActiveScraperSource] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown(prev => prev > 0 ? prev - 1 : 180);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Simulate news scraper activity
  useEffect(() => {
    const scraperTimer = setInterval(() => {
        setActiveScraperSource(prev => (prev + 1) % NEWS_SOURCES.length);
    }, 2500);
    return () => clearInterval(scraperTimer);
  }, []);

  if (!eaParams) return null;

  const copyConfig = () => {
    const configStr = `EA_INDICATOR: SIGNAL=${signal};ENTRY=${eaParams.entry};SL=${eaParams.sl};TP=${eaParams.tp};CONF=${eaParams.confidence}%;`;
    navigator.clipboard.writeText(configStr);
    toast.success("Indicator Configuration Copied to Clipboard.");
  };

  const getSignalColor = () => {
    if (signal === 'BUY') return 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10';
    if (signal === 'SELL') return 'text-red-400 border-red-500/30 bg-red-500/10';
    return 'text-slate-400 border-slate-700 bg-slate-800/50';
  };

  const triggers = globalNews.filter(n => n.impact === 'High' || n.impact === 'Medium').slice(0, 3);

  const formatCountdown = (s: number) => {
    const m = Math.floor(s / 60);
    const rs = s % 60;
    return `${m}:${rs < 10 ? '0' : ''}${rs}`;
  };

  return (
    <div className="bg-slate-900 border border-slate-700 rounded-[2.5rem] p-8 shadow-3xl overflow-hidden relative group">
      <div className="absolute inset-0 bg-blue-500/5 animate-pulse-slow pointer-events-none"></div>

      <div className="relative z-10">
        <div className="flex justify-between items-center mb-8 border-b border-slate-800 pb-6">
          <div className="flex items-center gap-4">
            <div className="p-2.5 bg-blue-500/20 rounded-2xl border border-blue-500/30 shadow-inner">
              <svg className="w-6 h-6 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <div>
                <h3 className="text-sm font-black text-white uppercase tracking-[0.2em] leading-none">EA Indicator Scan</h3>
                <span className="text-[9px] text-blue-500 font-black uppercase tracking-widest flex items-center gap-2 mt-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-ping"></span>
                    Neural Monitoring: Active
                </span>
            </div>
          </div>
          <div className="text-right">
              <span className="text-[10px] font-mono text-emerald-500 font-black uppercase block">NODE_SYNCHRONIZED</span>
              <span className="text-[9px] text-slate-600 font-mono uppercase tracking-widest">Next Intercept: {formatCountdown(countdown)}</span>
          </div>
        </div>

        {/* Live News Scraper Visualizer */}
        <div className="mb-8 bg-slate-950 border border-slate-800 rounded-3xl p-5 flex items-center justify-between shadow-inner">
            <div className="flex flex-col">
                <span className="text-[8px] font-black text-slate-600 uppercase tracking-[0.4em] mb-1">Interceptor Node</span>
                <span className="text-xs font-mono text-blue-400 font-black transition-all duration-300 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
                    {NEWS_SOURCES[activeScraperSource]}
                </span>
            </div>
            <div className="flex gap-1">
                {[...Array(6)].map((_, i) => (
                    <div key={i} className={`w-1.5 h-4 rounded-full transition-all duration-700 ${i <= activeScraperSource ? 'bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.6)]' : 'bg-slate-800'}`}></div>
                ))}
            </div>
        </div>

        <div className="grid grid-cols-2 gap-6 mb-8">
          <div className="bg-slate-800/60 p-5 rounded-3xl border border-slate-700 hover:border-blue-500/30 transition-all shadow-xl">
            <span className="text-[10px] text-slate-500 uppercase font-black block mb-2 tracking-widest">Target Entry</span>
            <span className="text-2xl font-mono text-white font-black">${eaParams.entry || '---'}</span>
          </div>
          <div className={`p-5 rounded-3xl border ${getSignalColor()} shadow-2xl transition-all`}>
            <span className="text-[10px] opacity-70 uppercase font-black block mb-2 tracking-widest">Bot Bias</span>
            <span className="text-2xl font-mono font-black">{signal}</span>
          </div>
          <div className="bg-slate-800/60 p-5 rounded-3xl border border-slate-700">
            <span className="text-[10px] text-slate-500 uppercase font-black block mb-2 tracking-widest">Critical SL</span>
            <span className="text-2xl font-mono text-red-400/90 font-black">${eaParams.sl || '---'}</span>
          </div>
          <div className="bg-slate-800/60 p-5 rounded-3xl border border-slate-700">
            <span className="text-[10px] text-slate-500 uppercase font-black block mb-2 tracking-widest">Projected TP</span>
            <span className="text-2xl font-mono text-emerald-400/90 font-black">${eaParams.tp || '---'}</span>
          </div>
        </div>

        {(bbStatus || fibLevel || volumeProfile) && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                {bbStatus && (
                    <div className="bg-slate-950/50 border border-slate-800 p-4 rounded-2xl flex flex-col gap-1">
                        <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest">BB Status</span>
                        <span className="text-[10px] font-mono text-blue-400 font-bold uppercase">{bbStatus}</span>
                    </div>
                )}
                {fibLevel && (
                    <div className="bg-slate-950/50 border border-slate-800 p-4 rounded-2xl flex flex-col gap-1">
                        <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest">Fib Level</span>
                        <span className="text-[10px] font-mono text-amber-400 font-bold uppercase">{fibLevel}</span>
                    </div>
                )}
                {volumeProfile && (
                    <div className="bg-slate-950/50 border border-slate-800 p-4 rounded-2xl flex flex-col gap-1">
                        <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest">Vol Profile</span>
                        <span className="text-[10px] font-mono text-emerald-400 font-bold uppercase">{volumeProfile}</span>
                    </div>
                )}
            </div>
        )}

        <div className="mb-8">
            <div className="flex justify-between items-center mb-4 px-1">
                <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">Latest Catalysts</h4>
                <span className="text-[9px] text-slate-700 font-mono">Verified: {timestamp}</span>
            </div>
            <div className="space-y-3">
                {triggers.length > 0 ? triggers.map((n, i) => (
                    <div key={i} className="text-[11px] text-slate-300 bg-slate-950/40 p-4 rounded-2xl border border-slate-800 flex flex-col gap-2 hover:border-slate-600 transition-colors cursor-default">
                        <div className="flex justify-between items-center">
                            <span className={`text-[8px] font-black px-2 py-0.5 rounded uppercase tracking-widest ${n.impact === 'High' ? 'bg-red-900/40 text-red-500 border border-red-500/30' : 'bg-slate-800 text-slate-500'}`}>{n.impact} Impact</span>
                            <span className="text-[8px] text-slate-600 uppercase font-black tracking-widest">{n.category}</span>
                        </div>
                        <span className="font-bold leading-relaxed uppercase tracking-tight line-clamp-2">{n.headline}</span>
                    </div>
                )) : (
                    <div className="py-10 text-center border-2 border-dashed border-slate-800 rounded-3xl">
                        <span className="text-[10px] font-black text-slate-700 uppercase tracking-widest animate-pulse">Waiting for intelligence triggers...</span>
                    </div>
                )}
            </div>
        </div>

        <button 
            onClick={copyConfig}
            className="w-full py-5 bg-gradient-to-r from-slate-800 to-slate-900 hover:from-blue-900/40 hover:to-slate-900 text-slate-200 text-[11px] font-black rounded-2xl border border-slate-700 hover:border-blue-500/50 transition-all flex items-center justify-center gap-3 uppercase tracking-[0.2em] shadow-2xl active:scale-95"
          >
            <svg className="w-5 h-5 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
            </svg>
            Bridge to Execution Node
          </button>
        
        <div className="mt-6 grid grid-cols-2 gap-4">
            <a 
                href="/api/trade/tradingview/indicator.pine"
                className="py-3 bg-slate-950 border border-slate-800 rounded-xl text-[9px] font-black uppercase tracking-widest text-slate-400 hover:text-blue-400 hover:border-blue-500/50 transition-all text-center flex items-center justify-center gap-2"
            >
                <span>📈</span> TV Webhook
            </a>
            <a 
                href="/api/trade/tradingview/strategy.pine"
                className="py-3 bg-slate-950 border border-slate-800 rounded-xl text-[9px] font-black uppercase tracking-widest text-slate-400 hover:text-amber-400 hover:border-amber-500/50 transition-all text-center flex items-center justify-center gap-2"
            >
                <span>📊</span> TV Strategy
            </a>
        </div>

        <p className="mt-6 text-[8px] text-slate-700 text-center uppercase tracking-[0.4em] font-black">
          XAUNEWS SENTINEL PROTOCOL V2.6 // SECURE_RELAY_OK
        </p>
      </div>
    </div>
  );
};

export default EASignalPanel;
