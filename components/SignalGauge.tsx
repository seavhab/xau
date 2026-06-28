
import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

interface SignalGaugeProps {
  score: number;
  signal: 'BUY' | 'SELL' | 'NEUTRAL';
}

const SignalGauge: React.FC<SignalGaugeProps> = ({ score, signal }) => {
  const data = [
    { name: 'Score', value: score },
    { name: 'Remaining', value: 100 - score },
  ];

  const getColor = (s: number) => {
    if (s >= 60) return '#10b981'; // Emerald 500
    if (s <= 40) return '#ef4444'; // Red 500
    return '#f59e0b'; // Amber 500
  };

  const activeColor = getColor(score);

  // Configuration for each signal type with enhanced visuals
  const signalConfig = {
    BUY: {
      color: 'text-emerald-400',
      borderColor: 'border-emerald-500/50',
      bgGradient: 'from-emerald-950/90 to-emerald-900/80',
      shadow: 'shadow-[0_0_50px_rgba(16,185,129,0.35)]',
      glow: 'bg-emerald-500',
      containerBorder: 'border-[4px] border-emerald-500/60',
      containerShadow: 'shadow-[0_0_80px_rgba(16,185,129,0.3),_inset_0_0_40px_rgba(16,185,129,0.15)]',
      containerRing: 'ring-8 ring-emerald-500/10',
      gradientBorder: 'bg-gradient-to-br from-emerald-300 via-emerald-500 to-emerald-900',
      ctaBg: 'bg-emerald-500',
      ctaHoverBg: 'hover:bg-emerald-400',
      ctaText: 'text-slate-950',
      ctaBorder: 'border-white',
      ctaShadow: 'shadow-[0_15px_40px_rgba(16,185,129,0.6)]',
      iconBox: 'bg-emerald-500 border-emerald-300 shadow-[0_0_40px_rgba(16,185,129,0.5)]',
      iconColor: 'text-white',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 animate-bounce-heavy" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={4} d="M5 10l7-7m0 0l7 7m-7-7v18" />
        </svg>
      )
    },
    SELL: {
      color: 'text-red-400',
      borderColor: 'border-red-500/50',
      bgGradient: 'from-red-950/90 to-red-900/80',
      shadow: 'shadow-[0_0_50px_rgba(239,68,68,0.35)]',
      glow: 'bg-red-500',
      containerBorder: 'border-[4px] border-red-500/60',
      containerShadow: 'shadow-[0_0_80px_rgba(239,68,68,0.3),_inset_0_0_40px_rgba(239,68,68,0.15)]',
      containerRing: 'ring-8 ring-red-500/10',
      gradientBorder: 'bg-gradient-to-br from-red-300 via-red-500 to-red-900',
      ctaBg: 'bg-red-500',
      ctaHoverBg: 'hover:bg-red-400',
      ctaText: 'text-white',
      ctaBorder: 'border-white',
      ctaShadow: 'shadow-[0_15px_40px_rgba(239,68,68,0.6)]',
      iconBox: 'bg-red-500 border-red-300 shadow-[0_0_40px_rgba(239,68,68,0.5)]',
      iconColor: 'text-white',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 animate-bounce-heavy" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={4} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
        </svg>
      )
    },
    NEUTRAL: {
      color: 'text-amber-400',
      borderColor: 'border-amber-500',
      bgGradient: 'from-slate-900 to-slate-800',
      shadow: 'shadow-none',
      glow: 'bg-amber-500',
      containerBorder: 'border border-slate-700',
      containerShadow: 'shadow-2xl',
      containerRing: 'ring-0',
      gradientBorder: 'bg-slate-700',
      ctaBg: 'bg-slate-700',
      ctaHoverBg: 'hover:bg-slate-600',
      ctaText: 'text-slate-400',
      ctaBorder: 'border-transparent',
      ctaShadow: 'shadow-none',
      iconBox: 'bg-slate-900/80 border-white/10',
      iconColor: 'text-slate-400',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M20 12H4" />
        </svg>
      )
    }
  };

  const config = signalConfig[signal];

  return (
    <div 
      key={signal}
      className={`
        bg-slate-800 rounded-3xl transition-all duration-500 cubic-bezier(0.4, 0, 0.2, 1)
        flex flex-col items-center justify-between relative overflow-hidden min-h-[460px] group
        ${config.containerBorder} ${config.containerShadow} ${config.containerRing}
        ${signal !== 'NEUTRAL' ? 'animate-pulse-slow' : ''}
        hover:scale-[1.02] hover:shadow-[0_45px_100px_-15px_rgba(0,0,0,0.8)]
      `}
    >
      {/* Enhanced Animated Gradient Border Layer */}
      {signal !== 'NEUTRAL' && (
        <div className={`absolute -inset-[2px] rounded-3xl ${config.gradientBorder} opacity-60 group-hover:opacity-100 transition-opacity animate-pulse`}>
        </div>
      )}

      {/* Global Background Glow based on Signal */}
      <div className={`absolute top-0 left-0 w-full h-full opacity-20 transition-all duration-1000 blur-[120px] pointer-events-none group-hover:opacity-40 ${config.glow}`}></div>
      
      {/* High-intensity internal pulse ring */}
      {signal !== 'NEUTRAL' && (
          <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 ${config.glow} rounded-full blur-[80px] opacity-10 animate-ping pointer-events-none`}></div>
      )}

      <div className="w-full h-full p-8 flex flex-col items-center justify-between relative z-10">
        <div className="flex flex-col items-center">
            <h3 className="text-slate-400 text-[10px] font-black uppercase tracking-[0.4em] mb-1">AI Sentiment Engine</h3>
            <div className="flex items-center gap-1.5">
                <span className={`w-1.5 h-1.5 rounded-full ${signal === 'NEUTRAL' ? 'bg-slate-600' : 'bg-emerald-500 animate-pulse'}`}></span>
                <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Autonomous Pipeline Active</span>
            </div>
        </div>
        
        {/* Pie Chart Section */}
        <div className="w-full h-44 relative group-hover:scale-110 transition-transform duration-700 ease-out">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="80%"
                startAngle={180}
                endAngle={0}
                innerRadius={70}
                outerRadius={95}
                paddingAngle={0}
                dataKey="value"
                stroke="none"
                isAnimationActive={true}
              >
                <Cell key="cell-0" fill={activeColor} />
                <Cell key="cell-1" fill="#1e293b" /> 
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          
          <div className="absolute inset-0 flex flex-col items-center justify-end pb-2 pointer-events-none">
            <span className={`text-5xl font-black text-white transition-all duration-500 drop-shadow-[0_0_15px_rgba(255,255,255,0.4)] ${signal !== 'NEUTRAL' ? 'group-hover:scale-125' : ''}`}>
                {score}
            </span>
            <span className="text-[9px] text-slate-500 font-black uppercase tracking-widest mt-1">Confidence</span>
          </div>
        </div>

        {/* Prominent Signal Indicator with Key-based Animation - Clickable */}
        <div className="w-full mt-6 animate-fade-in relative group/card">
          <a 
              href="https://fbs.partners/?ibl=978571" 
              target="_blank" 
              rel="noopener noreferrer"
              title={signal === 'NEUTRAL' ? 'Market is Neutral' : `Open ${signal} Trade on FBS Institutional`}
              className={`
                  flex flex-col gap-4 p-7 rounded-[2.5rem] border-l-[6px] 
                  bg-gradient-to-br ${config.bgGradient} ${config.borderColor} ${config.shadow}
                  transform transition-all duration-500 cubic-bezier(0.34, 1.56, 0.64, 1) hover:scale-[1.05] cursor-pointer
                  hover:shadow-[0_30px_70px_rgba(0,0,0,0.6)] relative overflow-hidden
              `}
          >
               {/* Animated Pulse Overlays for active signals */}
               {signal !== 'NEUTRAL' && (
                   <div className="absolute inset-0 opacity-10 group-hover:opacity-20 transition-opacity">
                       <div className="absolute inset-0 bg-white animate-pulse"></div>
                   </div>
               )}

               <div className="flex flex-col relative z-10 w-full">
                   <div className="flex items-center justify-between w-full mb-6">
                      <div className="flex flex-col">
                          <span className="text-[10px] text-slate-400 uppercase font-black tracking-widest mb-1 group-hover:text-slate-200 transition-colors">
                              Directive
                          </span>
                          <span className={`text-6xl font-black tracking-tighter ${config.color} drop-shadow-[0_0_20px_rgba(0,0,0,0.5)] group-hover:scale-110 transition-transform duration-500 origin-left`}>
                              {signal}
                          </span>
                      </div>
                      {/* Icon Container with intense outer glow */}
                      <div className={`p-4 rounded-[1.5rem] border-[3px] transition-all duration-700 cubic-bezier(0.175, 0.885, 0.32, 1.275) ${config.iconBox} ${config.iconColor} relative z-10 group-hover/card:scale-125 group-hover/card:rotate-6 shadow-2xl`}>
                          {config.icon}
                      </div>
                   </div>
                   
                   {/* High-Prominence CTA Visual */}
                   {signal !== 'NEUTRAL' ? (
                       <div className={`mt-2 flex items-center justify-center gap-3 px-8 py-6 rounded-[1.5rem] text-base font-black uppercase border-4 ${config.ctaBorder} ${config.ctaBg} ${config.ctaHoverBg} ${config.ctaText} ${config.ctaShadow} animate-pumping transition-all transform active:scale-95 w-full ring-8 ring-black/30 group-hover/card:brightness-110`}>
                          <span className="tracking-[0.2em]">EXECUTE {signal} NOW</span>
                          <svg className="w-6 h-6 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={4} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
                       </div>
                   ) : (
                      <div className="mt-2 text-[10px] text-slate-500 font-black uppercase tracking-widest text-center border border-slate-700/50 py-4 rounded-xl bg-slate-950/30 backdrop-blur-sm group-hover/card:text-slate-300 transition-colors">
                          Awaiting technical trigger convergence...
                      </div>
                   )}
               </div>
          </a>
          
          {/* Decorative intense glow ring behind the card */}
          {signal !== 'NEUTRAL' && (
              <div className={`absolute -inset-10 rounded-[4rem] blur-[60px] opacity-30 animate-pulse ${config.glow} pointer-events-none -z-10 group-hover:opacity-50 transition-all duration-1000`}></div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SignalGauge;
