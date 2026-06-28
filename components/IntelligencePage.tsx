
import React, { useState, useEffect, useMemo } from 'react';
import { ComposedChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { AnalysisData, UserProfile } from '../types';
import { getRawIntelligenceJSON } from '../services/geminiService';
import HistoricalChart from './HistoricalChart';
import SEO from './SEO';

interface IntelligencePageProps {
  currentData: AnalysisData | null;
  currentUser: UserProfile | null;
  onReqLogin: () => void;
  onRestore?: (data: AnalysisData) => void;
}

const IntelligencePage: React.FC<IntelligencePageProps> = ({ currentData, currentUser, onReqLogin, onRestore }) => {
  const [history, setHistory] = useState<AnalysisData[]>([]);
  const [selectedScan, setSelectedScan] = useState<AnalysisData | null>(null);
  const [showRawExport, setShowRawExport] = useState(false);

  useEffect(() => {
    const loadHistory = () => {
      const stored = localStorage.getItem('xau_saved_analyses');
      let parsed: AnalysisData[] = stored ? JSON.parse(stored) : [];
      parsed.sort((a, b) => a.timestampValue - b.timestampValue);
      setHistory(parsed.slice(-1000));
      if (!selectedScan && parsed.length > 0) setSelectedScan(parsed[parsed.length - 1]);
    };
    loadHistory();
    window.addEventListener('storage', loadHistory);
    return () => window.removeEventListener('storage', loadHistory);
  }, []);

  const timelineData = useMemo(() => history.map(h => ({
      timestamp: h.timestampValue,
      timeStr: new Date(h.timestampValue).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
      score: h.sentimentScore
  })), [history]);

  const handleExportJSON = (timeframe: 'hourly' | 'session' | 'daily') => {
      const json = getRawIntelligenceJSON(history, timeframe);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `xau-raw-intel-${timeframe}-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
  };

  const handleShare = async (data: AnalysisData) => {
      const message = `XAU/USD Market Intelligence Update 📡\nBias: ${data.sentimentScore}%\nSignal: ${data.signal}\nTrend: ${data.trend}\nAnalyzed via @SentinelAI #GoldTrading #XAUUSD`;
      
      if (navigator.share) {
          try {
              await navigator.share({
                  title: 'XAU/USD Market Intelligence',
                  text: message,
                  url: window.location.origin
              });
          } catch (err) {
              // User cancelled or error
          }
      } else {
          const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(message)}`;
          window.open(twitterUrl, '_blank');
      }
  };

  const activeData = selectedScan || currentData;

  const aggregatedHistory = useMemo(() => {
    const allItems = history.flatMap(h => h.history);
    // Remove duplicates based on date (if any)
    const uniqueItems = Array.from(new Map(allItems.map(item => [item.date, item])).values());
    return uniqueItems.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [history]);

  const chartData = useMemo(() => {
    if (!activeData) return [];
    const activeTime = activeData.timestampValue;
    return aggregatedHistory.filter(h => new Date(h.date).getTime() <= activeTime);
  }, [aggregatedHistory, activeData]);

  return (
    <div className="space-y-10 animate-fade-in pb-20">
        <SEO 
            title="Intelligence Grid | XAU Analysis Database" 
            description="Deep-scan market history and multimodal database explorer for gold market technicals." 
        />
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 border-b border-slate-800 pb-10">
            <div>
                <h2 className="text-4xl font-black text-white flex items-center gap-4 tracking-tighter uppercase">
                    <div className="w-12 h-12 bg-blue-600 text-white rounded-2xl flex items-center justify-center shadow-2xl">📡</div>
                    Intelligence Grid
                </h2>
                <p className="text-slate-500 text-xs font-black uppercase tracking-[0.4em] mt-3">Multimodal Database Explorer</p>
            </div>

            <div className="flex flex-wrap gap-4">
                 <button 
                    onClick={() => setShowRawExport(!showRawExport)}
                    className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 border border-slate-700 ${showRawExport ? 'bg-blue-600 text-white shadow-lg' : 'bg-slate-800 text-slate-500 hover:text-slate-300'}`}
                 >
                    {showRawExport ? 'Close Data Nodes' : 'Browse Raw Logs'}
                 </button>
            </div>
        </div>

        {showRawExport && (
            <div className="bg-slate-900 border border-slate-700 rounded-[2.5rem] p-10 shadow-3xl animate-fade-in relative overflow-hidden">
                 <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/5 rounded-full blur-[100px] pointer-events-none"></div>
                 <div className="relative z-10">
                    <h3 className="text-2xl font-black text-white mb-2 uppercase tracking-tighter">Raw History Feed</h3>
                    <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mb-10">Access archived market scans from the local database.</p>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {['hourly', 'session', 'daily'].map(feed => (
                            <div key={feed} className="bg-slate-800 border border-slate-700 p-8 rounded-[2rem] group hover:border-blue-500 transition-all">
                                <h4 className="text-white font-black text-lg mb-2 uppercase">{feed} INTERCEPTS</h4>
                                <button 
                                    onClick={() => handleExportJSON(feed as any)}
                                    className="w-full py-4 bg-slate-950 border border-slate-700 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-300 hover:bg-blue-600 hover:text-white transition-all shadow-xl"
                                >
                                    EXPORT_{feed.toUpperCase()}
                                </button>
                            </div>
                        ))}
                    </div>
                 </div>
            </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            <div className="lg:col-span-1 space-y-6">
                <div className="bg-slate-800 border border-slate-700 rounded-[2.5rem] p-8 shadow-xl">
                    <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-700 pb-3 mb-6">Database History</h3>
                    <div className="h-[600px] overflow-y-auto custom-scrollbar space-y-2 pr-2">
                        {history.slice().reverse().map((h) => (
                            <button 
                                key={h.timestampValue}
                                onClick={() => setSelectedScan(h)}
                                className={`w-full text-left p-4 rounded-2xl border transition-all group ${selectedScan?.timestampValue === h.timestampValue ? 'bg-blue-600/10 border-blue-500/50 shadow-xl' : 'bg-slate-800 border-slate-700 hover:border-slate-500'}`}
                            >
                                <div className="flex justify-between items-center mb-1">
                                    <span className={`text-[10px] font-black ${h.sentimentScore >= 50 ? 'text-emerald-400' : 'text-red-400'}`}>{h.sentimentScore}% BIAS</span>
                                    <span className="text-[9px] font-mono text-slate-500">{new Date(h.timestampValue).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>
                                </div>
                                <p className="text-[10px] font-black text-white uppercase truncate">{new Date(h.timestampValue).toLocaleDateString()}</p>
                            </button>
                        ))}
                        {history.length === 0 && <p className="text-[10px] text-slate-600 italic py-10 text-center">No history detected.</p>}
                    </div>
                </div>
            </div>

            <div className="lg:col-span-3 space-y-8">
                {selectedScan && (
                    <div className="bg-blue-600/10 border border-blue-500/20 p-6 rounded-3xl flex flex-col md:flex-row items-center justify-between gap-6 animate-fade-in">
                        <div className="flex items-center gap-4">
                            <div className="w-10 h-10 bg-blue-600/20 rounded-xl flex items-center justify-center text-blue-400">📜</div>
                            <div>
                                <h4 className="text-white font-black text-xs uppercase tracking-widest">Archive Selected</h4>
                                <p className="text-[10px] text-slate-500 uppercase font-bold">Entry: {new Date(selectedScan.timestampValue).toLocaleString()}</p>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-3 w-full md:w-auto">
                            <button 
                                onClick={() => handleShare(selectedScan)}
                                className="flex-1 md:flex-none bg-slate-800 hover:bg-slate-700 text-slate-300 px-6 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all shadow-xl active:scale-95 border border-slate-700 flex items-center justify-center gap-2"
                            >
                                <span>📤</span> SHARE
                            </button>
                            <button 
                                onClick={() => onRestore?.(selectedScan)}
                                className="flex-1 md:flex-none bg-blue-600 hover:bg-blue-500 text-white px-8 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all shadow-xl active:scale-95"
                            >
                                RESTORE TO TERMINAL
                            </button>
                        </div>
                    </div>
                )}

                <div className="bg-slate-800 border border-slate-700 rounded-[3rem] p-10 shadow-3xl h-[400px] relative">
                    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                        <ComposedChart data={timelineData}>
                            <defs><linearGradient id="intelGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2}/><stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/></linearGradient></defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} opacity={0.3} />
                            <XAxis dataKey="timeStr" stroke="#475569" tick={{fontSize: 9}} axisLine={false} />
                            <YAxis domain={[0, 100]} stroke="#475569" tick={{fontSize: 9}} axisLine={false} />
                            <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: 'none', borderRadius: '16px' }} />
                            <ReferenceLine y={50} stroke="#334155" strokeDasharray="3 3" />
                            <Area type="monotone" dataKey="score" stroke="#3b82f6" strokeWidth={4} fillOpacity={1} fill="url(#intelGrad)" animationDuration={1000} />
                        </ComposedChart>
                    </ResponsiveContainer>
                </div>

                <div className="bg-slate-800 border border-slate-700 rounded-[3rem] p-6 md:p-10 shadow-3xl">
                    <h3 className="text-2xl font-black text-white uppercase tracking-tighter mb-8">Archived Intercepts</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {activeData?.globalNews.map((item, idx) => (
                            <div key={`${item.headline}-${idx}`} className="bg-slate-900 border border-slate-800 p-6 rounded-3xl group flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 hover:border-slate-600 transition-colors">
                                <div className="flex items-start gap-5 flex-grow">
                                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border transition-all ${item.impact === 'High' ? 'bg-red-500/10 border-red-500/30 text-red-500' : 'bg-slate-800 border-slate-700 text-slate-600'}`}>
                                        {item.impact === 'High' ? '🔥' : '📄'}
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-3 mb-2">
                                            <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded border ${item.impact === 'High' ? 'bg-red-500/10 text-red-400 border-red-500/30' : 'bg-slate-800 text-slate-500 border-slate-700'}`}>{item.impact} Impact</span>
                                            <span className="text-[9px] font-black text-blue-500 uppercase tracking-widest">{item.category || 'MARKET'}</span>
                                        </div>
                                        <h4 className="text-base font-black text-white uppercase tracking-tight leading-tight">{item.headline}</h4>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {chartData.length > 0 && <HistoricalChart data={chartData} />}
            </div>
        </div>
    </div>
  );
};

export default IntelligencePage;
