import React, { useState, useEffect, useMemo } from 'react';
import { AnalysisData, NewsItem } from '../types';

interface EANewsTerminalProps {
  data: AnalysisData | null;
  loading: boolean;
}

const EANewsTerminal: React.FC<EANewsTerminalProps> = ({ data, loading }) => {
  const [logs, setLogs] = useState<{ id: string; text: string; time: string; type: 'info' | 'indicator' | 'breaking' }[]>([]);

  const technicalKeywords = ['RSI', 'MACD', 'Gold', 'USDT', 'Entry', 'SL', 'TP', 'Resistance', 'Support', 'Overbought', 'Oversold', 'Divergence'];

  useEffect(() => {
    if (!data) return;

    setLogs(prev => {
      // Check if we already have logs for this timestamp to avoid duplicates (e.g. from StrictMode or rapid updates)
      if (prev.some(log => log.id.startsWith(`${data.timestampValue}-`))) {
        return prev;
      }

      const newLogs = data.globalNews.map((n, i) => ({
        id: `${data.timestampValue}-${i}`,
        text: n.headline,
        time: new Date().toLocaleTimeString([], { hour12: false }),
        // Explicitly cast 'type' to the union type expected by state to fix Error on line 26
        type: (n.impact === 'High' ? 'breaking' : 'indicator') as 'info' | 'indicator' | 'breaking'
      }));

      return [...newLogs, ...prev].slice(0, 50);
    });
  }, [data?.timestampValue]);

  const highlightText = (text: string) => {
    const parts = text.split(new RegExp(`(${technicalKeywords.join('|')})`, 'gi'));
    return parts.map((part, i) => (
      technicalKeywords.some(kw => kw.toLowerCase() === part.toLowerCase()) ? 
        <span key={i} className="text-blue-400 font-black px-1 bg-blue-500/10 rounded uppercase">{part}</span> : 
        part
    ));
  };

  return (
    <div className="bg-slate-900 border border-slate-700 rounded-[2.5rem] p-8 shadow-3xl h-[400px] flex flex-col relative overflow-hidden group">
      {/* Digital Scanline Effect */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.1)_50%),linear-gradient(90deg,rgba(255,0,0,0.03),rgba(0,255,0,0.01),rgba(0,0,255,0.03))] bg-[length:100%_2px,3px_100%] pointer-events-none opacity-40"></div>
      
      <div className="relative z-10 flex flex-col h-full">
        <div className="flex justify-between items-center mb-6 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-600/10 rounded-xl flex items-center justify-center border border-blue-500/20 text-blue-400 shadow-inner">
                    <svg className="w-5 h-5 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                </div>
                <div>
                    <h3 className="text-xs font-black text-white uppercase tracking-widest">EA Technical Wire</h3>
                    <div className="flex items-center gap-1.5 mt-1">
                        <span className={`w-1.5 h-1.5 rounded-full ${loading ? 'bg-amber-500 animate-ping' : 'bg-emerald-500'}`}></span>
                        <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest">
                            {loading ? 'Intercepting News...' : 'Scan Node Online'}
                        </span>
                    </div>
                </div>
            </div>
            <div className="text-right">
                <span className="text-[9px] font-mono text-slate-600 uppercase block">Terminal Log v3.2</span>
                <span className="text-[8px] font-mono text-blue-500/80 uppercase">Buffer: {logs.length}/50</span>
            </div>
        </div>

        <div className="flex-grow overflow-y-auto custom-scrollbar space-y-4 pr-2 font-mono text-[11px] leading-relaxed">
            {logs.map((log) => (
                <div key={log.id} className="flex gap-4 animate-fade-in border-l-2 border-slate-800 pl-4 py-1 hover:bg-slate-800/20 transition-colors rounded-r-lg group/log">
                    <span className="text-slate-600 shrink-0 font-bold">[{log.time}]</span>
                    <div className="flex-grow">
                        <span className={`${log.type === 'breaking' ? 'text-red-500 font-black' : 'text-slate-400'}`}>
                            {log.type === 'breaking' && <span className="mr-2">CRITICAL_ALERT:</span>}
                            {highlightText(log.text)}
                        </span>
                    </div>
                </div>
            ))}
            
            {logs.length === 0 && !loading && (
                <div className="h-full flex flex-col items-center justify-center gap-4 opacity-20">
                    <div className="text-4xl">🛰️</div>
                    <p className="text-[10px] font-black uppercase tracking-[0.5em]">Awaiting Technical Dispatches...</p>
                </div>
            )}

            {loading && logs.length === 0 && (
                <div className="space-y-4 animate-pulse">
                    {[1, 2, 3, 4].map(i => (
                        <div key={i} className="flex gap-4 border-l-2 border-slate-800 pl-4 py-1">
                            <div className="w-16 h-3 bg-slate-800 rounded"></div>
                            <div className="w-full h-3 bg-slate-800 rounded"></div>
                        </div>
                    ))}
                </div>
            )}
        </div>

        <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
                <span className="text-[8px] font-black text-slate-700 uppercase tracking-widest">Direct Link: XAU/BINANCE</span>
            </div>
            <div className="flex gap-1.5">
                {[...Array(5)].map((_, i) => (
                    <div key={i} className={`w-1 h-3 rounded-full ${i < (logs.length % 5 + 1) ? 'bg-blue-500 shadow-[0_0_5px_#3b82f6]' : 'bg-slate-800'}`}></div>
                ))}
            </div>
        </div>
      </div>
    </div>
  );
};

export default EANewsTerminal;