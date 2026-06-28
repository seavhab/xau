
import React, { useMemo } from 'react';
import { NewsItem } from '../types';

interface NewsTickerProps {
  news: NewsItem[];
  loading: boolean;
  baseSpeed?: number; 
}

const NewsTicker: React.FC<NewsTickerProps> = ({ news, loading, baseSpeed = 10 }) => {
  const displayNews = useMemo(() => {
    if (news.length > 0) return news;
    return [
      { headline: "Scanning global markets...", impact: 'Low', region: "SYSTEM" },
      { headline: "Waiting for intelligence feed...", impact: 'Low', region: "SYSTEM" }
    ] as NewsItem[];
  }, [news]);

  // Triple duplicated for seamless infinite scroll
  const tickerItems = useMemo(() => [...displayNews, ...displayNews, ...displayNews], [displayNews]);
  
  const dynamicDuration = useMemo(() => {
      // Calculate velocity: Duration = (Total Width Pixels / Pixels per Second)
      // Estimate 250px per news item. Duration = (count * 250) / 100
      return Math.max(20, displayNews.length * 8);
  }, [displayNews.length]);

  return (
    <div className="w-full bg-slate-950 border-b border-slate-800 h-8 flex items-center overflow-hidden relative z-40">
        <div className="bg-red-600 text-white text-[10px] font-black px-3 h-full flex items-center shrink-0 z-10 shadow-lg shadow-red-900/20">
            <span className="animate-pulse mr-1">●</span> LIVE WIRE
        </div>
        
        <div className="flex-1 overflow-hidden relative h-full flex items-center">
            <div 
                className={`flex items-center whitespace-nowrap ${news.length > 0 ? 'animate-marquee' : ''}`}
                style={{ animationDuration: `${dynamicDuration}s` }}
            >
                {tickerItems.map((item, idx) => (
                    <div key={`${item.headline}-${idx}`} className="flex items-center gap-2 mx-8">
                        {item.region && (
                            <span className="text-[9px] font-black text-slate-500 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800 uppercase">
                                {item.region}
                            </span>
                        )}
                        <span className={`text-[11px] font-bold uppercase tracking-tight ${
                            item.impact === 'High' ? 'text-red-400' :
                            item.impact === 'Medium' ? 'text-orange-300' : 'text-slate-400'
                        }`}>
                            {item.headline}
                        </span>
                        <span className="text-slate-800 text-[10px] mx-2">/</span>
                    </div>
                ))}
            </div>
        </div>
        
        {loading && (
            <div className="absolute inset-y-0 right-0 w-48 bg-gradient-to-l from-slate-950 via-slate-950 to-transparent flex items-center justify-end pr-4 z-20">
                <span className="text-[9px] font-black text-yellow-500 animate-pulse uppercase tracking-widest">
                    Updating Stream...
                </span>
            </div>
        )}
    </div>
  );
};

export default NewsTicker;
