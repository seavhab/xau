
import React, { useState, useEffect, useMemo } from 'react';
import { UserProfile, PageContent, SystemSettings } from '../types';
import { socialService } from '../services/socialService';
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, 
  CartesianGrid, PieChart, Pie, Cell 
} from 'recharts';

interface CoinPageProps {
  currentUser: UserProfile | null;
  onReqLogin: () => void;
  cms?: PageContent;
}

type SubTab = 'about' | 'roadmap' | 'vision' | 'wallet';

const CoinPage: React.FC<CoinPageProps> = ({ currentUser, onReqLogin, cms }) => {
  const [activeSubTab, setActiveSubTab] = useState<SubTab>('about');
  const [liveXauPrice, setLiveXauPrice] = useState(0);
  const [priceHistory, setPriceHistory] = useState<{time: string, price: number}[]>([]);
  const [settings, setSettings] = useState<SystemSettings>(socialService.getSystemSettings());

  useEffect(() => {
    const fetchSettings = () => {
        const s = socialService.getSystemSettings();
        setSettings(s);
        if (liveXauPrice === 0) setLiveXauPrice(s.coinStats.price);
    };
    fetchSettings();
    const interval = setInterval(fetchSettings, 5000);
    return () => clearInterval(interval);
  }, []);

  // Simulated live token price volatility based on admin set base price
  useEffect(() => {
    const interval = setInterval(() => {
      setLiveXauPrice(prev => prev + (Math.random() - 0.5) * 0.0001);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const history = Array.from({ length: 20 }).map((_, i) => ({
      time: `${i}:00`,
      price: settings.coinStats.price - 0.002 + Math.random() * 0.005
    }));
    setPriceHistory(history);
  }, [settings.coinStats.price]);

  const tokenDist = [
    { name: 'Public Sale', value: 40, color: '#fbbf24' },
    { name: 'Ecosystem', value: 25, color: '#3b82f6' },
    { name: 'Team', value: 15, color: '#8b5cf6' },
    { name: 'Liquidity', value: 20, color: '#10b981' },
  ];

  const renderAbout = () => (
    <div className="space-y-8 animate-fade-in">
        <div className="bg-slate-800/40 border border-slate-700/50 backdrop-blur-xl rounded-[2.5rem] p-8 md:p-12 shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-8 h-24 bg-yellow-500/20 rotate-45 translate-x-4 -translate-y-10 blur-xl"></div>
            
            <div className="flex flex-col lg:flex-row gap-12 items-center relative z-10">
                <div className="relative group shrink-0">
                    <div className="absolute inset-0 bg-yellow-500 rounded-full blur-3xl opacity-20 group-hover:opacity-40 transition-opacity duration-700 animate-pulse"></div>
                    <div className="w-56 h-56 rounded-full bg-gradient-to-tr from-yellow-600 via-yellow-400 to-yellow-200 flex items-center justify-center shadow-[0_0_80px_rgba(234,179,8,0.3)] border-8 border-slate-900/50 relative z-10">
                        <span className="text-8xl font-black text-slate-900 select-none">X</span>
                    </div>
                    <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 bg-slate-900 border border-slate-700 px-4 py-1 rounded-full whitespace-nowrap">
                        <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Live Node Active</span>
                    </div>
                </div>
                
                <div className="flex-grow text-center lg:text-left">
                    <div className="flex flex-wrap justify-center lg:justify-start gap-3 mb-6">
                        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-yellow-500/10 border border-yellow-500/20 text-yellow-500 text-[10px] font-black uppercase tracking-[0.2em]">
                            <span className="w-2 h-2 rounded-full bg-yellow-500 animate-ping"></span>
                            Native Token
                        </div>
                        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-black uppercase tracking-[0.2em]">
                            Alpha v0.9.4
                        </div>
                    </div>
                    
                    <h2 className="text-4xl md:text-5xl font-black text-white mb-6 tracking-tight leading-tight uppercase">
                        XAUNEWS <span className="text-slate-500 font-light">Ecosystem</span>
                    </h2>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
                        <div className="bg-slate-900/40 p-5 rounded-[1.5rem] border border-slate-700/50">
                            <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-1">Live Price</span>
                            <span className="text-2xl font-mono font-bold text-yellow-500">${liveXauPrice.toFixed(5)}</span>
                        </div>
                        <div className="bg-slate-900/40 p-5 rounded-[1.5rem] border border-slate-700/50">
                            <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-1">Total Burned</span>
                            <span className="text-2xl font-mono font-bold text-red-500">{settings.coinStats.burned}</span>
                        </div>
                        <div className="bg-slate-900/40 p-5 rounded-[1.5rem] border border-slate-700/50">
                            <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-1">Holders</span>
                            <span className="text-2xl font-mono font-bold text-blue-400">{settings.coinStats.holders}</span>
                        </div>
                    </div>

                    <p className="text-slate-300 text-lg leading-relaxed max-w-2xl font-light">
                        Bridging high-frequency economic intelligence with automated DeFi execution. XAUNEWS is the fuel for the Sentinel AI network.
                    </p>
                </div>
            </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-slate-800/40 p-8 rounded-[2rem] border border-slate-700/50">
                <h4 className="text-sm font-black text-white uppercase tracking-widest mb-6">Price Trajectory</h4>
                <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                        <AreaChart data={priceHistory}>
                            <defs>
                                <linearGradient id="colorXau" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#fbbf24" stopOpacity={0.3}/>
                                    <stop offset="95%" stopColor="#fbbf24" stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                            <XAxis dataKey="time" hide />
                            <YAxis domain={['auto', 'auto']} hide />
                            <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155' }} />
                            <Area type="monotone" dataKey="price" stroke="#fbbf24" fillOpacity={1} fill="url(#colorXau)" strokeWidth={3} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>
            <div className="bg-slate-800/40 p-8 rounded-[2rem] border border-slate-700/50 flex flex-col justify-center">
                <h4 className="text-sm font-black text-white uppercase tracking-widest mb-6">Allocation Matrix</h4>
                <div className="flex flex-col sm:flex-row items-center gap-8">
                    <div className="w-40 h-40">
                        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                            <PieChart>
                                <Pie data={tokenDist} innerRadius={50} outerRadius={70} paddingAngle={5} dataKey="value">
                                    {tokenDist.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                                </Pie>
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="flex-grow grid grid-cols-2 gap-4 w-full">
                        {tokenDist.map((item, i) => (
                            <div key={i} className="flex flex-col">
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }}></div>
                                    <span className="text-[10px] font-black text-slate-500 uppercase">{item.name}</span>
                                </div>
                                <span className="text-lg font-bold text-white pl-4">{item.value}%</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    </div>
  );

  const renderRoadmap = () => {
    const roadmapData = [
        { 
            phase: 'Phase 1', title: 'Genesis', status: 'Completed', time: 'Q1 - Q2 2026',
            items: ['Fair Launch on Raydium', 'Sentinel Scanner v1.0', 'Community Alpha Launch'],
            icon: '⚡'
        },
        { 
            phase: 'Phase 2', title: 'Intelligence', status: 'Active', time: 'Q3 - Q4 2026',
            items: ['Institutional API Bridge', 'Burn Engine v1.0', 'Multimodal AI Integration'],
            icon: '🧠'
        },
        { 
            phase: 'Phase 3', title: 'Automation', status: 'Planning', time: 'Q1 - Q2 2027',
            items: ['Autonomous Trading Nodes', 'Staking Hub Deployment', 'Governance DAO'],
            icon: '🤖'
        },
        { 
            phase: 'Phase 4', title: 'Expansion', status: 'Vision', time: '2027+',
            items: ['Global Payment Gateway', 'Physical XAU Redemption', 'Ecosystem Maturity'],
            icon: '🌎'
        },
    ];

    return (
        <div className="relative animate-fade-in py-10">
            <div className="absolute left-4 md:left-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-yellow-500/50 via-slate-700 to-transparent md:-translate-x-1/2"></div>
            <div className="space-y-16">
                {roadmapData.map((phase, i) => (
                    <div key={i} className={`relative flex flex-col md:flex-row items-center gap-12 ${i % 2 === 0 ? 'md:flex-row-reverse' : ''}`}>
                        <div className="absolute left-4 md:left-1/2 w-10 h-10 -translate-x-[1.25rem] md:-translate-x-1/2 z-20 flex items-center justify-center">
                            <div className={`w-full h-full rounded-full border-4 border-slate-900 shadow-2xl flex items-center justify-center ${
                                phase.status === 'Completed' ? 'bg-emerald-500' : phase.status === 'Active' ? 'bg-yellow-500 animate-pulse' : 'bg-slate-700'
                            }`}>
                                <div className="w-2 h-2 rounded-full bg-white/50"></div>
                            </div>
                        </div>
                        <div className="w-full md:w-[calc(50%-3rem)] ml-12 md:ml-0">
                            <div className="bg-slate-800/40 border border-slate-700/50 p-8 rounded-[2rem] shadow-xl group hover:border-yellow-500/50 transition-all duration-500">
                                <div className="flex items-center justify-between mb-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center text-xl shadow-inner">{phase.icon}</div>
                                        <div>
                                            <span className="text-[10px] font-black text-yellow-500/70 uppercase tracking-widest block">{phase.phase}</span>
                                            <h3 className="text-xl font-black text-white">{phase.title}</h3>
                                        </div>
                                    </div>
                                    <span className="text-[9px] font-mono text-slate-500">{phase.time}</span>
                                </div>
                                <ul className="space-y-2">
                                    {phase.items.map((item, j) => (
                                        <li key={j} className="flex items-center gap-2 text-sm text-slate-400">
                                            <div className="w-1 h-1 rounded-full bg-yellow-500"></div>
                                            {item}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                        <div className="hidden md:block md:w-[calc(50%-3rem)]"></div>
                    </div>
                ))}
            </div>
        </div>
    );
  };

  const renderVision = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-fade-in">
        <div className="bg-slate-800/40 p-10 rounded-[2.5rem] border border-slate-700/50 shadow-2xl relative overflow-hidden group">
            <h3 className="text-2xl font-black text-white mb-6 uppercase tracking-tighter">Hyper-Deflationary Logic</h3>
            <p className="text-slate-400 leading-relaxed mb-8 font-light">
                The XAUNEWS core protocol integrates a 20% burn mechanism on all platform revenue. As the Sentinel network scales, the circulating supply of XAU undergoes a perpetual contraction, rewarding holders.
            </p>
            <div className="bg-slate-900/50 p-6 rounded-2xl border border-slate-700">
                <div className="flex justify-between items-center mb-2">
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Protocol Burn Rate</span>
                    <span className="text-emerald-400 font-mono font-bold">{settings.coinStats.burnRateText}</span>
                </div>
                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 shadow-[0_0_10px_#10b981]" style={{ width: `${settings.coinStats.burnRate}%` }}></div>
                </div>
            </div>
        </div>
        <div className="bg-slate-800/40 p-10 rounded-[2.5rem] border border-slate-700/50 shadow-2xl relative overflow-hidden group">
            <h3 className="text-2xl font-black text-white mb-6 uppercase tracking-tighter">Unified Liquidity</h3>
            <p className="text-slate-400 leading-relaxed mb-8 font-light">
                5% of all automated trade gas fees are redirected to the XAU/SOL and XAU/USDC liquidity pools. This ensures deep trading liquidity and protection against market volatility during high-impact news events.
            </p>
            <div className="bg-slate-900/50 p-6 rounded-2xl border border-slate-700">
                <div className="flex justify-between items-center mb-2">
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Ecosystem Depth</span>
                    <span className="text-blue-400 font-mono font-bold">{settings.coinStats.liquidityText}</span>
                </div>
                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500 shadow-[0_0_10px_#3b82f6]" style={{ width: `${settings.coinStats.liquidity}%` }}></div>
                </div>
            </div>
        </div>
    </div>
  );

  const renderWallet = () => {
    if (settings.isWalletOffline) {
        return (
            <div className="flex flex-col items-center justify-center py-24 text-center animate-fade-in bg-slate-800/40 rounded-[3rem] border border-red-500/20 border-dashed">
                <div className="w-20 h-20 bg-slate-900 rounded-2xl flex items-center justify-center text-4xl mb-8 shadow-2xl border border-red-500/50">
                    <svg className="w-10 h-10 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                </div>
                <h3 className="text-2xl font-black text-white mb-4 uppercase tracking-tight">Financial Hub Offline</h3>
                <p className="text-slate-400 max-w-sm mb-10 font-light italic">"The XAU.NEWS secure ledger node is currently undergoing neural maintenance. Transaction capabilities suspended."</p>
                <div className="inline-flex items-center gap-3 px-6 py-2 bg-slate-900 border border-slate-800 rounded-full">
                    <span className="w-2 h-2 rounded-full bg-red-600 animate-ping"></span>
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Protocol Override: Maintenance Active</span>
                </div>
            </div>
        );
    }

    if (!currentUser) {
        return (
            <div className="flex flex-col items-center justify-center py-24 text-center animate-fade-in bg-slate-800/40 rounded-[3rem] border border-slate-700/50 border-dashed">
                <div className="w-20 h-20 bg-slate-900 rounded-2xl flex items-center justify-center text-4xl mb-8 shadow-2xl border border-slate-700">🔒</div>
                <h3 className="text-2xl font-black text-white mb-4 tracking-tight uppercase">Identity Hub Restricted</h3>
                <p className="text-slate-400 max-w-sm mb-10 font-light">Authenticate your secure XAU.NEWS node to reveal balances, staking rewards, and distribution analytics.</p>
                <button onClick={onReqLogin} className="bg-yellow-500 hover:bg-yellow-400 text-slate-900 font-black px-10 py-4 rounded-2xl transition-all shadow-xl shadow-yellow-500/20 active:scale-95 uppercase tracking-widest text-xs">
                    Link Node Interface
                </button>
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fade-in">
            {/* Main Balance Card */}
            <div className="lg:col-span-8 space-y-8">
                <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 rounded-[2.5rem] p-10 shadow-3xl relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-80 h-80 bg-yellow-500/5 rounded-full blur-[100px] pointer-events-none translate-x-1/4 -translate-y-1/4"></div>
                    <div className="flex flex-col sm:flex-row justify-between items-start gap-8 relative z-10">
                        <div>
                            <div className="flex items-center gap-2 mb-4">
                                <div className="w-8 h-8 rounded-lg bg-yellow-500 flex items-center justify-center font-black text-slate-900 text-sm">X</div>
                                <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">Institutional XAU Wallet</span>
                            </div>
                            <div className="flex items-baseline gap-4 mb-2">
                                <h3 className="text-6xl font-black text-white tracking-tighter">12,450.00</h3>
                                <span className="text-2xl font-bold text-yellow-500 font-mono">XAU</span>
                            </div>
                            <p className="text-slate-500 font-mono text-xs flex items-center gap-2">
                                <span className="text-emerald-500">+$124.50 (24h)</span> • Valued at ~${(12450 * settings.coinStats.price).toLocaleString()} USD
                            </p>
                        </div>
                        <div className="text-right">
                             <div className="bg-slate-900/80 p-4 rounded-2xl border border-slate-700 mb-4 inline-block">
                                <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest block mb-1">Status</span>
                                <span className="text-xs font-black text-emerald-500 uppercase tracking-widest flex items-center gap-2 justify-end">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> Synchronized
                                </span>
                             </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-12 relative z-10">
                        <button className="bg-yellow-500 hover:bg-yellow-400 text-slate-900 font-black py-4 rounded-2xl transition-all shadow-xl shadow-yellow-500/10 flex flex-col items-center justify-center gap-1 group/btn active:scale-95">
                            <svg className="w-5 h-5 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
                            <span className="text-[10px] uppercase tracking-widest">Transfer</span>
                        </button>
                        <button className="bg-slate-700/50 hover:bg-slate-700 text-white font-black py-4 rounded-2xl transition-all border border-slate-600 flex flex-col items-center justify-center gap-1 active:scale-95">
                            <svg className="w-5 h-5 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 14l-7 7m0 0l-7-7m7 7V3" /></svg>
                            <span className="text-[10px] uppercase tracking-widest">Deposit</span>
                        </button>
                        <button className="bg-slate-700/50 hover:bg-slate-700 text-white font-black py-4 rounded-2xl transition-all border border-slate-600 flex flex-col items-center justify-center gap-1 active:scale-95">
                            <svg className="w-5 h-5 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" /></svg>
                            <span className="text-[10px] uppercase tracking-widest">Buy XAU</span>
                        </button>
                        <button className="bg-indigo-600/20 hover:bg-indigo-600 text-white font-black py-4 rounded-2xl transition-all border border-indigo-500/30 flex flex-col items-center justify-center gap-1 active:scale-95 group">
                            <svg className="w-5 h-5 mb-1 text-indigo-400 group-hover:text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
                            <span className="text-[10px] uppercase tracking-widest">Swap</span>
                        </button>
                    </div>
                </div>

                <div className="bg-slate-800/40 border border-slate-700 rounded-[2.5rem] p-8 shadow-2xl">
                    <div className="flex justify-between items-center mb-8">
                        <h4 className="text-xs font-black text-slate-500 uppercase tracking-[0.2em] border-l-2 border-yellow-500 pl-4">Transaction Intelligence</h4>
                        <button className="text-[9px] font-black text-blue-500 uppercase tracking-widest hover:text-white transition-colors">Export Ledger</button>
                    </div>
                    <div className="space-y-3">
                        {[
                            { label: 'Staking Inflow', amount: '+45.20 XAU', date: '54m ago', node: 'ALPHA-7', color: 'text-emerald-400' },
                            { label: 'Platform Reward', amount: '+12.00 XAU', date: '2h ago', node: 'HUB-1', color: 'text-emerald-400' },
                            { label: 'Fee Reallocation', amount: '+2.41 XAU', date: '6h ago', node: 'DEX-B', color: 'text-emerald-400' },
                            { label: 'XAU Purchase', amount: '+5,000 XAU', date: '1d ago', node: 'MOON-GATE', color: 'text-emerald-400' },
                        ].map((tx, i) => (
                            <div key={i} className="flex justify-between items-center p-4 rounded-2xl hover:bg-slate-700/30 transition-all border border-transparent hover:border-slate-700/50 group">
                                <div className="flex items-center gap-4">
                                    <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center text-slate-500 group-hover:text-yellow-500 group-hover:border-yellow-500/50 transition-all">
                                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                                    </div>
                                    <div>
                                        <p className="text-sm font-black text-white">{tx.label}</p>
                                        <div className="flex items-center gap-2">
                                            <span className="text-[9px] text-slate-600 font-mono uppercase">Node: {tx.node}</span>
                                            <span className="text-slate-800">•</span>
                                            <span className="text-[9px] text-slate-600 font-mono uppercase">{tx.date}</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className={`text-sm font-mono font-black ${tx.color}`}>{tx.amount}</p>
                                    <p className="text-[8px] text-emerald-500/50 uppercase font-black tracking-widest">Confirmed</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Sidebar Staking & Info */}
            <div className="lg:col-span-4 space-y-8">
                <div className="bg-gradient-to-br from-indigo-700 to-indigo-900 rounded-[2.5rem] p-8 text-white shadow-3xl relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-1000"></div>
                    <div className="relative z-10">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[9px] font-black uppercase tracking-[0.2em] mb-6">
                            Secure Yield Node
                        </div>
                        <h4 className="text-3xl font-black mb-2 tracking-tight">STAKE V2</h4>
                        <p className="text-indigo-100 text-sm mb-10 opacity-80 leading-relaxed font-light">Contribute to the XAU.NEWS intelligence validation consensus.</p>
                        
                        <div className="space-y-6 mb-10">
                            <div className="bg-white/10 p-5 rounded-2xl backdrop-blur-md border border-white/10">
                                <span className="text-[9px] uppercase font-black text-indigo-200 tracking-widest mb-1 block">Projected Yield</span>
                                <div className="flex items-baseline gap-2">
                                    <p className="text-4xl font-black">14.8%</p>
                                    <span className="text-xs font-bold text-indigo-300">APR</span>
                                </div>
                            </div>
                            <div className="bg-white/10 p-5 rounded-2xl backdrop-blur-md border border-white/10">
                                <span className="text-[9px] uppercase font-black text-indigo-200 tracking-widest mb-1 block">Active Principal</span>
                                <p className="text-2xl font-black font-mono">0.00 <span className="text-sm font-medium">XAU</span></p>
                            </div>
                        </div>

                        <button className="w-full bg-white text-indigo-900 font-black py-5 rounded-2xl hover:bg-slate-100 transition-all shadow-xl active:scale-95 uppercase text-xs tracking-[0.2em]">Deploy Staking Node</button>
                    </div>
                </div>

                <div className="bg-slate-800/40 border border-slate-700 rounded-[2.5rem] p-8 text-center relative overflow-hidden group">
                    <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,rgba(251,191,36,0.05)_50%,transparent_75%)] bg-[length:250%_250%] animate-[marquee_5s_linear_infinite] pointer-events-none"></div>
                    <div className="w-20 h-20 bg-slate-900 rounded-3xl mx-auto mb-6 flex items-center justify-center text-slate-500 border border-slate-700 shadow-inner group-hover:border-yellow-500/50 transition-all group-hover:text-yellow-500">
                        <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 4h.01M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                    </div>
                    <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest mb-3">Public Node Key</p>
                    <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 cursor-pointer hover:border-yellow-500/50 transition-all active:scale-95 group/key">
                         <p className="text-[10px] text-slate-400 font-mono break-all leading-relaxed group-hover/key:text-yellow-500 transition-colors">XAUNEWS_HUB_NODE_7F2B4A9D8E9a</p>
                    </div>
                    <p className="text-[9px] text-slate-600 mt-4 italic font-bold">Encrypted via RSA-4096 Sentinel Logic</p>
                </div>
            </div>
        </div>
    );
  };

  const currentCapPercent = (settings.presaleConfig.totalSold / settings.presaleConfig.totalCap) * 100;

  return (
    <div className="max-w-7xl mx-auto space-y-12 animate-fade-in pb-20">
        <div className="flex flex-col md:flex-row items-center justify-between gap-8 border-b border-slate-800/50 pb-12">
            <div className="text-center md:text-left">
                <h2 className="text-4xl font-black text-white flex items-center justify-center md:justify-start gap-4 tracking-tighter uppercase">
                    <div className="w-14 h-14 bg-gradient-to-tr from-yellow-600 to-yellow-400 text-slate-900 rounded-[1.5rem] flex items-center justify-center shadow-2xl shadow-yellow-500/20 transform rotate-3">X</div>
                    {cms?.title || 'XAUNEWS COIN'}
                </h2>
                <p className="text-yellow-500 font-bold uppercase tracking-[0.4em] text-[10px] mt-2">{cms?.subtitle || 'ABSOLUTE INTELLIGENCE ECONOMY'}</p>
                {cms?.description && <p className="text-slate-500 text-sm mt-3 max-w-lg font-light">{cms.description}</p>}
            </div>

            <div className="flex bg-slate-800/60 p-1.5 rounded-[1.75rem] border border-slate-700/50 w-full md:w-auto overflow-x-auto no-scrollbar shadow-xl backdrop-blur-md">
                {[
                    { id: 'about', label: 'Ecosystem' },
                    { id: 'roadmap', label: 'Round Map' },
                    { id: 'vision', label: 'Whitepaper' },
                    { id: 'wallet', label: 'XAU Wallet' }
                ].map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveSubTab(tab.id as any)}
                        className={`px-8 py-3 rounded-2xl text-[10px] font-black uppercase transition-all whitespace-nowrap tracking-widest ${
                            activeSubTab === tab.id 
                            ? 'bg-slate-700 text-white shadow-lg border border-slate-600' 
                            : 'text-slate-500 hover:text-slate-300'
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>
        </div>

        <div className="min-h-[600px]">
            {activeSubTab === 'about' && renderAbout()}
            {activeSubTab === 'roadmap' && renderRoadmap()}
            {activeSubTab === 'vision' && renderVision()}
            {activeSubTab === 'wallet' && renderWallet()}
        </div>

        {settings.presaleConfig.isActive ? (
             <div className="bg-slate-800 border border-slate-700 rounded-[3rem] p-10 md:p-16 flex flex-col md:flex-row items-center justify-between gap-12 relative overflow-hidden shadow-3xl">
                <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-emerald-500/5 to-transparent pointer-events-none"></div>
                <div className="flex-grow space-y-6 relative z-10">
                    <div className="flex items-center gap-3">
                        <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse"></span>
                        <h3 className="text-3xl font-black text-white uppercase tracking-tight">Manager Pre-sale: <span className="text-emerald-400">{settings.presaleConfig.phaseName}</span></h3>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
                         <div className="bg-slate-900/50 p-4 rounded-2xl border border-slate-700">
                             <span className="text-[9px] font-black text-slate-500 uppercase mb-1 block">XAU Price</span>
                             <span className="text-xl font-black text-white">${settings.presaleConfig.tokenPrice}</span>
                         </div>
                         <div className="bg-slate-900/50 p-4 rounded-2xl border border-slate-700">
                             <span className="text-[9px] font-black text-slate-500 uppercase mb-1 block">Tokens Sold</span>
                             <span className="text-xl font-black text-white">{settings.presaleConfig.totalSold.toLocaleString()}</span>
                         </div>
                         <div className="bg-slate-900/50 p-4 rounded-2xl border border-slate-700">
                             <span className="text-[9px] font-black text-slate-500 uppercase mb-1 block">Hard Cap</span>
                             <span className="text-xl font-black text-white">{settings.presaleConfig.totalCap.toLocaleString()}</span>
                         </div>
                    </div>
                    <div className="space-y-2">
                        <div className="flex justify-between text-[10px] font-black text-slate-500 uppercase">
                            <span>Pre-sale Progress</span>
                            <span>{currentCapPercent.toFixed(1)}% Sold</span>
                        </div>
                        <div className="w-full h-3 bg-slate-950 rounded-full border border-slate-800 overflow-hidden shadow-inner">
                            <div className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 transition-all duration-1000 shadow-[0_0_20px_rgba(52,211,153,0.3)]" style={{ width: `${currentCapPercent}%` }}></div>
                        </div>
                    </div>
                </div>
                <button className="px-16 py-6 bg-emerald-500 hover:bg-emerald-400 text-slate-900 font-black rounded-3xl transition-all shadow-2xl shadow-emerald-500/20 transform hover:-translate-y-2 active:scale-95 uppercase tracking-[0.2em] text-sm relative z-10 shrink-0">
                    Join Pre-sale Node
                </button>
             </div>
        ) : (
            <div className="bg-slate-800/40 border border-slate-700/50 rounded-[3rem] p-10 md:p-16 flex flex-col md:flex-row items-center justify-between gap-12 relative overflow-hidden shadow-3xl">
                <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-yellow-500/5 to-transparent pointer-events-none"></div>
                <div className="flex gap-8 items-center relative z-10 text-center md:text-left flex-col md:flex-row">
                    <div className="p-6 bg-yellow-500/10 rounded-[2.5rem] border border-yellow-500/20 shadow-inner">
                        <svg className="w-12 h-12 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    </div>
                    <div>
                        <h3 className="text-3xl font-black text-white mb-2 tracking-tight uppercase">Strategic Entry</h3>
                        <p className="text-slate-400 text-lg font-light max-w-sm">Secure your stake in the premier AI Gold economy. Deployment in progress.</p>
                    </div>
                </div>
                <button className="px-16 py-6 bg-yellow-500 hover:bg-yellow-400 text-slate-900 font-black rounded-3xl transition-all shadow-[0_20px_40px_rgba(234,179,8,0.2)] transform hover:-translate-y-2 active:scale-95 uppercase tracking-[0.2em] text-sm relative z-10">
                    Purchase XAUNEWS
                </button>
            </div>
        )}
    </div>
  );
};

export default CoinPage;
