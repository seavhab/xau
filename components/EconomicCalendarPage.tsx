import React, { useState, useMemo } from 'react';
import { EconomicEvent } from '../types';
import SEO from './SEO';

interface EconomicCalendarPageProps {
  events: EconomicEvent[];
}

const EconomicCalendarPage: React.FC<EconomicCalendarPageProps> = ({ events }) => {
  const [filterImpact, setFilterImpact] = useState<'All' | 'High' | 'Medium' | 'Low'>('All');
  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const categories = useMemo(() => {
      const set = new Set<string>();
      events.forEach(e => e.category && set.add(e.category));
      return ['All', ...Array.from(set)];
  }, [events]);

  const filteredEvents = useMemo(() => {
    return events
      .filter(e => filterImpact === 'All' || e.impact === filterImpact)
      .filter(e => filterCategory === 'All' || e.category === filterCategory)
      .filter(e => e.title.toLowerCase().includes(searchQuery.toLowerCase()))
      .sort((a, b) => a.timestamp - b.timestamp);
  }, [events, filterImpact, filterCategory, searchQuery]);

  const getImpactColor = (impact: string) => {
    switch (impact) {
      case 'High': return 'text-red-500 bg-red-500/10 border-red-500/20';
      case 'Medium': return 'text-orange-400 bg-orange-400/10 border-orange-400/20';
      case 'Low': return 'text-slate-400 bg-slate-800 border-slate-700';
      default: return 'text-slate-400 bg-slate-800 border-slate-700';
    }
  };

  const getImpactDot = (impact: string) => {
    switch (impact) {
      case 'High': return 'bg-red-500 shadow-[0_0_8px_#ef4444]';
      case 'Medium': return 'bg-orange-500 shadow-[0_0_8px_#f97316]';
      case 'Low': return 'bg-slate-500';
      default: return 'bg-slate-500';
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in pb-12">
      <SEO 
          title="Economic Sentinel | Global Event Tracker" 
          description="Track high-impact global economic events and volatility spikes affecting the gold market." 
      />
      <div className="flex flex-col md:flex-row items-center justify-between gap-6 border-b border-slate-800 pb-10">
        <div>
          <h2 className="text-4xl font-black text-white flex items-center gap-4 tracking-tighter uppercase">
            <div className="w-12 h-12 bg-blue-600 text-white rounded-2xl flex items-center justify-center shadow-2xl">
              <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            Economic Sentinel
          </h2>
          <p className="text-slate-500 text-xs font-black uppercase tracking-[0.4em] mt-3">Global Volatility & Event Tracking Matrix</p>
        </div>

        <div className="flex flex-col gap-4 w-full md:w-auto">
            <div className="flex flex-col sm:flex-row gap-4">
                <input 
                  type="text" 
                  placeholder="Search indicators..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white focus:border-blue-500 outline-none w-full sm:w-64 uppercase tracking-widest font-black"
                />
                <div className="flex bg-slate-800 p-1 rounded-xl border border-slate-700">
                    {(['All', 'High', 'Medium', 'Low'] as const).map(impact => (
                        <button 
                          key={impact} 
                          onClick={() => setFilterImpact(impact)}
                          className={`px-4 py-1.5 rounded-lg text-[9px] font-black uppercase transition-all tracking-widest ${filterImpact === impact ? 'bg-slate-700 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                        >
                          {impact}
                        </button>
                    ))}
                </div>
            </div>
            
            <div className="flex bg-slate-900/50 p-1.5 rounded-xl border border-slate-800 overflow-x-auto no-scrollbar">
                {categories.map(cat => (
                    <button 
                        key={cat} 
                        onClick={() => setFilterCategory(cat)}
                        className={`px-4 py-1.5 rounded-lg text-[8px] font-black uppercase transition-all tracking-widest whitespace-nowrap ${filterCategory === cat ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-600 hover:text-slate-400'}`}
                    >
                        {cat}
                    </button>
                ))}
            </div>
        </div>
      </div>

      <div className="bg-slate-800 border border-slate-700 rounded-[2.5rem] overflow-hidden shadow-2xl">
        <div className="p-6 border-b border-slate-700 bg-slate-900/50 flex justify-between items-center">
            <h3 className="text-[10px] font-black text-white uppercase tracking-[0.2em] flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
                Upcoming Data Releases
            </h3>
            <span className="text-[10px] font-black text-slate-500">{filteredEvents.length} SCANNED EVENTS</span>
        </div>
        
        <div className="overflow-x-auto">
            <table className="w-full text-left">
                <thead className="bg-slate-900/80 text-[9px] text-slate-500 uppercase font-black sticky top-0">
                    <tr>
                        <th className="px-8 py-5">Time (Node)</th>
                        <th className="px-8 py-5">Impact</th>
                        <th className="px-8 py-5">Economic Indicator</th>
                        <th className="px-8 py-5">Forecast</th>
                        <th className="px-8 py-5 text-right">Previous</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/30">
                    {filteredEvents.map(event => (
                        <tr key={event.id} className="hover:bg-slate-700/20 transition-all group">
                            <td className="px-8 py-5">
                                <div className="flex flex-col">
                                    <span className="text-xs font-mono font-bold text-white tracking-tighter">
                                        {new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                    <span className="text-[8px] text-slate-500 uppercase font-black">
                                        {new Date(event.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                                    </span>
                                </div>
                            </td>
                            <td className="px-8 py-5">
                                <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-[9px] font-black uppercase tracking-widest ${getImpactColor(event.impact)}`}>
                                    <span className={`w-1.5 h-1.5 rounded-full ${getImpactDot(event.impact)}`}></span>
                                    {event.impact}
                                </div>
                            </td>
                            <td className="px-8 py-5">
                                <div className="flex flex-col">
                                    <p className="text-sm font-black text-slate-100 uppercase tracking-tight group-hover:text-blue-400 transition-colors">
                                        {event.title}
                                    </p>
                                    <div className="flex items-center gap-2 mt-1">
                                        <span className="text-[9px] font-black text-blue-500/80 uppercase">{event.category || 'MARKET'}</span>
                                        <span className="text-slate-700 text-[8px]">/</span>
                                        <span className="text-[8px] text-slate-600 font-mono">NODE_T_{event.id.split('_')[1].substring(0,6)}</span>
                                    </div>
                                </div>
                            </td>
                            <td className="px-8 py-5">
                                <span className="text-xs font-mono font-bold text-blue-400">
                                    {event.forecast || '---'}
                                </span>
                            </td>
                            <td className="px-8 py-5 text-right">
                                <span className="text-xs font-mono font-bold text-slate-500">
                                    {event.previous || '---'}
                                </span>
                            </td>
                        </tr>
                    ))}
                    {filteredEvents.length === 0 && (
                        <tr>
                            <td colSpan={5} className="px-8 py-20 text-center">
                                <div className="flex flex-col items-center justify-center gap-4 opacity-30">
                                    <svg className="w-12 h-12 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    <p className="font-black text-xs uppercase tracking-[0.4em] text-slate-500">No Intelligence Events Logged</p>
                                </div>
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-slate-900 border border-slate-700 p-8 rounded-[2rem] flex flex-col items-center text-center group hover:border-blue-500/50 transition-all shadow-xl">
              <div className="w-12 h-12 bg-blue-600/10 rounded-2xl flex items-center justify-center text-blue-500 mb-6 group-hover:scale-110 transition-transform">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
              </div>
              <h4 className="text-xs font-black text-white uppercase tracking-widest mb-3">Instant Alerts</h4>
              <p className="text-[10px] text-slate-500 uppercase font-bold leading-relaxed">High-impact data releases are automatically dispatched to your linked Telegram node.</p>
          </div>
          <div className="bg-slate-900 border border-slate-700 p-8 rounded-[2rem] flex flex-col items-center text-center group hover:border-red-500/50 transition-all shadow-xl">
              <div className="w-12 h-12 bg-red-600/10 rounded-2xl flex items-center justify-center text-red-500 mb-6 group-hover:scale-110 transition-transform">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
              </div>
              <h4 className="text-xs font-black text-white uppercase tracking-widest mb-3">Slippage Protocol</h4>
              <p className="text-[10px] text-slate-500 uppercase font-bold leading-relaxed">The EA Sentinel automatically tightens SL spreads 5m before critical volatility spikes.</p>
          </div>
          <div className="bg-slate-900 border border-slate-700 p-8 rounded-[2rem] flex flex-col items-center text-center group hover:border-yellow-500/50 transition-all shadow-xl">
              <div className="w-12 h-12 bg-yellow-500/10 rounded-2xl flex items-center justify-center text-yellow-500 mb-6 group-hover:scale-110 transition-transform">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
              </div>
              <h4 className="text-xs font-black text-white uppercase tracking-widest mb-3">Live Correlation</h4>
              <p className="text-[10px] text-slate-500 uppercase font-bold leading-relaxed">Cross-referenced against DXY and US10Y yields in real-time for XAU confirmation.</p>
          </div>
      </div>
    </div>
  );
};

export default EconomicCalendarPage;