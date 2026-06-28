
import React, { useState, useEffect } from 'react';
import { PriceData } from '../types';

interface PriceDisplayProps {
  data: PriceData;
}

const PriceDisplay: React.FC<PriceDisplayProps> = ({ data }) => {
  const isUp = data.change >= 0;
  const [tickHistory, setTickHistory] = useState<number[]>([]);

  // Update tick history for sparkline
  useEffect(() => {
      if (data.price === 0) return;
      setTickHistory(prev => {
          const newHistory = [...prev, data.price];
          // Keep last 30 ticks
          if (newHistory.length > 30) return newHistory.slice(newHistory.length - 30);
          return newHistory;
      });
  }, [data.timestamp, data.price]);

  // Generate Sparkline Path
  const getSparklinePath = () => {
      if (tickHistory.length < 2) return "";
      
      const min = Math.min(...tickHistory);
      const max = Math.max(...tickHistory);
      const range = max - min || 0.1;
      const width = 100; // Viewbox width
      const height = 40; // Viewbox height

      const points = tickHistory.map((price, i) => {
          const x = (i / (tickHistory.length - 1)) * width;
          const y = height - ((price - min) / range) * height;
          return `${x},${y}`;
      });

      return `M ${points.join(' L ')}`;
  };

  return (
    <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700 shadow-lg relative overflow-hidden group">
        {/* Background Decor */}
        <div className="absolute -right-6 -top-6 text-slate-700/20 transform rotate-12 group-hover:text-slate-700/30 transition-colors pointer-events-none">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-32 w-32" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
        </div>
        
        <div className="relative z-10">
            <div className="flex justify-between items-start mb-2">
                <h3 className="text-slate-400 text-xs font-bold uppercase tracking-widest flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full animate-pulse ${data.price > 0 ? 'bg-emerald-500' : 'bg-red-500'}`}></span>
                    <span className="uppercase">{data.symbol} LIVE</span>
                </h3>
                <div className="flex flex-col items-end">
                    <span className={`text-[8px] font-black px-2 py-0.5 rounded border uppercase tracking-wider flex items-center gap-1 ${data.price > 0 ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'}`}>
                        {data.price > 0 ? 'Relay Sync: OK' : 'Searching Hub...'}
                    </span>
                    <span className="text-[9px] text-slate-500 font-mono mt-1">
                        {new Date(data.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', second:'2-digit'})}
                    </span>
                </div>
            </div>
            
            <div className="flex items-baseline gap-2 mb-1">
                <span className={`text-4xl font-black tracking-tighter ${isUp ? 'text-emerald-400 drop-shadow-[0_0_15px_rgba(52,211,153,0.4)]' : 'text-red-400 drop-shadow-[0_0_15px_rgba(248,113,113,0.4)]'} transition-colors duration-300`}>
                    {data.price === 0 ? '----.--' : data.price.toFixed(2)}
                </span>
                <span className="text-xs text-slate-500 font-bold bg-slate-900 px-1.5 py-0.5 rounded uppercase">Spot</span>
            </div>

            {/* Sparkline Container */}
            <div className="h-10 w-full mb-3 opacity-50 relative">
                {tickHistory.length >= 2 && (
                    <svg viewBox="0 0 100 40" className="w-full h-full preserve-3d">
                        <path 
                            d={getSparklinePath()} 
                            fill="none" 
                            stroke={isUp ? '#34d399' : '#f87171'} 
                            strokeWidth="2" 
                            strokeLinecap="round" 
                            vectorEffect="non-scaling-stroke"
                        />
                    </svg>
                )}
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4 border-t border-slate-700/50 pt-3">
                <div>
                    <span className="text-[10px] text-slate-500 uppercase font-bold block mb-0.5">Bid Price</span>
                    <span className="text-lg font-mono text-slate-200 font-medium">{data.bid === 0 ? '----.--' : data.bid.toFixed(2)}</span>
                </div>
                <div>
                    <span className="text-[10px] text-slate-500 uppercase font-bold block mb-0.5">Ask Price</span>
                    <span className="text-lg font-mono text-slate-200 font-medium">{data.ask === 0 ? '----.--' : data.ask.toFixed(2)}</span>
                </div>
            </div>

            {/* Gold Gram Rates Section */}
            {data.grams && (
                <div className="space-y-2 mb-4">
                    <span className="text-[9px] text-slate-600 font-black uppercase tracking-widest block mb-2">Gram Valuation (USDT)</span>
                    <div className="grid grid-cols-4 gap-2">
                        <div className="bg-slate-900/50 p-2 rounded-lg border border-slate-700/50 text-center">
                            <span className="text-[7px] text-slate-500 font-black uppercase block">24K</span>
                            <span className="text-[10px] font-mono text-yellow-500 font-bold">${data.grams.k24.toFixed(2)}</span>
                        </div>
                        <div className="bg-slate-900/50 p-2 rounded-lg border border-slate-700/50 text-center">
                            <span className="text-[7px] text-slate-500 font-black uppercase block">22K</span>
                            <span className="text-[10px] font-mono text-slate-300 font-bold">${data.grams.k22.toFixed(2)}</span>
                        </div>
                        <div className="bg-slate-900/50 p-2 rounded-lg border border-slate-700/50 text-center">
                            <span className="text-[7px] text-slate-500 font-black uppercase block">21K</span>
                            <span className="text-[10px] font-mono text-slate-300 font-bold">${data.grams.k21.toFixed(2)}</span>
                        </div>
                        <div className="bg-slate-900/50 p-2 rounded-lg border border-slate-700/50 text-center">
                            <span className="text-[7px] text-slate-500 font-black uppercase block">18K</span>
                            <span className="text-[10px] font-mono text-slate-300 font-bold">${data.grams.k18.toFixed(2)}</span>
                        </div>
                    </div>
                </div>
            )}

            <div className={`flex items-center gap-3 p-3 rounded-xl border transition-colors duration-300 ${isUp ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-red-500/5 border-red-500/20'}`}>
                <div className={`p-2 rounded-lg ${isUp ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' : 'bg-red-500 text-white shadow-lg shadow-red-500/20'}`}>
                    {isUp ? (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
                    ) : (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6" /></svg>
                    )}
                </div>
                <div>
                    <div className={`text-lg font-black ${isUp ? 'text-emerald-400' : 'text-red-400'}`}>
                        {isUp ? '+' : ''}{data.change.toFixed(2)}
                    </div>
                    <div className={`text-xs font-mono font-bold ${isUp ? 'text-emerald-600' : 'text-red-600'}`}>
                        {isUp ? '+' : ''}{data.changePercent.toFixed(3)}% (24h)
                    </div>
                </div>
            </div>
            
            <div className="flex justify-between mt-3 text-[10px] font-mono text-slate-500 uppercase">
                <span>Low: {data.low.toFixed(2)}</span>
                <span className="text-blue-500 font-black">XAU.NEWS CORE</span>
                <span>High: {data.high.toFixed(2)}</span>
            </div>
        </div>
    </div>
  );
};

export default PriceDisplay;
