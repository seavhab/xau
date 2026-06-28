import React, { useState, useEffect, useRef, useCallback } from 'react';

interface MarketAsset {
  symbol: string;
  name: string;
  price: number;
  changePercent: number;
  category: 'Metals' | 'Forex' | 'Indices' | 'Crypto' | 'Energy';
  weight: number; 
}

interface BubbleState extends MarketAsset {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  mass: number;
}

const ASSET_LIST: MarketAsset[] = [
    { symbol: 'XAU', name: 'Gold', price: 2742.50, changePercent: 0.56, category: 'Metals', weight: 6.5 },
    { symbol: 'BTC', name: 'Bitcoin', price: 68450.00, changePercent: 2.10, category: 'Crypto', weight: 5.2 },
    { symbol: 'SPX', name: 'S&P 500', price: 5850.10, changePercent: 0.85, category: 'Indices', weight: 4.8 },
    { symbol: 'XAG', name: 'Silver', price: 32.40, changePercent: 1.25, category: 'Metals', weight: 3.5 },
    { symbol: 'ETH', name: 'Ethereum', price: 2640.00, changePercent: 1.45, category: 'Crypto', weight: 3.8 },
    { symbol: 'NDX', name: 'Nasdaq', price: 20400.20, changePercent: 1.15, category: 'Indices', weight: 4.2 },
    { symbol: 'DXY', name: 'USD Index', price: 104.20, changePercent: -0.15, category: 'Forex', weight: 3.0 },
    { symbol: 'EUR', name: 'Euro', price: 1.0850, changePercent: 0.12, category: 'Forex', weight: 2.8 },
    { symbol: 'JPY', name: 'Yen', price: 152.40, changePercent: 0.35, category: 'Forex', weight: 2.6 },
    { symbol: 'GBP', name: 'Pound', price: 1.2950, changePercent: 0.05, category: 'Forex', weight: 2.5 },
    { symbol: 'WTI', name: 'Crude Oil', price: 71.50, changePercent: -2.80, category: 'Energy', weight: 3.4 },
    { symbol: 'US10Y', name: 'US 10Y', price: 4.25, changePercent: 1.50, category: 'Forex', weight: 2.9 },
    { symbol: 'SOL', name: 'Solana', price: 172.50, changePercent: 4.20, category: 'Crypto', weight: 3.2 },
    { symbol: 'AAPL', name: 'Apple', price: 231.40, changePercent: 0.45, category: 'Indices', weight: 3.5 },
    { symbol: 'NVDA', name: 'Nvidia', price: 135.20, changePercent: -1.20, category: 'Indices', weight: 4.0 },
    { symbol: 'TSLA', name: 'Tesla', price: 250.20, changePercent: -3.50, category: 'Indices', weight: 3.2 },
    { symbol: 'XPT', name: 'Platinum', price: 1020.00, changePercent: 0.10, category: 'Metals', weight: 1.8 },
    { symbol: 'AUD', name: 'Aussie', price: 0.6650, changePercent: -0.40, category: 'Forex', weight: 1.7 },
    { symbol: 'CAD', name: 'Loonie', price: 1.3850, changePercent: 0.25, category: 'Forex', weight: 1.6 },
    { symbol: 'BNB', name: 'Binance', price: 595.00, changePercent: 1.10, category: 'Crypto', weight: 2.2 },
];

