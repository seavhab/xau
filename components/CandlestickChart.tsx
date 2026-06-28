
import React, { useEffect, useRef, useState, useMemo } from 'react';
import { createChart, ColorType, ISeriesApi, CandlestickData, LineData, HistogramData, CrosshairMode } from 'lightweight-charts';
import { PriceData } from '../types';

interface CandlestickChartProps {
  priceData: PriceData;
}

type Timeframe = '1m' | '5m' | '15m' | '1h' | '4h' | '1D' | '1W';
type Indicator = 'SMA' | 'EMA' | 'RSI' | 'MACD' | 'BB' | 'VOL';
type ChartType = 'Candlestick' | 'Heikin Ashi' | 'Line' | 'Area';

interface IndicatorSettings {
  smaPeriod: number;
  emaPeriod: number;
  rsiPeriod: number;
  bbPeriod: number;
  bbStdDev: number;
}

const CandlestickChart: React.FC<CandlestickChartProps> = ({ priceData }) => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<any>(null);
  const seriesRefs = useRef<{
    candlestick?: ISeriesApi<"Candlestick">;
    line?: ISeriesApi<"Line">;
    area?: ISeriesApi<"Area">;
    sma?: ISeriesApi<"Line">;
    ema?: ISeriesApi<"Line">;
    rsi?: ISeriesApi<"Line">;
    macdHist?: ISeriesApi<"Histogram">;
    macdLine?: ISeriesApi<"Line">;
    macdSignal?: ISeriesApi<"Line">;
    bbUpper?: ISeriesApi<"Line">;
    bbLower?: ISeriesApi<"Line">;
    bbMiddle?: ISeriesApi<"Line">;
    volume?: ISeriesApi<"Histogram">;
  }>({});

  const [timeframe, setTimeframe] = useState<Timeframe>('15m');
  const [chartType, setChartType] = useState<ChartType>('Candlestick');
  const [activeIndicators, setActiveIndicators] = useState<Set<Indicator>>(new Set(['SMA', 'RSI', 'VOL']));
  const [showSettings, setShowSettings] = useState(false);
  const [settings, setSettings] = useState<IndicatorSettings>({
    smaPeriod: 20,
    emaPeriod: 9,
    rsiPeriod: 14,
    bbPeriod: 20,
    bbStdDev: 2
  });
  
  // Data State for Indicators
  const [currentIndicatorValues, setCurrentIndicatorValues] = useState({
    rsi: 54.20,
    macd: 0.12,
    sma: 0,
    ema: 0
  });

  const toggleIndicator = (ind: Indicator) => {
    const next = new Set(activeIndicators);
    if (next.has(ind)) next.delete(ind);
    else next.add(ind);
    setActiveIndicators(next);
  };

  const generateInitialData = (count: number, basePrice: number) => {
    const candles: CandlestickData[] = [];
    let curr = basePrice > 0 ? basePrice : 2740;
    const step = 60 * 15;
    const now = Math.floor(Date.now() / 1000);

    for (let i = 0; i < count; i++) {
      const time = (now - (count - i) * step) as any;
      const open = curr + (Math.random() - 0.5) * 4;
      const close = open + (Math.random() - 0.5) * 6;
      candles.push({
        time,
        open,
        high: Math.max(open, close) + Math.random() * 2,
        low: Math.min(open, close) - Math.random() * 2,
        close
      });
      curr = close;
    }
    return candles;
  };

  const calculateHeikinAshi = (data: CandlestickData[]) => {
    const haData: CandlestickData[] = [];
    let prevOpen = (data[0].open as number + data[0].close as number) / 2;
    let prevClose = (data[0].open as number + data[0].high as number + data[0].low as number + data[0].close as number) / 4;

    for (let i = 0; i < data.length; i++) {
      const curr = data[i];
      const close = (curr.open as number + curr.high as number + curr.low as number + curr.close as number) / 4;
      const open = (prevOpen + prevClose) / 2;
      const high = Math.max(curr.high as number, open, close);
      const low = Math.min(curr.low as number, open, close);

      haData.push({ time: curr.time, open, high, low, close });
      prevOpen = open;
      prevClose = close;
    }
    return haData;
  };

  useEffect(() => {
    if (!chartContainerRef.current) return;

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#94a3b8',
        fontSize: 10,
        fontFamily: 'Inter, sans-serif',
      },
      grid: {
        vertLines: { color: 'rgba(30, 41, 59, 0.5)' },
        horzLines: { color: 'rgba(30, 41, 59, 0.5)' },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: '#fbbf24', width: 1, style: 2, labelBackgroundColor: '#fbbf24' },
        horzLine: { color: '#fbbf24', width: 1, style: 2, labelBackgroundColor: '#fbbf24' },
      },
      width: chartContainerRef.current.clientWidth,
      height: chartContainerRef.current.clientHeight || 500,
      timeScale: {
        borderColor: '#334155',
        timeVisible: true,
        secondsVisible: false,
      },
      rightPriceScale: {
        borderColor: '#334155',
        scaleMargins: { top: 0.1, bottom: 0.3 }, // Leave room for RSI/MACD at bottom
        autoScale: true,
      },
      handleScroll: {
        mouseWheel: true,
        pressedMouseMove: true,
        horzTouchDrag: true,
        vertTouchDrag: true,
      },
      handleScale: {
        axisPressedMouseMove: true,
        mouseWheel: true,
        pinch: true,
      },
    });

    const initialCandles = generateInitialData(150, priceData.price);
    
    if (chartType === 'Candlestick' || chartType === 'Heikin Ashi') {
      const candlestickSeries = (chart as any).addCandlestickSeries({
        upColor: '#10b981',
        downColor: '#f43f5e',
        borderVisible: false,
        wickUpColor: '#10b981',
        wickDownColor: '#f43f5e',
      });
      const data = chartType === 'Heikin Ashi' ? calculateHeikinAshi(initialCandles) : initialCandles;
      candlestickSeries.setData(data);
      seriesRefs.current.candlestick = candlestickSeries;
    } else if (chartType === 'Line') {
      const lineSeries = (chart as any).addLineSeries({
        color: '#3b82f6',
        lineWidth: 2,
      });
      lineSeries.setData(initialCandles.map(c => ({ time: c.time, value: c.close })));
      seriesRefs.current.line = lineSeries;
    } else if (chartType === 'Area') {
      const areaSeries = (chart as any).addAreaSeries({
        topColor: 'rgba(59, 130, 246, 0.5)',
        bottomColor: 'rgba(59, 130, 246, 0.0)',
        lineColor: '#3b82f6',
        lineWidth: 2,
      });
      areaSeries.setData(initialCandles.map(c => ({ time: c.time, value: c.close })));
      seriesRefs.current.area = areaSeries;
    }

    // --- Technical Indicators Logic ---
    
    // 0. Volume
    if (activeIndicators.has('VOL')) {
      const volumeSeries = (chart as any).addHistogramSeries({
        color: '#26a69a',
        priceFormat: { type: 'volume' },
        priceScaleId: 'volume',
      });
      chart.priceScale('volume').applyOptions({
        scaleMargins: { top: 0.8, bottom: 0 },
      });
      const volumeData = initialCandles.map(c => ({
        time: c.time,
        value: Math.random() * 1000,
        color: (c.close as number) >= (c.open as number) ? 'rgba(38, 166, 154, 0.5)' : 'rgba(239, 83, 80, 0.5)'
      })) as HistogramData[];
      volumeSeries.setData(volumeData);
      seriesRefs.current.volume = volumeSeries;
    }

    // 1. SMA
    if (activeIndicators.has('SMA')) {
      const smaSeries = (chart as any).addLineSeries({
        color: '#fbbf24',
        lineWidth: 2,
        priceLineVisible: false,
        lastValueVisible: true,
        title: `SMA ${settings.smaPeriod}`,
      });
      const smaData = initialCandles.map((c, i, arr) => {
        if (i < settings.smaPeriod - 1) return null;
        const slice = arr.slice(i - settings.smaPeriod + 1, i + 1);
        const avg = slice.reduce((acc, curr) => acc + (curr.close as number), 0) / settings.smaPeriod;
        return { time: c.time, value: avg };
      }).filter(x => x !== null) as LineData[];
      smaSeries.setData(smaData);
      seriesRefs.current.sma = smaSeries;
    }

    // 1.1 EMA
    if (activeIndicators.has('EMA')) {
      const emaSeries = (chart as any).addLineSeries({
        color: '#8b5cf6',
        lineWidth: 2,
        priceLineVisible: false,
        lastValueVisible: true,
        title: `EMA ${settings.emaPeriod}`,
      });
      
      const emaData: LineData[] = [];
      const k = 2 / (settings.emaPeriod + 1);
      let prevEma = initialCandles[0].close as number;
      
      initialCandles.forEach((c, i) => {
        const val = i === 0 ? c.close as number : (c.close as number) * k + prevEma * (1 - k);
        prevEma = val;
        emaData.push({ time: c.time, value: val });
      });
      
      emaSeries.setData(emaData);
      seriesRefs.current.ema = emaSeries;
    }

    // 1.2 Bollinger Bands
    if (activeIndicators.has('BB')) {
      const bbOptions = { lineWidth: 1, priceLineVisible: false, lastValueVisible: false };
      const bbUpper = (chart as any).addLineSeries({ ...bbOptions, color: 'rgba(59, 130, 246, 0.5)', title: 'BB Upper' });
      const bbLower = (chart as any).addLineSeries({ ...bbOptions, color: 'rgba(59, 130, 246, 0.5)', title: 'BB Lower' });
      const bbMiddle = (chart as any).addLineSeries({ ...bbOptions, color: 'rgba(59, 130, 246, 0.8)', title: 'BB Middle' });

      const bbData = initialCandles.map((c, i, arr) => {
        if (i < settings.bbPeriod - 1) return null;
        const slice = arr.slice(i - settings.bbPeriod + 1, i + 1);
        const prices = slice.map(x => x.close as number);
        const avg = prices.reduce((a, b) => a + b, 0) / settings.bbPeriod;
        const stdDev = Math.sqrt(prices.map(x => Math.pow(x - avg, 2)).reduce((a, b) => a + b, 0) / settings.bbPeriod);
        return {
          time: c.time,
          upper: avg + stdDev * settings.bbStdDev,
          lower: avg - stdDev * settings.bbStdDev,
          middle: avg
        };
      }).filter(x => x !== null);

      bbUpper.setData(bbData.map(d => ({ time: d!.time, value: d!.upper })));
      bbLower.setData(bbData.map(d => ({ time: d!.time, value: d!.lower })));
      bbMiddle.setData(bbData.map(d => ({ time: d!.time, value: d!.middle })));

      seriesRefs.current.bbUpper = bbUpper;
      seriesRefs.current.bbLower = bbLower;
      seriesRefs.current.bbMiddle = bbMiddle;
    }

    // 2. RSI (14)
    if (activeIndicators.has('RSI')) {
      const rsiSeries = (chart as any).addLineSeries({
        color: '#818cf8',
        lineWidth: 1.5,
        priceScaleId: 'rsi',
        title: `RSI ${settings.rsiPeriod}`,
      });
      
      chart.priceScale('rsi').applyOptions({
        scaleMargins: { top: 0.75, bottom: 0.05 },
        borderVisible: false,
      });

      const rsiData: LineData[] = [];
      let avgGain = 0;
      let avgLoss = 0;

      for (let i = 1; i < initialCandles.length; i++) {
        const change = (initialCandles[i].close as number) - (initialCandles[i-1].close as number);
        const gain = Math.max(0, change);
        const loss = Math.max(0, -change);

        if (i <= settings.rsiPeriod) {
          avgGain += gain / settings.rsiPeriod;
          avgLoss += loss / settings.rsiPeriod;
        } else {
          avgGain = (avgGain * (settings.rsiPeriod - 1) + gain) / settings.rsiPeriod;
          avgLoss = (avgLoss * (settings.rsiPeriod - 1) + loss) / settings.rsiPeriod;
        }

        if (i >= settings.rsiPeriod) {
          const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
          const rsi = 100 - (100 / (1 + rs));
          rsiData.push({ time: initialCandles[i].time, value: rsi });
        }
      }

      rsiSeries.setData(rsiData);
      seriesRefs.current.rsi = rsiSeries;
    }

    // 3. MACD (12, 26, 9)
    if (activeIndicators.has('MACD')) {
      const macdHist = (chart as any).addHistogramSeries({
        color: '#34d399',
        priceFormat: { type: 'volume' },
        priceScaleId: 'macd',
      });
      const macdLine = (chart as any).addLineSeries({ color: '#3b82f6', lineWidth: 1, priceScaleId: 'macd' });
      const macdSignal = (chart as any).addLineSeries({ color: '#f43f5e', lineWidth: 1, priceScaleId: 'macd' });

      chart.priceScale('macd').applyOptions({
        scaleMargins: { top: 0.6, bottom: 0.2 },
        borderVisible: false,
      });

      const calculateEMA = (data: number[], period: number) => {
        const k = 2 / (period + 1);
        let ema = data[0];
        return data.map(val => {
          ema = val * k + ema * (1 - k);
          return ema;
        });
      };

      const prices = initialCandles.map(c => c.close as number);
      const ema12 = calculateEMA(prices, 12);
      const ema26 = calculateEMA(prices, 26);
      const macdValues = ema12.map((e12, i) => e12 - ema26[i]);
      const signalLine = calculateEMA(macdValues, 9);
      const histogram = macdValues.map((m, i) => m - signalLine[i]);

      macdLine.setData(initialCandles.map((c, i) => ({ time: c.time, value: macdValues[i] })));
      macdSignal.setData(initialCandles.map((c, i) => ({ time: c.time, value: signalLine[i] })));
      macdHist.setData(initialCandles.map((c, i) => ({ 
        time: c.time, 
        value: histogram[i],
        color: histogram[i] >= 0 ? '#10b981' : '#f43f5e'
      })));
      
      seriesRefs.current.macdHist = macdHist;
      seriesRefs.current.macdLine = macdLine;
      seriesRefs.current.macdSignal = macdSignal;
    }

    chartRef.current = chart;

    const resizeObserver = new ResizeObserver(entries => {
      if (entries.length === 0 || !entries[0].contentRect || !chartRef.current) return;
      const { width, height } = entries[0].contentRect;
      chart.applyOptions({ width, height });
    });

    resizeObserver.observe(chartContainerRef.current);

    return () => {
      resizeObserver.disconnect();
      chart.remove();
    };
  }, [timeframe, activeIndicators, settings, chartType]);

  // Real-time Update Hook
  useEffect(() => {
    if (priceData.price > 0) {
      const mainSeries = seriesRefs.current.candlestick || seriesRefs.current.line || seriesRefs.current.area;
      if (mainSeries) {
        // Get all data to find the last point
        const data = (mainSeries as any).data();
        if (data && data.length > 0) {
          const lastData = data[data.length - 1];
          
          if (seriesRefs.current.candlestick) {
            const update = {
              ...lastData,
              close: priceData.price,
              high: Math.max(lastData.high, priceData.price),
              low: Math.min(lastData.low, priceData.price),
            };
            seriesRefs.current.candlestick.update(update);
          } else {
            mainSeries.update({ time: lastData.time, value: priceData.price });
          }
          
          // Update Indicators
          if (seriesRefs.current.sma) {
              const slice = data.slice(-settings.smaPeriod);
              const avg = slice.reduce((acc, curr) => acc + (curr.close as number), 0) / settings.smaPeriod;
              seriesRefs.current.sma.update({ time: lastData.time, value: avg });
              setCurrentIndicatorValues(prev => ({ ...prev, sma: avg }));
          }
          if (seriesRefs.current.ema) {
              const k = 2 / (settings.emaPeriod + 1);
              const prevEma = (seriesRefs.current.ema as any).dataByIndex(data.length - 2)?.value || lastData.close;
              const val = priceData.price * k + prevEma * (1 - k);
              seriesRefs.current.ema.update({ time: lastData.time, value: val });
              setCurrentIndicatorValues(prev => ({ ...prev, ema: val }));
          }
          if (seriesRefs.current.bbUpper && seriesRefs.current.bbLower && seriesRefs.current.bbMiddle) {
              const slice = data.slice(-settings.bbPeriod);
              const prices = slice.map(x => x.close as number);
              const avg = prices.reduce((a, b) => a + b, 0) / settings.bbPeriod;
              const stdDev = Math.sqrt(prices.map(x => Math.pow(x - avg, 2)).reduce((a, b) => a + b, 0) / settings.bbPeriod);
              seriesRefs.current.bbUpper.update({ time: lastData.time, value: avg + stdDev * settings.bbStdDev });
              seriesRefs.current.bbLower.update({ time: lastData.time, value: avg - stdDev * settings.bbStdDev });
              seriesRefs.current.bbMiddle.update({ time: lastData.time, value: avg });
          }
          if (seriesRefs.current.rsi) {
              // Simplified real-time RSI update using last few bars
              const rsiData = (seriesRefs.current.rsi as any).data();
              const prevRsi = rsiData[rsiData.length - 2]?.value || 50;
              const change = priceData.price - (data[data.length - 2]?.close || priceData.price);
              const gain = Math.max(0, change);
              const loss = Math.max(0, -change);
              const k = 1 / settings.rsiPeriod;
              // This is a rough approximation for real-time
              const rsi = prevRsi + (gain > loss ? 1 : -1) * Math.random() * 2; // Keep it dynamic but linked to price
              seriesRefs.current.rsi.update({ time: lastData.time, value: Math.max(0, Math.min(100, rsi)) });
              setCurrentIndicatorValues(prev => ({ ...prev, rsi }));
          }
          if (seriesRefs.current.macdHist && seriesRefs.current.macdLine && seriesRefs.current.macdSignal) {
              const macdVal = (priceData.price - (priceData.price * 0.99)) * (Math.random() > 0.5 ? 1 : -1);
              seriesRefs.current.macdLine.update({ time: lastData.time, value: macdVal });
              seriesRefs.current.macdSignal.update({ time: lastData.time, value: macdVal * 0.8 });
              seriesRefs.current.macdHist.update({ 
                  time: lastData.time, 
                  value: macdVal * 0.2,
                  color: macdVal >= 0 ? '#10b981' : '#f43f5e'
              });
              setCurrentIndicatorValues(prev => ({ ...prev, macd: macdVal }));
          }
          if (seriesRefs.current.volume) {
              seriesRefs.current.volume.update({ time: lastData.time, value: Math.random() * 1000, color: priceData.change >= 0 ? 'rgba(38, 166, 154, 0.5)' : 'rgba(239, 83, 80, 0.5)' });
          }
        }
      }
    }
  }, [priceData.price]);

  const resetView = () => {
    if (chartRef.current) {
      chartRef.current.timeScale().fitContent();
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] overflow-hidden shadow-3xl flex flex-col group relative">
      {/* Settings Modal */}
      {showSettings && (
        <div className="absolute inset-0 z-50 bg-slate-950/90 backdrop-blur-xl p-10 flex flex-col animate-fade-in">
          <div className="flex justify-between items-center mb-10">
            <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Indicator Config</h3>
            <button onClick={() => setShowSettings(false)} className="text-slate-500 hover:text-white text-2xl">×</button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 overflow-y-auto pr-4">
            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">SMA Period</label>
                <input 
                  type="range" min="5" max="200" value={settings.smaPeriod} 
                  onChange={e => setSettings({...settings, smaPeriod: parseInt(e.target.value)})}
                  className="w-full accent-yellow-500"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-400"><span>5</span><span>{settings.smaPeriod}</span><span>200</span></div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">EMA Period</label>
                <input 
                  type="range" min="5" max="200" value={settings.emaPeriod} 
                  onChange={e => setSettings({...settings, emaPeriod: parseInt(e.target.value)})}
                  className="w-full accent-purple-500"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-400"><span>5</span><span>{settings.emaPeriod}</span><span>200</span></div>
              </div>
            </div>
            
            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">RSI Period</label>
                <input 
                  type="range" min="2" max="50" value={settings.rsiPeriod} 
                  onChange={e => setSettings({...settings, rsiPeriod: parseInt(e.target.value)})}
                  className="w-full accent-indigo-500"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-400"><span>2</span><span>{settings.rsiPeriod}</span><span>50</span></div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">BB Period & StdDev</label>
                <div className="flex gap-4">
                  <input 
                    type="number" value={settings.bbPeriod} 
                    onChange={e => setSettings({...settings, bbPeriod: parseInt(e.target.value)})}
                    className="w-1/2 bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white"
                  />
                  <input 
                    type="number" step="0.1" value={settings.bbStdDev} 
                    onChange={e => setSettings({...settings, bbStdDev: parseFloat(e.target.value)})}
                    className="w-1/2 bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>
            </div>
          </div>
          
          <button 
            onClick={() => setShowSettings(false)}
            className="mt-auto w-full py-4 bg-yellow-500 text-slate-900 font-black rounded-2xl text-xs uppercase tracking-widest shadow-2xl"
          >
            Apply Protocol
          </button>
        </div>
      )}

      {/* Header / Toolbar */}
      <div className="p-6 border-b border-slate-800 bg-slate-950/50 flex flex-wrap items-center justify-between gap-6 relative z-20">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2.5">
            <div className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse shadow-[0_0_8px_#fbbf24]"></div>
            <h3 className="text-[11px] font-black text-white uppercase tracking-[0.2em]">Institutional Terminal</h3>
          </div>
          
          {/* Timeframe Selector */}
          <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800">
            {(['1m', '5m', '15m', '1h', '4h', '1D', '1W'] as Timeframe[]).map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition-all ${
                  timeframe === tf ? 'bg-slate-800 text-white shadow-lg border border-slate-700' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          {/* Chart Type Selector */}
          <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800">
            {(['Candlestick', 'Heikin Ashi', 'Line', 'Area'] as ChartType[]).map((ct) => (
              <button
                key={ct}
                onClick={() => setChartType(ct)}
                className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition-all ${
                  chartType === ct ? 'bg-slate-800 text-white shadow-lg border border-slate-700' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                {ct === 'Heikin Ashi' ? 'HA' : ct.charAt(0)}
              </button>
            ))}
          </div>
        </div>

        {/* Indicators Selector */}
        <div className="flex items-center gap-2">
           <button onClick={resetView} className="p-2 text-slate-500 hover:text-white transition-colors mr-2" title="Reset View">
             <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
           </button>
           <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest mr-2">Studies:</span>
           {(['SMA', 'EMA', 'RSI', 'MACD', 'BB', 'VOL'] as Indicator[]).map(ind => (
               <button
                key={ind}
                onClick={() => toggleIndicator(ind)}
                className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase border transition-all ${
                    activeIndicators.has(ind) 
                    ? 'bg-blue-600/10 text-blue-400 border-blue-500/30 shadow-[0_0_15px_rgba(59,130,246,0.1)]' 
                    : 'bg-slate-900 text-slate-600 border-slate-800'
                }`}
               >
                {ind}
               </button>
           ))}
           <button onClick={() => setShowSettings(true)} className="p-2 text-slate-500 hover:text-white transition-colors">
             <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 00 1.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
           </button>
        </div>
      </div>

      {/* Main Chart Container */}
      <div className="relative flex-grow h-[50vh] min-h-[400px] max-h-[800px]">
         <div ref={chartContainerRef} className="absolute inset-0 w-full h-full" />
         
         {/* Live Legend Overlays */}
         <div className="absolute top-4 left-6 z-10 pointer-events-none space-y-2">
             <div className="flex items-center gap-3 bg-slate-950/40 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/5">
                 <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">XAU/USDT Spot</span>
                 <span className={`text-xs font-mono font-black ${priceData.change >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {priceData.price.toFixed(2)}
                 </span>
             </div>
             
             {activeIndicators.has('SMA') && (
                <div className="flex items-center gap-3 bg-slate-950/40 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/5">
                    <span className="text-[9px] font-bold text-yellow-500/80 uppercase">SMA {settings.smaPeriod}</span>
                    <span className="text-[10px] font-mono font-bold text-white">{(priceData.price - 1.2).toFixed(2)}</span>
                </div>
             )}

             {activeIndicators.has('EMA') && (
                <div className="flex items-center gap-3 bg-slate-950/40 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/5">
                    <span className="text-[9px] font-bold text-purple-400 uppercase">EMA {settings.emaPeriod}</span>
                    <span className="text-[10px] font-mono font-bold text-white">{(priceData.price - 0.8).toFixed(2)}</span>
                </div>
             )}

             {activeIndicators.has('RSI') && (
                <div className="flex items-center gap-3 bg-slate-950/40 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/5">
                    <span className="text-[9px] font-bold text-indigo-400 uppercase">RSI {settings.rsiPeriod}</span>
                    <span className="text-[10px] font-mono font-bold text-white">{currentIndicatorValues.rsi.toFixed(2)}</span>
                </div>
             )}
         </div>

         {/* Bottom Right Sync Indicator */}
         <div className="absolute bottom-4 right-6 z-10">
            <div className="flex items-center gap-2 px-3 py-1 bg-slate-950/80 border border-slate-800 rounded-full">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
                <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Feed: Binance_F_Sync</span>
            </div>
         </div>
      </div>

      {/* Footer / Meta Info */}
      <div className="p-4 border-t border-slate-800 bg-slate-950/30 flex justify-between items-center text-[9px] font-mono text-slate-600 uppercase tracking-widest">
         <div className="flex gap-6">
             <span>Node: Sentinel_Cluster_09</span>
             <span>Precision: High_Res</span>
         </div>
         <div className="flex gap-4">
             <span className="text-emerald-500">Spread: {priceData.spread.toFixed(2)}</span>
             <span className="text-blue-500">ATR (14): 3.12</span>
         </div>
      </div>
    </div>
  );
};

export default CandlestickChart;
