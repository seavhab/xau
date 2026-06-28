
import React from 'react';

export interface TickerItem {
  id: string;
  header: string;
  description: string;
  source: string;
  time?: string;
}

interface IntelligenceTickerProps {
  items: TickerItem[];
  loading?: boolean;
}

const IntelligenceTicker: React.FC<IntelligenceTickerProps> = ({ items, loading }) => {
  const displayItems = items.length > 0 ? items : [
      { 
        id: 'system_active', 
        header: 'SYSTEM ACTIVE', 
        description: 'Monitoring global data streams for market intelligence...', 
        source: 'SYSTEM',
        time: 'LIVE'
      }
  ];

  // More robust item duplication for smooth marquee
  const tickerItems = [...displayItems, ...displayItems, ...displayItems, ...displayItems];

  return (
    <div className="w-full bg-slate-900 border-b border-slate-800 h-10 flex items-center overflow-hidden relative z-30 group/ticker">
        <div className="bg-blue-600 text-white text-[10px] font-black px-4 h-full flex items-center shrink-0 z-10 shadow-2xl shadow-blue-900/40 uppercase tracking-widest relative border-r border-blue-500/50">
            <div className="absolute inset-0 bg-blue-400 animate-pulse opacity-20"></div>
            <span className="mr-2 text-sm">📡</span> SCANNED INTELLIGENCE
        </div>
        
        <div className="flex-1 overflow-hidden relative h-full flex items-center bg-slate-950/80">
            <div 
                className={`flex items-center whitespace-nowrap ${items.length > 0 ? 'animate-marquee' : ''} group-hover/ticker:[animation-play-state:paused]`}
                style={{ animationDuration: '60s' }} 
            >
                {tickerItems.map((item, idx) => (
                    <div key={`${item.id}-${idx}`} className="flex items-center gap-3 mx-10 group cursor-default">
                        <span className="text-[9px] font-black text-blue-500 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20 uppercase">
                             {item.source}
                        </span>
                        <span className="text-xs font-black text-blue-400 group-hover:text-blue-300 transition-colors uppercase tracking-tighter">
                            {item.header}
                        </span>
                        <span className="text-slate-700 text-[10px]">•</span>
                        <span className="text-xs text-slate-400 group-hover:text-slate-200 transition-colors font-medium">
                            {item.description}
                        </span>
                        {item.time && <span className="text-[9px] text-slate-600 font-mono ml-1">[{item.time}]</span>}
                        <span className="text-slate-800 font-bold ml-4">/</span>
                    </div>
                ))}
            </div>
        </div>
    </div>
  );
};

export default IntelligenceTicker;
