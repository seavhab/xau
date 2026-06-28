
import React, { useEffect, useState, useRef } from 'react';
import { PriceData } from '../types';

interface MarketTickerCardProps {
  data: PriceData;
}

const MarketTickerCard: React.FC<MarketTickerCardProps> = ({ data }) => {
  const [direction, setDirection] = useState<'up' | 'down' | 'neutral'>('neutral');
  const prevPrice = useRef(data.bid);

  useEffect(() => {
    if (data.bid > prevPrice.current) setDirection('up');
    else if (data.bid < prevPrice.current) setDirection('down');
    
    prevPrice.current = data.bid;
    const timer = setTimeout(() => setDirection('neutral'), 800);
    return () => clearTimeout(timer);
  }, [data.bid]);

  const isPositive = data.change >= 0;

  return (
    <div className="bg-slate-900 border border-slate-700 rounded-[2rem] p-6 shadow-2xl relative overflow-hidden group">
      {/* Dynamic Glow Effect */}
      <div className={`absolute inset-0 transition-opacity duration-1000 blur-3xl opacity-10 pointer-events-none ${
        direction === 'up' ? 'bg-emerald-500' : direction === 'down' ? 'bg-red-500' : 'bg-transparent'
      }`}></div>

      <div className="relative z-10">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div>
            <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">{data.exchange || 'Institutional Terminal'}</h3>
          </div>
          <span className="text-[8px] bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded border border-blue-500/20 font-black uppercase">Live Node Hook</span>
        </div>

        <div className="flex flex-col mb-6">
          <div className="flex items-baseline gap-2">
            <span className={`text-5xl font-black tracking-tighter transition-all duration-300 font-mono ${
              direction === 'up' ? 'text-emerald-400 scale-105' : direction === 'down' ? 'text-red-400 scale-105' : 'text-white'
            }`}>
              {data.bid.toFixed(2)}
            </span>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">{data.symbol}</span>
          </div>
          
          <div className="flex items-center gap-3 mt-2">
            <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
              isPositive ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
            }`}>
              {isPositive ? '▲' : '▼'} {Math.abs(data.change).toFixed(2)}
            </div>
            <div className={`text-[10px] font-bold font-mono ${isPositive ? 'text-emerald-500' : 'text-red-500'}`}>
              ({isPositive ? '+' : ''}{data.changePercent.toFixed(2)}%)
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 pt-6 border-t border-slate-800">
          <div className="space-y-1">
            <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest block">Bid Level</span>
            <span className="text-sm font-mono font-bold text-slate-300">{data.bid.toFixed(2)}</span>
          </div>
          <div className="space-y-1 text-right">
            <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest block">Ask Level</span>
            <span className="text-sm font-mono font-bold text-slate-300">{data.ask.toFixed(2)}</span>
          </div>
          <div className="space-y-1">
            <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest block">Session High</span>
            <span className="text-sm font-mono font-bold text-slate-400">{data.high.toFixed(2)}</span>
          </div>
          <div className="space-y-1 text-right">
            <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest block">Session Low</span>
            <span className="text-sm font-mono font-bold text-slate-400">{data.low.toFixed(2)}</span>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-slate-800/50 flex justify-center">
            <span className="text-[9px] font-black text-slate-700 uppercase tracking-[0.4em] animate-pulse">Binance Futures Sync Active</span>
        </div>
      </div>

      {/* Grid Pattern Overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:15px_15px] opacity-[0.03] pointer-events-none"></div>
    </div>
  );
};

export default MarketTickerCard;