const MarketHeatmap: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [bubbles, setBubbles] = useState<BubbleState[]>([]);
  const bubblesRef = useRef<BubbleState[]>([]);
  const requestRef = useRef<number>(0);
  
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [selectedBubble, setSelectedBubble] = useState<BubbleState | null>(null);
  const [filter, setFilter] = useState<string>('All');
  const [viewMode, setViewMode] = useState<'Weight' | 'Performance'>('Performance');
  const mousePos = useRef({ x: 0, y: 0 });

  const FRICTION = 0.985;
  const WALL_BOUNCE = 0.6;
  const CENTER_GRAVITY = 0.00015;
  const MAX_VELOCITY = 10;

  const getScaleFactor = () => {
    if (typeof window === 'undefined') return 1;
    if (window.innerWidth < 640) return 0.5;
    if (window.innerWidth < 1024) return 0.7;
    return 1;
  };

  const calculateRadius = (asset: MarketAsset, mode: string, scale: number) => {
    const base = mode === 'Weight' 
      ? asset.weight * 22 + 40 
      : Math.max(55, Math.abs(asset.changePercent) * 35 + 50);
    return base * scale;
  };

  useEffect(() => {
    const initBubbles = () => {
      if (!containerRef.current) return;
      const { offsetWidth, offsetHeight } = containerRef.current;
      const scale = getScaleFactor();

      const initial = ASSET_LIST.map(asset => {
        const radius = calculateRadius(asset, viewMode, scale);
        return {
          ...asset,
          radius,
          mass: radius * radius, 
          x: Math.random() * (offsetWidth - radius * 2) + radius,
          y: Math.random() * (offsetHeight - radius * 2) + radius,
          vx: (Math.random() - 0.5) * 4,
          vy: (Math.random() - 0.5) * 4,
        };
      });

      bubblesRef.current = initial;
      setBubbles(initial);
    };

    initBubbles();
    window.addEventListener('resize', initBubbles);
    return () => window.removeEventListener('resize', initBubbles);
  }, []);

  useEffect(() => {
    const scale = getScaleFactor();
    bubblesRef.current = bubblesRef.current.map(b => {
      const radius = calculateRadius(b, viewMode, scale);
      return { ...b, radius, mass: radius * radius };
    });
  }, [viewMode]);

  const resolveCollision = (b1: BubbleState, b2: BubbleState) => {
    const dx = b2.x - b1.x;
    const dy = b2.y - b1.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const minDistance = b1.radius + b2.radius;

    if (distance < minDistance && distance > 0.1) {
      const nx = dx / distance; 
      const ny = dy / distance; 
      const overlap = minDistance - distance;

      const totalMass = b1.mass + b2.mass;
      const m1Ratio = b2.mass / totalMass;
      const m2Ratio = b1.mass / totalMass;

      b1.x -= nx * overlap * m1Ratio * 0.5;
      b1.y -= ny * overlap * m1Ratio * 0.5;
      b2.x += nx * overlap * m2Ratio * 0.5;
      b2.y += ny * overlap * m2Ratio * 0.5;

      const relativeVx = b1.vx - b2.vx;
      const relativeVy = b1.vy - b2.vy;
      const velocityAlongNormal = relativeVx * nx + relativeVy * ny;

      if (velocityAlongNormal > 0) return;

      const restitution = 0.5; 
      const impulse = (-(1 + restitution) * velocityAlongNormal) / (1 / b1.mass + 1 / b2.mass);

      const ix = impulse * nx;
      const iy = impulse * ny;

      b1.vx += ix / b1.mass;
      b1.vy += iy / b1.mass;
      b2.vx -= ix / b2.mass;
      b2.vy -= iy / b2.mass;
    }
  };

  const animate = useCallback(() => {
    if (!containerRef.current) return;
    const { offsetWidth, offsetHeight } = containerRef.current;
    const centerX = offsetWidth / 2;
    const centerY = offsetHeight / 2;

    const currentBubbles = [...bubblesRef.current];

    for (let i = 0; i < currentBubbles.length; i++) {
      const b = currentBubbles[i];

      if (draggedIdx === i) {
          b.vx = (mousePos.current.x - b.x) * 0.25;
          b.vy = (mousePos.current.y - b.y) * 0.25;
      } else {
          b.vx += (centerX - b.x) * CENTER_GRAVITY;
          b.vy += (centerY - b.y) * CENTER_GRAVITY;
          
          b.vx += (Math.random() - 0.5) * 0.05;
          b.vy += (Math.random() - 0.5) * 0.05;

          b.vx *= FRICTION;
          b.vy *= FRICTION;
      }

      const speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
      if (speed > MAX_VELOCITY) {
        b.vx = (b.vx / speed) * MAX_VELOCITY;
        b.vy = (b.vy / speed) * MAX_VELOCITY;
      }

      b.x += b.vx;
      b.y += b.vy;

      if (b.x - b.radius < 0) { b.x = b.radius; b.vx = Math.abs(b.vx) * WALL_BOUNCE; }
      else if (b.x + b.radius > offsetWidth) { b.x = offsetWidth - b.radius; b.vx = -Math.abs(b.vx) * WALL_BOUNCE; }

      if (b.y - b.radius < 0) { b.y = b.radius; b.vy = Math.abs(b.vy) * WALL_BOUNCE; }
      else if (b.y + b.radius > offsetHeight) { b.y = offsetHeight - b.radius; b.vy = -Math.abs(b.vy) * WALL_BOUNCE; }

      for (let j = i + 1; j < currentBubbles.length; j++) {
        resolveCollision(b, currentBubbles[j]);
      }
    }

    bubblesRef.current = currentBubbles;
    setBubbles([...currentBubbles]);
    requestRef.current = requestAnimationFrame(animate);
  }, [draggedIdx]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(requestRef.current);
  }, [animate]);

  const updatePosition = (clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (rect) {
      mousePos.current = { x: clientX - rect.left, y: clientY - rect.top };
    }
  };

  const handleMouseDown = (e: React.MouseEvent, idx: number) => {
    setDraggedIdx(idx);
    updatePosition(e.clientX, e.clientY);
  };

  const handleTouchStart = (e: React.TouchEvent, idx: number) => {
    setDraggedIdx(idx);
    const touch = e.touches[0];
    updatePosition(touch.clientX, touch.clientY);
  };

  const handleMouseMove = (e: React.MouseEvent) => { if (draggedIdx !== null) updatePosition(e.clientX, e.clientY); };
  const handleTouchMove = (e: React.TouchEvent) => { if (draggedIdx !== null) updatePosition(e.touches[0].clientX, e.touches[0].clientY); };
  const handleMouseUp = () => setDraggedIdx(null);

  const getBubbleColor = (val: number) => {
    if (val >= 2) return 'from-emerald-300 via-emerald-500 to-emerald-700 ring-emerald-300/30';
    if (val > 0) return 'from-emerald-500 via-emerald-600 to-emerald-900 ring-emerald-500/20';
    if (val <= -2) return 'from-red-300 via-red-500 to-red-700 ring-red-300/30';
    return 'from-red-500 via-red-600 to-red-900 ring-red-500/20';
  };

  const categories = ['All', 'Metals', 'Forex', 'Indices', 'Crypto', 'Energy'];
  const filteredBubbles = filter === 'All' ? bubbles : bubbles.filter(b => b.category === filter);

  return (
    <div className="space-y-6 animate-fade-in flex flex-col h-full select-none pb-12">
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 px-4">
        <div>
          <h2 className="text-4xl font-black text-white flex items-center gap-4 tracking-tighter uppercase">
            <div className="p-3 bg-gradient-to-tr from-yellow-600 to-yellow-400 rounded-2xl shadow-2xl rotate-3">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-slate-900" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
            </div>
            Market Bubbles
          </h2>
          <p className="text-slate-500 text-[10px] font-black uppercase tracking-[0.4em] mt-3 ml-1">Fluid Asset Intelligence Matrix</p>
        </div>

        <div className="flex flex-col md:flex-row items-center gap-4 w-full lg:w-auto">
            <div className="flex bg-slate-800/80 p-1.5 rounded-2xl border border-slate-700 backdrop-blur-xl shadow-2xl w-full md:w-auto">
                {['Weight', 'Performance'].map(m => (
                    <button 
                        key={m}
                        onClick={() => setViewMode(m as any)}
                        className={`flex-1 md:flex-none px-8 py-3 rounded-xl text-[10px] font-black uppercase transition-all tracking-widest ${viewMode === m ? 'bg-slate-700 text-white shadow-xl border border-slate-600' : 'text-slate-500 hover:text-slate-300'}`}
                    >
                        {m}
                    </button>
                ))}
            </div>
            <div className="flex flex-wrap justify-center gap-2">
                {categories.map(cat => (
                    <button
                        key={cat}
                        onClick={() => setFilter(cat)}
                        className={`px-4 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest border transition-all ${filter === cat ? 'bg-blue-600 border-blue-500 text-white shadow-xl' : 'bg-slate-800 border-slate-700 text-slate-500 hover:border-slate-500 hover:bg-slate-700'}`}
                    >
                        {cat}
                    </button>
                ))}
            </div>
        </div>
      </div>

      <div 
        ref={containerRef}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleMouseUp}
        className="flex-grow w-full min-h-[600px] lg:min-h-[800px] bg-[#020617] rounded-[5rem] border border-slate-800/60 relative overflow-hidden group/field cursor-default shadow-[inset_0_0_200px_rgba(0,0,0,1)] touch-none"
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(56,189,248,0.03)_0%,transparent_70%)]"></div>
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:50px_50px] opacity-[0.03]"></div>
        
        {filteredBubbles.map((bubble, idx) => {
          const colorClass = getBubbleColor(bubble.changePercent);
          const isPositive = bubble.changePercent >= 0;
          const isTiny = bubble.radius < 45;

          return (
            <div
              key={bubble.symbol}
              onMouseDown={(e) => handleMouseDown(e, idx)}
              onTouchStart={(e) => handleTouchStart(e, idx)}
              onClick={() => setSelectedBubble(bubble)}
              className={`absolute rounded-full flex flex-col items-center justify-center text-white cursor-grab active:cursor-grabbing transition-transform duration-[40ms] bg-gradient-to-br border border-white/5 overflow-hidden active:scale-95 group/bubble ${colorClass}`}
              style={{
                width: `${bubble.radius * 2}px`,
                height: `${bubble.radius * 2}px`,
                transform: `translate3d(${bubble.x - bubble.radius}px, ${bubble.y - bubble.radius}px, 0)`,
                zIndex: draggedIdx === idx ? 100 : 10,
                boxShadow: `inset 0 -10px 25px rgba(0,0,0,0.4), inset 0 8px 20px rgba(255,255,255,0.15), 0 20px 40px rgba(0,0,0,0.5)`,
              }}
            >
                <div className="absolute top-[12%] left-[18%] w-[40%] h-[30%] bg-gradient-to-b from-white/30 to-transparent rounded-full blur-[5px] pointer-events-none"></div>
                <div className="absolute -bottom-[8%] -right-[8%] w-[60%] h-[60%] bg-black/40 rounded-full blur-[20px] pointer-events-none"></div>
                
                <div className="relative z-10 flex flex-col items-center pointer-events-none text-center px-1">
                    <span className={`${isTiny ? 'text-[9px]' : 'text-xs lg:text-xl'} font-black uppercase tracking-tighter leading-none mb-1 drop-shadow-lg`}>
                        {bubble.symbol}
                    </span>
                    <span className={`${isTiny ? 'text-[11px]' : 'text-base lg:text-3xl'} font-black tracking-tighter drop-shadow-xl leading-none`}>
                        {isPositive ? '+' : ''}{bubble.changePercent}%
                    </span>
                </div>

                <div className="absolute inset-0 bg-white opacity-0 group-hover/bubble:opacity-[0.08] transition-opacity duration-300"></div>
            </div>
          );
        })}

        {bubbles.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center flex-col text-slate-800 gap-6">
                <div className="w-16 h-16 border-4 border-slate-900 border-t-yellow-500 rounded-full animate-spin"></div>
                <p className="font-black text-[10px] uppercase tracking-[0.6em] animate-pulse">Synchronizing Physics Engine</p>
            </div>
        )}
      </div>

      {selectedBubble && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-6 bg-black/70 backdrop-blur-md animate-fade-in" onClick={() => setSelectedBubble(null)}>
             <div className="bg-slate-900 border border-slate-800 rounded-[3.5rem] p-12 max-w-md w-full shadow-[0_40px_120px_rgba(0,0,0,0.9)] relative overflow-hidden" onClick={e => e.stopPropagation()}>
                 <div className={`absolute top-0 left-0 w-full h-3 bg-gradient-to-r ${getBubbleColor(selectedBubble.changePercent)}`}></div>
                 <div className="absolute top-0 right-0 w-48 h-48 bg-yellow-500/5 rounded-full blur-[80px] pointer-events-none"></div>
                 
                 <h3 className="text-4xl font-black text-white mb-2 uppercase tracking-tighter">{selectedBubble.name} <span className="text-slate-600 text-xl">[{selectedBubble.symbol}]</span></h3>
                 <p className="text-slate-500 text-[10px] font-black uppercase tracking-[0.4em] mb-12">Institutional {selectedBubble.category} Hook</p>
                 
                 <div className="grid grid-cols-2 gap-6 mb-12">
                     <div className="bg-slate-800/40 p-6 rounded-[2rem] border border-slate-700/50 shadow-inner">
                         <span className="text-[10px] text-slate-500 font-black uppercase tracking-widest block mb-3">Valuation</span>
                         <span className="text-3xl font-mono font-bold text-white tracking-tighter">${selectedBubble.price.toLocaleString()}</span>
                     </div>
                     <div className="bg-slate-800/40 p-6 rounded-[2rem] border border-slate-700/50 shadow-inner">
                         <span className="text-[10px] text-slate-500 font-black uppercase tracking-widest block mb-3">Efficiency</span>
                         <span className={`text-3xl font-mono font-bold tracking-tighter ${selectedBubble.changePercent >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                             {selectedBubble.changePercent > 0 ? '+' : ''}{selectedBubble.changePercent}%
                         </span>
                     </div>
                 </div>

                 <button onClick={() => setSelectedBubble(null)} className="w-full py-6 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white font-black rounded-3xl transition-all uppercase tracking-[0.2em] text-[10px] shadow-2xl active:scale-95 border border-slate-700">De-link Terminal View</button>
             </div>
        </div>
      )}

      <div className="bg-slate-800/30 p-10 rounded-[4rem] border border-slate-700/30 backdrop-blur-2xl flex flex-col lg:flex-row items-center justify-between gap-10 shadow-2xl">
           <div className="flex flex-wrap justify-center gap-12">
               <div className="flex flex-col items-center lg:items-start">
                   <span className="text-[10px] text-slate-600 font-black uppercase tracking-widest mb-3">Simulation Mode</span>
                   <div className="flex items-center gap-3">
                       <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_15px_#10b981]"></span>
                       <span className="text-xl font-black text-white tracking-tight uppercase">Neural_Physics_v2.4</span>
                   </div>
               </div>
               <div className="w-px h-14 bg-slate-700/50 hidden lg:block"></div>
               <div className="flex flex-col items-center lg:items-start">
                   <span className="text-[10px] text-slate-600 font-black uppercase tracking-widest mb-3">Axis Resolution</span>
                   <span className="text-xl font-black text-blue-500 tracking-tight uppercase">{viewMode} Logic</span>
               </div>
           </div>

           <div className="flex items-center gap-4 w-full lg:w-auto">
                <button 
                    onClick={() => {
                        bubblesRef.current = bubblesRef.current.map(b => ({
                            ...b,
                            vx: (Math.random() - 0.5) * 25,
                            vy: (Math.random() - 0.5) * 25
                        }));
                    }}
                    className="flex-1 lg:flex-none px-16 py-5 bg-white text-slate-900 text-[10px] font-black rounded-[1.5rem] transition-all shadow-[0_15px_40px_rgba(255,255,255,0.1)] uppercase tracking-[0.3em] active:scale-95 transform hover:-translate-y-1"
                >
                    Reset Matrix
                </button>
           </div>
      </div>
    </div>
  );
};

export default MarketHeatmap;
