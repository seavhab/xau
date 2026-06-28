
import React, { useState, useEffect, useRef } from 'react';
import { PriceData } from '../types';

interface LivePriceBannerProps {
  data: PriceData;
  activeFeed?: 'SENTINEL' | 'PROXY' | 'OFFLINE' | 'BINANCE';
}

const LivePriceBanner: React.FC<LivePriceBannerProps> = ({ data, activeFeed = 'SENTINEL' }) => {
  const [tickDirection, setTickDirection] = useState<'up' | 'down' | 'none'>('none');
  const prevBidRef = useRef<number>(data.bid);

  // Handle price ticks
  useEffect(() => {
    if (data.bid > prevBidRef.current) {
        setTickDirection('up');
    } else if (data.bid < prevBidRef.current) {
        setTickDirection('down');
    }
    prevBidRef.current = data.bid;

    const timer = setTimeout(() => setTickDirection('none'), 300);
    return () => clearTimeout(timer);
  }, [data.bid]);

  const formatPrice = (p: number) => p.toFixed(2);

  return (
    <div className="bg-slate-900 border-b border-slate-800 py-3 relative overflow-hidden group">
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:20px_20px] opacity-20 pointer-events-none"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-4 relative z-10">
        
        <div className="flex items-center gap-6">
          <div className="flex items-baseline gap-2">
            <h2 className="text-xl font-black text-slate-100 tracking-tight flex items-center gap-2 uppercase">
                {data.symbol} 
                <span className={`text-[8px] px-2 py-0.5 rounded border uppercase tracking-widest font-black ${activeFeed === 'SENTINEL' ? 'bg-blue-600/10 text-blue-400 border-blue-500/20' : activeFeed === 'OFFLINE' ? 'bg-red-600/10 text-red-400 border-red-500/20' : 'bg-emerald-600/10 text-emerald-400 border-emerald-500/20'}`}>
                    {data.exchange || 'Binance Futures'}
                </span>
            </h2>
            <div className={`flex items-center gap-1 px-2 py-0.5 rounded ${
                data.change >= 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
            }`}>
               <span className="text-sm font-bold">
                 {data.change >= 0 ? '+' : ''}{data.change.toFixed(2)}
               </span>
               <span className="text-xs font-medium">
                 ({data.changePercent >= 0 ? '+' : ''}{data.changePercent.toFixed(2)}%)
               </span>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-8">
             <div className="flex flex-col">
                <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Bid</span>
                <span className={`text-2xl font-mono font-medium transition-colors duration-300 ${
                    tickDirection === 'up' ? 'text-emerald-400' : 
                    tickDirection === 'down' ? 'text-red-400' : 'text-white'
                }`}>
                    {formatPrice(data.bid)}
                </span>
             </div>
             
             <div className="flex flex-col">
                <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Ask</span>
                <span className="text-2xl font-mono font-medium text-slate-200">
                    {formatPrice(data.ask)}
                </span>
             </div>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-6 text-sm">
            <span className="text-[9px] font-black text-slate-600 uppercase tracking-[0.4em]">Sentinel Institutional Feed</span>
        </div>
      </div>
    </div>
  );
};

export default LivePriceBanner;
