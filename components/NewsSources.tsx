
import React from 'react';
import { GroundingChunk } from '../types';

interface NewsSourcesProps {
  sources: GroundingChunk[];
}

const NewsSources: React.FC<NewsSourcesProps> = ({ sources }) => {
  return (
    <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700 shadow-lg mt-6 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-24 h-24 bg-yellow-500/5 rounded-full blur-2xl pointer-events-none"></div>
      <h3 className="text-slate-200 text-lg font-semibold mb-4 flex items-center gap-2">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
        </svg>
        Raw Intelligence Sources
      </h3>
      <div className="space-y-4">
        
        {/* Featured Affiliate Link - Always Visible */}
        <a 
            href="https://fbs.partners/?ibl=978571" 
            target="_blank" 
            rel="noopener noreferrer"
            className="block group relative overflow-hidden rounded-xl"
        >
            <div className="absolute inset-0 bg-emerald-500/5 group-hover:bg-emerald-500/10 transition-colors duration-300"></div>
            <div className="relative flex items-center justify-between gap-4 p-4 border border-emerald-500/30 group-hover:border-emerald-400/60 rounded-xl transition-all duration-300 shadow-[0_0_15px_rgba(16,185,129,0.05)] group-hover:shadow-[0_0_25px_rgba(16,185,129,0.15)]">
                <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-slate-900 border border-emerald-500/50 flex items-center justify-center shrink-0 relative z-10 group-hover:scale-105 transition-transform duration-300">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
                    </div>
                    <div>
                        <h4 className="text-sm font-black text-white group-hover:text-emerald-300 transition-colors uppercase tracking-wide">Trade XAU/USDT</h4>
                        <p className="text-[10px] text-slate-400 font-medium group-hover:text-slate-300 transition-colors">Broker: <span className="text-emerald-400 font-bold">FBS Institutional</span></p>
                    </div>
                </div>
                <div className="bg-gradient-to-r from-emerald-600 to-emerald-500 text-slate-900 text-[10px] font-black px-3 py-1.5 rounded shadow-lg transition-all flex items-center gap-1">GO LIVE</div>
            </div>
        </a>

        <div className="h-px bg-slate-700/50 w-full my-2"></div>

        {/* AI Scanned Sources */}
        <div className="space-y-3">
            {sources && sources.length > 0 ? (
                sources.map((source, index) => (
                <a key={index} href={source.web?.uri} target="_blank" rel="noopener noreferrer" className="block group">
                    <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-700/20 hover:bg-slate-700/40 transition-colors border border-transparent hover:border-slate-600 overflow-hidden">
                    <div className="mt-1 w-1 min-w-[4px] h-4 rounded-full bg-blue-500 group-hover:bg-blue-400 shrink-0"></div>
                    <div className="min-w-0 flex-1">
                        <h4 className="text-sm font-medium text-slate-300 group-hover:text-blue-400 transition-colors line-clamp-2">{source.web?.title || "Unknown Source"}</h4>
                        <div className="flex items-center gap-2 mt-1 min-w-0">
                            <p className="text-[10px] text-slate-500 font-mono truncate flex-1 block group-hover:text-slate-400">{source.web?.uri}</p>
                        </div>
                    </div>
                    </div>
                </a>
                ))
            ) : (
                <div className="flex flex-col items-center justify-center py-10 text-slate-600 border border-dashed border-slate-700 rounded-xl space-y-2 opacity-50">
                    <div className="flex gap-1">
                        <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
                        <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                        <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-widest">Monitoring Global Data Streams...</span>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default NewsSources;
