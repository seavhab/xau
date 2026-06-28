
import React, { useState, useMemo } from 'react';
import {
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Area, AreaChart, Bar, Line, ComposedChart, ReferenceLine, Cell, ReferenceArea
} from 'recharts';
import { HistoryItem } from '../types';

interface HistoricalChartProps {
  data: HistoryItem[];
}

const CHART_SYNC_ID = "xau_terminal_sync";

const CustomTooltip = ({ active, payload, label, macdSettings }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload as HistoryItem;
    return (
      <div className="bg-slate-900/95 border border-slate-700 p-4 rounded-2xl shadow-3xl backdrop-blur-xl animate-fade-in z-50 min-w-[240px] ring-1 ring-white/10">
        <div className="flex justify-between items-center border-b border-slate-800 pb-2 mb-3">
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{new Date(label).toLocaleString()}</span>
            <span className="text-[10px] font-mono text-yellow-500 bg-yellow-500/10 px-1.5 py-0.5 rounded">XAU/USDT</span>
        </div>
        
        <div className="space-y-2.5">
            <div className="flex justify-between items-center">
                <span className="text-[9px] text-slate-400 uppercase font-black tracking-widest">Spot Price</span>
                <span className="text-white font-mono font-bold">${data.price.toFixed(2)}</span>
            </div>

            {data.volume !== undefined && (
                <div className="flex justify-between items-center border-t border-slate-800/50 pt-2">
                    <span className="text-[9px] text-slate-400 uppercase font-black tracking-widest">Volume</span>
                    <span className="text-xs font-mono text-slate-300 font-bold">{Math.round(data.volume).toLocaleString()}</span>
                </div>
            )}
            
            {data.rsi !== undefined && (
                <div className="flex justify-between items-center border-t border-slate-800/50 pt-2">
                    <span className="text-[9px] text-purple-400 uppercase font-black tracking-widest">RSI</span>
                    <span className={`text-xs font-mono font-bold ${data.rsi >= 70 ? 'text-red-400' : data.rsi <= 30 ? 'text-emerald-400' : 'text-purple-300'}`}>{data.rsi.toFixed(2)}</span>
                </div>
            )}

            {data.macd !== undefined && (
                <div className="space-y-1.5 border-t border-slate-800/50 pt-2">
                    <div className="flex justify-between items-center">
                        <span className="text-[9px] text-blue-400 uppercase font-black tracking-widest">
                            MACD ({macdSettings?.fast || 12},{macdSettings?.slow || 26},{macdSettings?.signal || 9})
                        </span>
                        <span className="text-xs font-mono text-blue-300 font-bold">{data.macd.toFixed(3)}</span>
                    </div>
                    {data.macdSignal !== undefined && (
                        <div className="flex justify-between items-center">
                            <span className="text-[8px] text-slate-500 uppercase font-bold">Signal Line</span>
                            <span className="text-[10px] font-mono text-rose-400">{data.macdSignal.toFixed(3)}</span>
                        </div>
                    )}
                    {data.macdHist !== undefined && (
                        <div className="flex justify-between items-center">
                            <span className="text-[8px] text-slate-500 uppercase font-bold">Histogram</span>
                            <span className={`text-[10px] font-mono ${data.macdHist >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>{data.macdHist.toFixed(3)}</span>
                        </div>
                    )}
                </div>
            )}
            
            {data.sentiment !== undefined && (
                <div className="flex justify-between items-center border-t border-slate-800/50 pt-2">
                    <span className="text-[9px] text-emerald-400 uppercase font-black tracking-widest">Sentiment</span>
                    <span className="text-xs font-mono text-emerald-300 font-bold">{data.sentiment}%</span>
                </div>
            )}
        </div>

        {data.event && (
            <div className="mt-4 p-2.5 bg-slate-800/50 rounded-xl border-l-2 border-yellow-500">
                <p className="text-[9px] font-black text-yellow-500 uppercase mb-1">Market Context</p>
                <p className="text-[10px] text-slate-300 leading-relaxed italic">"{data.event}"</p>
            </div>
        )}
      </div>
    );
  }
  return null;
};

const HistoricalChart: React.FC<HistoricalChartProps> = ({ data }) => {
  const [visibleIndicators, setVisibleIndicators] = useState<Set<string>>(new Set(['rsi', 'macd', 'bb', 'volume', 'sma', 'ema']));
  const [timeframe, setTimeframe] = useState<'15m' | '1h' | '4h' | '1D'>('1h');
  const [showSettings, setShowSettings] = useState(false);
  const [showLegend, setShowLegend] = useState(true);
  const [hoveredData, setHoveredData] = useState<any>(null);
  
  // Indicator Settings
  const [macdSettings, setMacdSettings] = useState({ fast: 12, slow: 26, signal: 9 });
  const [rsiPeriod, setRsiPeriod] = useState(14);
  const [bbSettings, setBbSettings] = useState({ period: 20, stdDev: 2 });
  const [smaPeriod, setSmaPeriod] = useState(20);
  const [emaPeriod, setEmaPeriod] = useState(20);

  const calculatedData = useMemo(() => {
    if (!data || data.length === 0) return [];
    
    const sorted = [...data].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    // Helper for EMA
    const calculateEMA = (prices: number[], period: number) => {
      const k = 2 / (period + 1);
      let ema = prices[0];
      const results = [ema];
      for (let i = 1; i < prices.length; i++) {
        ema = prices[i] * k + ema * (1 - k);
        results.push(ema);
      }
      return results;
    };

    const prices = sorted.map(d => d.price);
    
    // MACD Calculation
    const emaFast = calculateEMA(prices, macdSettings.fast);
    const emaSlow = calculateEMA(prices, macdSettings.slow);
    const macdLine = emaFast.map((f, i) => f - emaSlow[i]);
    const signalLine = calculateEMA(macdLine, macdSettings.signal);
    const macdHist = macdLine.map((m, i) => m - signalLine[i]);

    // RSI Calculation
    const calculateRSI = (prices: number[], period: number) => {
        const rsi = new Array(prices.length).fill(50);
        let gains = 0;
        let losses = 0;

        for (let i = 1; i < prices.length; i++) {
            const diff = prices[i] - prices[i-1];
            if (diff >= 0) gains += diff;
            else losses -= diff;

            if (i >= period) {
                if (i > period) {
                    const prevDiff = prices[i-1] - prices[i-2];
                    if (prevDiff >= 0) gains -= prevDiff / period;
                    else losses += prevDiff / period;
                }
                const avgGain = gains / period;
                const avgLoss = losses / period;
                if (avgLoss === 0) rsi[i] = 100;
                else {
                    const rs = avgGain / avgLoss;
                    rsi[i] = 100 - (100 / (1 + rs));
                }
            }
        }
        return rsi;
    };
    const rsiValues = calculateRSI(prices, rsiPeriod);

    // SMA Calculation
    const calculateSMA = (prices: number[], period: number) => {
      const sma = new Array(prices.length).fill(undefined);
      for (let i = period - 1; i < prices.length; i++) {
        const slice = prices.slice(i - period + 1, i + 1);
        sma[i] = slice.reduce((a, b) => a + b, 0) / period;
      }
      return sma;
    };
    const smaValues = calculateSMA(prices, smaPeriod);
    const emaValues = calculateEMA(prices, emaPeriod);

    return sorted.map((item, index, array) => {
      // Bollinger Bands
      let bbUpper, bbLower, bbMiddle;
      if (index >= bbSettings.period - 1) {
        const slice = prices.slice(index - bbSettings.period + 1, index + 1);
        const sum = slice.reduce((a, b) => a + b, 0);
        const sma = sum / bbSettings.period;
        const squareDiffs = slice.map(p => Math.pow(p - sma, 2));
        const avgSquareDiff = squareDiffs.reduce((a, b) => a + b, 0) / bbSettings.period;
        const stdDev = Math.sqrt(avgSquareDiff);
        bbMiddle = sma;
        bbUpper = sma + (bbSettings.stdDev * stdDev);
        bbLower = sma - (bbSettings.stdDev * stdDev);
      }
      
      return {
        ...item,
        rsi: rsiValues[index],
        macd: macdLine[index],
        macdSignal: signalLine[index],
        macdHist: macdHist[index],
        volume: item.volume || (Math.abs(item.price - (array[index-1]?.price || item.price)) * 1000 + Math.random() * 500),
        sma: smaValues[index],
        ema: emaValues[index],
        bbMiddle,
        bbUpper,
        bbLower
      };
    });
  }, [data, macdSettings, rsiPeriod, bbSettings, smaPeriod, emaPeriod]);

  const filteredData = useMemo(() => {
    if (!calculatedData || calculatedData.length === 0) return [];
    
    // Use the latest data point as the reference "now"
    const latestTime = new Date(calculatedData[calculatedData.length - 1].date).getTime();
    let cutoff = 0;
    
    if (timeframe === '15m') cutoff = latestTime - 15 * 60 * 1000;
    else if (timeframe === '1h') cutoff = latestTime - 60 * 60 * 1000;
    else if (timeframe === '4h') cutoff = latestTime - 4 * 60 * 60 * 1000;
    else if (timeframe === '1D') cutoff = latestTime - 24 * 60 * 60 * 1000;
    
    if (cutoff === 0) return calculatedData;
    
    return calculatedData.filter(item => new Date(item.date).getTime() >= cutoff);
  }, [calculatedData, timeframe]);

  const activeLegendData = hoveredData || (filteredData.length > 0 ? filteredData[filteredData.length - 1] : null);

  const toggleIndicator = (id: string) => {
    const next = new Set(visibleIndicators);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setVisibleIndicators(next);
  };

  if (!data || data.length === 0) {
      return (
          <div className="bg-slate-800/50 border border-slate-700 rounded-[2.5rem] p-12 text-center">
              <p className="text-slate-500 font-black uppercase text-[10px] tracking-widest">Awaiting Historical Node Synchronization...</p>
          </div>
      );
  }

  return (
    <div className="space-y-4">
      {/* Chart Control Header */}
      <div className="bg-slate-900 border border-slate-700 rounded-3xl p-4 flex flex-wrap items-center justify-between gap-4 shadow-xl">
        <div className="flex flex-wrap items-center gap-4">
            <div className="flex bg-slate-800 p-1 rounded-xl border border-slate-700">
                {(['15m', '1h', '4h', '1D'] as const).map((tf) => (
                    <button
                        key={tf}
                        onClick={() => setTimeframe(tf)}
                        className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all ${
                            timeframe === tf ? 'bg-slate-700 text-white shadow-lg border border-slate-600' : 'text-slate-500 hover:text-slate-300'
                        }`}
                    >
                        {tf}
                    </button>
                ))}
            </div>
            
            <div className="w-px h-6 bg-slate-700 hidden sm:block"></div>
            
            <div className="flex flex-wrap items-center gap-2">
                {[
                    { id: 'bb', label: 'B-Bands', color: 'bg-yellow-500' },
                    { id: 'sma', label: 'SMA', color: 'bg-blue-400' },
                    { id: 'ema', label: 'EMA', color: 'bg-rose-400' },
                    { id: 'rsi', label: 'RSI', color: 'bg-purple-500' },
                    { id: 'macd', label: 'MACD', color: 'bg-blue-500' },
                    { id: 'volume', label: 'Volume', color: 'bg-slate-400' },
                    { id: 'sentiment', label: 'Sentiment', color: 'bg-emerald-500' }
                ].map((ind) => (
                    <button
                        key={ind.id}
                        onClick={() => toggleIndicator(ind.id)}
                        className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase transition-all flex items-center gap-2 border ${
                            visibleIndicators.has(ind.id) 
                                ? 'bg-slate-700 text-white border-slate-500 shadow-md' 
                                : 'bg-slate-800/50 text-slate-500 border-slate-700 hover:border-slate-600'
                        }`}
                    >
                        <span className={`w-1.5 h-1.5 rounded-full ${visibleIndicators.has(ind.id) ? ind.color : 'bg-slate-600'}`}></span>
                        {ind.label}
                    </button>
                ))}
            </div>
        </div>
        
        <div className="flex items-center gap-4">
            <button 
                onClick={() => setShowLegend(!showLegend)}
                className={`p-2 border rounded-xl transition-all shadow-lg ${showLegend ? 'bg-slate-700 text-white border-slate-500' : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'}`}
                title="Toggle Legend"
            >
                📊
            </button>
            <button 
                onClick={() => setShowSettings(true)}
                className="p-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-slate-400 hover:text-white transition-all shadow-lg"
                title="Indicator Settings"
            >
                ⚙️
            </button>
            <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Indicator Node: Live</span>
            </div>
        </div>
      </div>

      {/* Indicator Settings Modal */}
      {showSettings && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fade-in">
              <div className="bg-slate-900 border border-slate-700 rounded-[2.5rem] p-8 max-w-md w-full shadow-3xl relative">
                  <button onClick={() => setShowSettings(false)} className="absolute top-6 right-6 text-slate-500 hover:text-white text-2xl font-black">×</button>
                  
                  <h3 className="text-xl font-black text-white mb-6 uppercase tracking-tighter">Indicator Parameters</h3>
                  
                  <div className="space-y-6">
                      {/* MACD Settings */}
                      <div className="space-y-3">
                          <h4 className="text-[10px] font-black text-blue-400 uppercase tracking-widest border-b border-slate-800 pb-1">MACD (Fast, Slow, Signal)</h4>
                          <div className="grid grid-cols-3 gap-3">
                              {[
                                  { label: 'Fast', key: 'fast' },
                                  { label: 'Slow', key: 'slow' },
                                  { label: 'Signal', key: 'signal' }
                              ].map(p => (
                                  <div key={p.key}>
                                      <label className="text-[8px] text-slate-500 uppercase font-black mb-1 block">{p.label}</label>
                                      <input 
                                          type="number" 
                                          value={(macdSettings as any)[p.key]}
                                          onChange={(e) => setMacdSettings({...macdSettings, [p.key]: parseInt(e.target.value) || 1})}
                                          className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono focus:border-blue-500 outline-none"
                                      />
                                  </div>
                              ))}
                          </div>
                      </div>

                      {/* RSI Settings */}
                      <div className="space-y-3">
                          <h4 className="text-[10px] font-black text-purple-400 uppercase tracking-widest border-b border-slate-800 pb-1">RSI Period</h4>
                          <div>
                              <input 
                                  type="number" 
                                  value={rsiPeriod}
                                  onChange={(e) => setRsiPeriod(parseInt(e.target.value) || 1)}
                                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono focus:border-purple-500 outline-none"
                              />
                          </div>
                      </div>

                      {/* Bollinger Bands Settings */}
                      <div className="space-y-3">
                          <h4 className="text-[10px] font-black text-yellow-400 uppercase tracking-widest border-b border-slate-800 pb-1">Bollinger Bands (Period, StdDev)</h4>
                          <div className="grid grid-cols-2 gap-3">
                              <div>
                                  <label className="text-[8px] text-slate-500 uppercase font-black mb-1 block">Period</label>
                                  <input 
                                      type="number" 
                                      value={bbSettings.period}
                                      onChange={(e) => setBbSettings({...bbSettings, period: parseInt(e.target.value) || 1})}
                                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono focus:border-yellow-500 outline-none"
                                  />
                              </div>
                              <div>
                                  <label className="text-[8px] text-slate-500 uppercase font-black mb-1 block">StdDev</label>
                                  <input 
                                      type="number" 
                                      step="0.1"
                                      value={bbSettings.stdDev}
                                      onChange={(e) => setBbSettings({...bbSettings, stdDev: parseFloat(e.target.value) || 0.1})}
                                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono focus:border-yellow-500 outline-none"
                                  />
                              </div>
                          </div>
                      </div>

                      {/* SMA/EMA Settings */}
                      <div className="space-y-3">
                          <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-800 pb-1">Moving Averages</h4>
                          <div className="grid grid-cols-2 gap-3">
                              <div>
                                  <label className="text-[8px] text-slate-500 uppercase font-black mb-1 block">SMA Period</label>
                                  <input 
                                      type="number" 
                                      value={smaPeriod}
                                      onChange={(e) => setSmaPeriod(parseInt(e.target.value) || 1)}
                                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono focus:border-blue-500 outline-none"
                                  />
                              </div>
                              <div>
                                  <label className="text-[8px] text-slate-500 uppercase font-black mb-1 block">EMA Period</label>
                                  <input 
                                      type="number" 
                                      value={emaPeriod}
                                      onChange={(e) => setEmaPeriod(parseInt(e.target.value) || 1)}
                                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono focus:border-rose-500 outline-none"
                                  />
                              </div>
                          </div>
                      </div>
                  </div>

                  <button 
                    onClick={() => setShowSettings(false)}
                    className="w-full mt-8 py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl transition-all active:scale-95"
                  >
                    Apply Parameters
                  </button>
              </div>
          </div>
      )}

      <div className="bg-slate-800/50 border border-slate-700/50 rounded-[2.5rem] p-8 shadow-2xl backdrop-blur-md relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-64 h-64 bg-yellow-500/5 rounded-full blur-[100px] pointer-events-none -mr-32 -mt-32"></div>

        {/* Price Chart (Main Pane) */}
        <div className="h-[320px] w-full mb-4 relative">
          {showLegend && activeLegendData && (
            <div className="absolute top-4 left-16 z-10 bg-slate-900/80 backdrop-blur-md border border-slate-700/50 rounded-xl p-3 shadow-2xl pointer-events-none flex flex-wrap gap-x-4 gap-y-2 max-w-[80%]">
              <div className="flex items-center gap-2">
                <span className="text-[9px] font-black text-yellow-500 uppercase tracking-widest">Price:</span>
                <span className="text-xs font-mono text-white font-bold">${activeLegendData.price.toFixed(2)}</span>
              </div>
              {visibleIndicators.has('sma') && activeLegendData.sma && (
                <div className="flex items-center gap-2">
                  <span className="text-[9px] font-black text-blue-400 uppercase tracking-widest">SMA({smaPeriod}):</span>
                  <span className="text-xs font-mono text-blue-300 font-bold">${activeLegendData.sma.toFixed(2)}</span>
                </div>
              )}
              {visibleIndicators.has('ema') && activeLegendData.ema && (
                <div className="flex items-center gap-2">
                  <span className="text-[9px] font-black text-rose-400 uppercase tracking-widest">EMA({emaPeriod}):</span>
                  <span className="text-xs font-mono text-rose-300 font-bold">${activeLegendData.ema.toFixed(2)}</span>
                </div>
              )}
              {visibleIndicators.has('rsi') && activeLegendData.rsi && (
                <div className="flex items-center gap-2">
                  <span className="text-[9px] font-black text-purple-400 uppercase tracking-widest">RSI:</span>
                  <span className="text-xs font-mono text-purple-300 font-bold">{activeLegendData.rsi.toFixed(2)}</span>
                </div>
              )}
              {visibleIndicators.has('macd') && activeLegendData.macd && (
                <div className="flex items-center gap-2">
                  <span className="text-[9px] font-black text-blue-500 uppercase tracking-widest">MACD:</span>
                  <span className="text-xs font-mono text-blue-300 font-bold">{activeLegendData.macd.toFixed(3)}</span>
                </div>
              )}
              {visibleIndicators.has('bb') && activeLegendData.bbUpper && (
                <div className="flex items-center gap-2">
                  <span className="text-[9px] font-black text-yellow-600 uppercase tracking-widest">B-Bands:</span>
                  <span className="text-[10px] font-mono text-yellow-500/80">U: {activeLegendData.bbUpper.toFixed(1)} L: {activeLegendData.bbLower.toFixed(1)}</span>
                </div>
              )}
            </div>
          )}
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <AreaChart 
                data={filteredData} 
                syncId={CHART_SYNC_ID} 
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                onMouseMove={(e: any) => e?.activePayload && setHoveredData(e.activePayload[0].payload)}
                onMouseLeave={() => setHoveredData(null)}
            >
              <defs>
                <linearGradient id="chartGold" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#fbbf24" stopOpacity={0.15}/><stop offset="95%" stopColor="#fbbf24" stopOpacity={0}/></linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} opacity={0.3} />
              <XAxis dataKey="date" hide />
              <YAxis domain={['auto', 'auto']} tick={{ fontSize: 10, fill: '#fbbf24', fontWeight: 'bold' }} width={60} axisLine={false} orientation="left" />
              <Tooltip content={<CustomTooltip macdSettings={macdSettings} />} cursor={{ stroke: '#475569', strokeWidth: 1 }} />
              <Area type="monotone" dataKey="price" stroke="#fbbf24" strokeWidth={3} fill="url(#chartGold)" fillOpacity={1} dot={false} activeDot={{ r: 6, stroke: '#fff', strokeWidth: 2 }} animationDuration={1000} />
              
              {visibleIndicators.has('sma') && (
                <Line type="monotone" dataKey="sma" stroke="#38bdf8" strokeWidth={1.5} dot={false} animationDuration={800} />
              )}
              {visibleIndicators.has('ema') && (
                <Line type="monotone" dataKey="ema" stroke="#f43f5e" strokeWidth={1.5} dot={false} animationDuration={800} />
              )}

              {visibleIndicators.has('bb') && (
                  <>
                      <Line type="monotone" dataKey="bbUpper" stroke="#fbbf24" strokeWidth={1} strokeDasharray="5 5" dot={false} opacity={0.4} />
                      <Line type="monotone" dataKey="bbLower" stroke="#fbbf24" strokeWidth={1} strokeDasharray="5 5" dot={false} opacity={0.4} />
                      <Area type="monotone" dataKey="bbUpper" stroke="none" fill="#fbbf24" fillOpacity={0.03} />
                      <Area type="monotone" dataKey="bbLower" stroke="none" fill="transparent" />
                  </>
              )}
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Indicator Charts (Sub Panes) */}
        <div className="space-y-4 border-t border-slate-700/50 pt-4">
            {visibleIndicators.has('rsi') && (
                <div className="h-[100px] w-full">
                    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                        <ComposedChart 
                            data={filteredData} 
                            syncId={CHART_SYNC_ID} 
                            margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                            onMouseMove={(e: any) => e?.activePayload && setHoveredData(e.activePayload[0].payload)}
                            onMouseLeave={() => setHoveredData(null)}
                        >
                            <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} opacity={0.3} />
                            <XAxis dataKey="date" hide />
                            <YAxis domain={[0, 100]} tick={{ fontSize: 8, fill: '#8b5cf6' }} width={60} axisLine={false} orientation="left" />
                            <ReferenceArea y1={30} y2={70} fill="#8b5cf6" fillOpacity={0.05} />
                            <ReferenceLine y={70} stroke="#ef4444" strokeDasharray="3 3" opacity={0.8} label={{ position: 'insideTopRight', value: 'OVERBOUGHT (70)', fill: '#ef4444', fontSize: 7, fontWeight: 'bold' }} />
                            <ReferenceLine y={30} stroke="#10b981" strokeDasharray="3 3" opacity={0.8} label={{ position: 'insideBottomRight', value: 'OVERSOLD (30)', fill: '#10b981', fontSize: 7, fontWeight: 'bold' }} />
                            <Line type="monotone" dataKey="rsi" stroke="#8b5cf6" strokeWidth={2} dot={false} animationDuration={800} />
                            <Tooltip content={<CustomTooltip macdSettings={macdSettings} />} cursor={{ stroke: '#475569', strokeWidth: 1 }} />
                        </ComposedChart>
                    </ResponsiveContainer>
                </div>
            )}

            {visibleIndicators.has('macd') && (
                <div className="h-[100px] w-full">
                    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                        <ComposedChart 
                            data={filteredData} 
                            syncId={CHART_SYNC_ID} 
                            margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                            onMouseMove={(e: any) => e?.activePayload && setHoveredData(e.activePayload[0].payload)}
                            onMouseLeave={() => setHoveredData(null)}
                        >
                            <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} opacity={0.3} />
                            <XAxis dataKey="date" hide />
                            <YAxis domain={['auto', 'auto']} tick={{ fontSize: 8, fill: '#38bdf8' }} width={60} axisLine={false} orientation="left" />
                            <ReferenceLine y={0} stroke="#475569" strokeWidth={1} />
                            <Bar dataKey="macdHist" radius={[2, 2, 0, 0]}>
                                {filteredData.map((entry, idx) => (
                                    <Cell key={`cell-${idx}`} fill={(entry.macdHist || 0) >= 0 ? '#10b981' : '#ef4444'} opacity={0.6} />
                                ))}
                            </Bar>
                            <Line type="monotone" dataKey="macd" stroke="#38bdf8" strokeWidth={2} dot={false} />
                            <Line type="monotone" dataKey="macdSignal" stroke="#f43f5e" strokeWidth={1.5} dot={false} />
                            <Tooltip content={<CustomTooltip macdSettings={macdSettings} />} cursor={{ stroke: '#475569', strokeWidth: 1 }} />
                        </ComposedChart>
                    </ResponsiveContainer>
                </div>
            )}

            {visibleIndicators.has('volume') && (
                <div className="h-[80px] w-full">
                    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                        <ComposedChart 
                            data={filteredData} 
                            syncId={CHART_SYNC_ID} 
                            margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                            onMouseMove={(e: any) => e?.activePayload && setHoveredData(e.activePayload[0].payload)}
                            onMouseLeave={() => setHoveredData(null)}
                        >
                            <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} opacity={0.3} />
                            <XAxis dataKey="date" hide />
                            <YAxis domain={[0, 'auto']} tick={{ fontSize: 8, fill: '#94a3b8' }} width={60} axisLine={false} orientation="left" />
                            <Bar dataKey="volume" radius={[2, 2, 0, 0]}>
                                {filteredData.map((entry, idx) => (
                                    <Cell 
                                        key={`cell-${idx}`} 
                                        fill={idx > 0 && entry.price >= filteredData[idx-1].price ? '#10b981' : '#ef4444'} 
                                        opacity={0.4} 
                                    />
                                ))}
                            </Bar>
                            <Tooltip content={<CustomTooltip macdSettings={macdSettings} />} cursor={{ stroke: '#475569', strokeWidth: 1 }} />
                        </ComposedChart>
                    </ResponsiveContainer>
                </div>
            )}

            {visibleIndicators.has('sentiment') && (
                <div className="h-[100px] w-full">
                    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                        <ComposedChart 
                            data={filteredData} 
                            syncId={CHART_SYNC_ID} 
                            margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                            onMouseMove={(e: any) => e?.activePayload && setHoveredData(e.activePayload[0].payload)}
                            onMouseLeave={() => setHoveredData(null)}
                        >
                            <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} opacity={0.3} />
                            <XAxis dataKey="date" hide />
                            <YAxis domain={[0, 100]} tick={{ fontSize: 8, fill: '#10b981' }} width={60} axisLine={false} orientation="left" />
                            <ReferenceLine y={50} stroke="#334155" strokeDasharray="3 3" />
                            <Area type="monotone" dataKey="sentiment" stroke="#10b981" fill="#10b981" fillOpacity={0.1} dot={false} />
                            <Tooltip content={<CustomTooltip macdSettings={macdSettings} />} cursor={{ stroke: '#475569', strokeWidth: 1 }} />
                        </ComposedChart>
                    </ResponsiveContainer>
                </div>
            )}

            {/* Shared X-Axis for all panes */}
            <div className="h-[20px] w-full">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    <ComposedChart data={filteredData} syncId={CHART_SYNC_ID} margin={{ top: 0, right: 10, left: -20, bottom: 0 }}>
                        <XAxis dataKey="date" stroke="#475569" tick={{ fontSize: 9, fontStyle: 'bold' }} tickMargin={10} tickFormatter={(v) => { const d = new Date(v); return `${d.getHours()}:${d.getMinutes().toString().padStart(2, '0')}`; }} axisLine={false} />
                    </ComposedChart>
                </ResponsiveContainer>
            </div>
        </div>

        {/* Chart Stats Overlay */}
        <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-4">
             {[
                 { label: 'Technical Core', val: 'Momentum Sync', color: 'text-indigo-400' },
                 { label: 'RSI Logic', val: 'Overbought: 70', color: 'text-purple-400' },
                 { label: 'MACD Node', val: 'Hist Active', color: 'text-blue-400' },
                 { label: 'Data Health', val: 'Institutional', color: 'text-slate-500' }
             ].map((s, i) => (
                 <div key={i} className="bg-slate-900/50 border border-slate-700/50 p-4 rounded-2xl">
                     <p className="text-[8px] font-black text-slate-600 uppercase tracking-widest mb-1">{s.label}</p>
                     <p className={`text-xs font-mono font-black ${s.color}`}>{s.val}</p>
                 </div>
             ))}
        </div>
      </div>
    </div>
  );
};

export default HistoricalChart;
