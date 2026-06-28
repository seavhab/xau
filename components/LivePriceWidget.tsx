
import React, { useState, useEffect, useRef } from 'react';
import { PriceData } from '../types';

interface LivePriceWidgetProps {
  data: PriceData;
}

const LivePriceWidget: React.FC<LivePriceWidgetProps> = ({ data }) => {
  const [tick, setTick] = useState<'up' | 'down' | 'neutral'>('neutral');
  const [isBumping, setIsBumping] = useState(false);
  const prevPrice = useRef(data.price);

  useEffect(() => {
    if (data.price > prevPrice.current) {
      setTick('up');
      triggerBump();
    } else if (data.price < prevPrice.current) {
      setTick('down');
      triggerBump();
    }
    
    prevPrice.current = data.price;
    const timer = setTimeout(() => setTick('neutral'), 800);
    return () => clearTimeout(timer);
  }, [data.price]);

  const triggerBump = () => {
    setIsBumping(true);
    setTimeout(() => setIsBumping(false), 200);
  };

  const isPositive = data.change >= 0;
  
  // Split price for professional typography
  const priceStr = data.price.toFixed(2);
  const priceMain = priceStr.split('.')[0];
  const priceDecimal = priceStr.split('.')[1];

  const rangePos = data.low === data.high ? 50 : ((data.price - data.low) / (data.high - data.low)) * 100;

  return (
    <div className={`bg-slate-900 border transition-all duration-500 rounded-[2.5rem] p-6 sm:p-8 shadow-3xl relative overflow-hidden group ${
      tick === 'up' ? 'border-emerald-500/50 shadow-emerald-500/10' : 
      tick === 'down' ? 'border-red-500/50 shadow-red-500/10' : 'border-slate-700'
    }`}>
      {/* Neural Glow Overlay */}
      <div className={`absolute inset-0 transition-opacity duration-700 pointer-events-none ${
        tick === 'up' ? 'bg-emerald-500/5 opacity-100' : 
        tick === 'down' ? 'bg-red-500/5 opacity-100' : 'bg-transparent opacity-0'
      }`}></div>

      <div className="relative z-10">
        <div className="flex justify-between items-center mb-6 sm:mb-8">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-yellow-500 rounded-2xl flex items-center justify-center shadow-2xl overflow-hidden shrink-0 group-hover:scale-105 transition-transform duration-500">
              <img 
                src="https://xau.news/assets/img/xau%20news.png" 
                alt="XAU/USDT" 
                className="w-full h-full object-contain p-0"
              />
            </div>
            <div>
              <h3 className="text-[10px] sm:text-xs font-black text-white uppercase tracking-widest leading-none">TERMINAL EXECUTION</h3>
              <div className="flex items-center gap-1.5 mt-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <span className="text-[8px] font-bold text-slate-500 uppercase tracking-widest">Feed: XAU/USDT.BIN_F</span>
              </div>
            </div>
          </div>
          <div className="text-right hidden sm:block">
            <div className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
               tick === 'up' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
               tick === 'down' ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-slate-800 text-slate-500 border-slate-700'
            }`}>
              SYNC_ACTIVE
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="flex flex-col">
            <div className="flex items-center justify-between mb-1 overflow-hidden">
              <div className={`flex items-baseline transition-all duration-200 ease-out ${isBumping ? 'scale-105 translate-x-1' : 'scale-100'}`}>
                <span className={`text-5xl sm:text-7xl font-black tracking-tighter transition-colors duration-300 font-mono ${
                  tick === 'up' ? 'text-emerald-400' : tick === 'down' ? 'text-red-400' : 'text-white'
                }`}>
                  {priceMain}
                </span>
                <span className={`text-2xl sm:text-4xl font-black font-mono transition-colors duration-300 ${
                  tick === 'up' ? 'text-emerald-500' : tick === 'down' ? 'text-red-500' : 'text-slate-500'
                }`}>
                  .{priceDecimal}
                </span>
                
                {/* Trend Vector Icon */}
                <div className={`ml-4 transition-all duration-500 transform ${
                  tick === 'up' ? 'translate-y-[-4px] opacity-100' : 
                  tick === 'down' ? 'translate-y-[4px] opacity-100' : 'translate-y-0 opacity-0'
                }`}>
                   <svg className={`w-6 h-6 sm:w-8 sm:h-8 ${tick === 'up' ? 'text-emerald-400' : 'text-red-400'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={4} d={tick === 'up' ? "M5 10l7-7m0 0l7 7m-7-7v18" : "M19 14l-7 7m0 0l-7-7m7 7V3"} />
                   </svg>
                </div>
              </div>
              
              <div className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-2xl transition-all duration-500 ${
                isPositive ? 'bg-emerald-600 text-white shadow-emerald-900/40' : 'bg-red-600 text-white shadow-red-900/40'
              }`}>
                {isPositive ? '+' : ''}{data.changePercent.toFixed(2)}%
              </div>
            </div>
            
            <div className="flex items-center gap-2 px-1">
               <span className={`text-[10px] font-black uppercase tracking-widest ${isPositive ? 'text-emerald-500' : 'text-red-500'}`}>
                 {isPositive ? 'Market Bullish' : 'Market Bearish'} — {Math.abs(data.change).toFixed(2)} Volatility
               </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 py-6 border-y border-slate-800/60">
            <div className="space-y-1 group/node">
              <span className="text-[8px] font-black text-slate-600 uppercase tracking-[0.2em] block group-hover/node:text-slate-400 transition-colors">BID_LIQUIDITY</span>
              <span className="text-xl sm:text-2xl font-mono font-black text-slate-200">{data.bid.toFixed(2)}</span>
            </div>
            <div className="space-y-1 text-right group/node">
              <span className="text-[8px] font-black text-slate-600 uppercase tracking-[0.2em] block group-hover/node:text-slate-400 transition-colors">ASK_LIQUIDITY</span>
              <span className="text-xl sm:text-2xl font-mono font-black text-slate-200">{data.ask.toFixed(2)}</span>
            </div>
            <div className="col-span-2 flex justify-between items-center bg-slate-950/80 p-3.5 rounded-2xl border border-slate-800 shadow-inner">
               <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Network Spread</span>
               <span className="text-sm font-mono font-black text-yellow-500">{data.spread.toFixed(2)}</span>
            </div>
          </div>

          <div className="space-y-4">
             <div className="flex justify-between text-[8px] font-black text-slate-600 uppercase tracking-widest px-1">
               <span>L: {data.low.toFixed(1)}</span>
               <span className="text-slate-500">24H Range Discovery</span>
               <span>H: {data.high.toFixed(1)}</span>
             </div>
             <div className="w-full h-1.5 bg-slate-950 rounded-full border border-slate-800 overflow-hidden relative shadow-inner">
                <div 
                  className={`absolute top-0 bottom-0 w-8 blur-md transition-all duration-1000 ${tick === 'up' ? 'bg-emerald-500/60' : tick === 'down' ? 'bg-red-500/60' : 'bg-yellow-500/20'}`}
                  style={{ left: `${rangePos}%`, transform: 'translateX(-50%)' }}
                ></div>
                <div 
                  className={`absolute top-0 bottom-0 w-2 rounded-full transition-all duration-500 shadow-lg ${
                    tick === 'up' ? 'bg-emerald-400 shadow-emerald-500/50' : 
                    tick === 'down' ? 'bg-red-400 shadow-red-500/50' : 'bg-yellow-500 shadow-yellow-500/50'
                  }`}
                  style={{ left: `${rangePos}%`, transform: 'translateX(-50%)' }}
                ></div>
             </div>
          </div>
        </div>

        <div className="mt-8 pt-4 border-t border-slate-800/50 flex justify-between items-center text-[8px] font-mono text-slate-700 uppercase tracking-tighter">
            <span className="flex items-center gap-1.5">
                <div className="w-1 h-1 rounded-full bg-slate-700"></div>
                GATEWAY_OK
            </span>
            <span className="animate-pulse">LATENCY: 42MS</span>
            <span className="font-black text-slate-600">UTC: {new Date(data.timestamp).toLocaleTimeString()}</span>
        </div>
      </div>
      
      {/* CRT Scanline / Digital Noise Layer */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.1)_50%),linear-gradient(90deg,rgba(255,0,0,0.03),rgba(0,255,0,0.01),rgba(0,0,255,0.03))] bg-[length:100%_2px,3px_100%] pointer-events-none opacity-40"></div>
    </div>
  );
};

export default LivePriceWidget;
