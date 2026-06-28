
import React, { useState } from 'react';
import { NewsItem } from '../types';

interface GlobalNewsFeedProps {
  news: NewsItem[];
  onDraft?: (headline: string) => void;
  loading?: boolean;
}

const GlobalNewsFeed: React.FC<GlobalNewsFeedProps> = ({ news, onDraft, loading }) => {
  const [searchQuery, setSearchQuery] = useState<string>("");

  const visibleNews = news.filter(item => 
      item.headline.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700 shadow-lg mb-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-red-600/5 rounded-full blur-3xl pointer-events-none"></div>

        <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center mb-6 gap-3">
            <h3 className="text-slate-100 text-lg font-black uppercase tracking-tighter flex items-center gap-2">
                <span className="relative flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-red-600"></span>
                </span>
                BINANCE INSTITUTIONAL WIRE
            </h3>
            <input
                type="text"
                placeholder="Filter interceptions..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-slate-950 border border-slate-700 text-white text-[10px] font-black uppercase tracking-widest rounded-xl py-2 px-4 focus:outline-none focus:border-red-600 w-full sm:w-48 transition-all"
            />
        </div>
        
        <div className="space-y-4 min-h-[100px]">
            {loading ? (
                <div className="text-center py-10 text-slate-600 font-black text-xs animate-pulse uppercase tracking-[0.4em]">Synchronizing Satellites...</div>
            ) : visibleNews.length === 0 ? (
                <div className="text-center py-8 text-slate-600 text-[10px] font-black uppercase tracking-widest">Wire Silent</div>
            ) : (
                visibleNews.map((item, idx) => (
                    <div key={`${item.headline}-${idx}`} className="flex gap-4 items-start group animate-fade-in border-b border-slate-700/30 pb-4 last:border-0">
                        <div className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${item.impact === 'High' ? 'bg-red-600 shadow-[0_0_8px_#dc2626]' : 'bg-slate-600'}`}></div>
                        <div className="flex-grow">
                            <div className="flex items-center gap-2 mb-1">
                                <span className={`text-[8px] font-black uppercase tracking-widest ${item.impact === 'High' ? 'text-red-500' : 'text-slate-500'}`}>{item.impact} IMPACT</span>
                                <span className="text-[8px] text-slate-600 font-mono">[{item.category || 'BINANCE'}]</span>
                            </div>
                            <p className="text-sm text-slate-200 font-bold group-hover:text-white transition-colors leading-relaxed uppercase tracking-tight">{item.headline}</p>
                        </div>
                        <button 
                            onClick={() => onDraft?.(item.headline)}
                            className="bg-slate-700 hover:bg-red-600 text-white p-2 rounded-lg transition-all transform active:scale-90"
                            title="Verify Source"
                        >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                        </button>
                    </div>
                ))
            )}
        </div>
    </div>
  );
}

export default GlobalNewsFeed;
