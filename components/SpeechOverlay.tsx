
import React from 'react';

interface SpeechOverlayProps {
  headline: string | null;
}

const SpeechOverlay: React.FC<SpeechOverlayProps> = ({ headline }) => {
  if (!headline) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center pointer-events-none">
      {/* Backdrop with fade/blur */}
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md animate-fade-in"></div>

      {/* Main Content Container */}
      <div className="relative flex flex-col items-center justify-center p-12 max-w-4xl w-full mx-4 animate-fade-in">
        
        {/* Aura / Waveform Animation Layers */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-blue-500/20 rounded-full animate-ping [animation-duration:3s]"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-purple-500/20 rounded-full animate-ping [animation-duration:2s] [animation-delay:0.5s]"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 bg-emerald-500/20 rounded-full animate-pulse"></div>

        {/* Center Visual */}
        <div className="relative z-10 mb-8">
            <div className="w-20 h-20 bg-gradient-to-tr from-slate-800 to-slate-700 rounded-full border border-slate-600 shadow-[0_0_50px_rgba(59,130,246,0.3)] flex items-center justify-center relative">
                {/* Simulated Waveform Bars */}
                <div className="flex items-center gap-1 h-8">
                    <div className="w-1 bg-blue-400 rounded-full animate-[bounce_1s_infinite]"></div>
                    <div className="w-1 bg-blue-400 rounded-full animate-[bounce_1.2s_infinite]"></div>
                    <div className="w-1 bg-blue-400 rounded-full animate-[bounce_0.8s_infinite]"></div>
                    <div className="w-1 bg-blue-400 rounded-full animate-[bounce_1.5s_infinite]"></div>
                    <div className="w-1 bg-blue-400 rounded-full animate-[bounce_1.1s_infinite]"></div>
                </div>
            </div>
        </div>

        {/* Text Content */}
        <div className="relative z-10 text-center space-y-4">
             <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-500/10 border border-blue-500/30 rounded-full text-blue-300 text-[10px] font-bold uppercase tracking-[0.2em] shadow-[0_0_20px_rgba(59,130,246,0.2)]">
                <span className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></span>
                Live Announcement
             </div>
             
             <h2 className="text-3xl md:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-br from-white to-slate-400 drop-shadow-2xl leading-tight">
                 {headline}
             </h2>

             <p className="text-slate-400 text-sm font-mono uppercase tracking-widest opacity-80 animate-pulse">
                 Reading Intelligence Feed...
             </p>

             <div className="pt-8 opacity-40">
                 <p className="text-[9px] text-slate-500 font-black uppercase tracking-[0.4em]">
                     Background Listening Active // Sentinel Node Persistent
                 </p>
             </div>
        </div>
      </div>
    </div>
  );
};

export default SpeechOverlay;
