
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Toaster, toast } from 'sonner';
import { scanMarket, generateArticleFromSources, getSharedIntelligence, getServiceHealth, fetchLastScanFromRelay } from './services/geminiService';
import { Routes, Route, Link, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { AnalysisData, UserProfile, NewsItem, SystemSettings, SocialPost, PriceData, EconomicEvent, LayoutConfig } from './types';
import { socialService, DEFAULT_SETTINGS, GUEST_USER } from './services/socialService';
import { API_BASE_URL, FTP_CONFIG } from './services/backendConfig';
import SignalGauge from './components/SignalGauge';
import AnalysisReportSafe from './components/AnalysisReport';
import GlobalNewsFeed from './components/GlobalNewsFeed';
import NewsSources from './components/NewsSources';
import NewsTicker from './components/NewsTicker';
import CandlestickChart from './components/CandlestickChart';
import LivePriceBanner from './components/LivePriceBanner';
import PriceDisplay from './components/PriceDisplay';
import LivePriceWidget from './components/LivePriceWidget';
import MarketTickerCard from './components/MarketTickerCard';
import EANewsTerminal from './components/EANewsTerminal';
import { AiNewsDesk } from './components/AiNewsDesk';
import { announceNews, unlockAudio, getAudioContext } from './services/audioService';
import Toast from './components/Toast';
import AuthModal from './components/AuthModal';
import AdminPanel from './components/AdminPanel';
import UserProfileView from './components/UserProfile';
import NewsPage from './components/NewsPage';
import IntelligencePage from './components/IntelligencePage';
import SettingsModal from './components/SettingsModal';
import SuperAiPage from './components/SuperAiPage';
import EconomicCalendarPage from './components/EconomicCalendarPage';
import RssPage from './components/RssPage';
import StorePage from './components/StorePage';
import LiveMapPage from './components/LiveMapPage';
import SEO from './components/SEO';
import SpeechOverlay from './components/SpeechOverlay';
import Footer from './components/Footer';
import AiChatBot from './components/AiChatBot';

type WidgetListId = keyof LayoutConfig;

const SCAN_PHASES = [
    "Hydrating Sentinel Data...",
    "Decoding News Triggers...",
    "Cross-Checking Institutional Wires...",
    "Syncing Verified Indicators..."
];

const ERROR_MAP: Record<string, { title: string, desc: string }> = {
    "NODE_SYNC_REQUIRED": {
        title: "Neural Sync Required",
        desc: "The Sentinel Node requires a valid API key to establish a secure connection. Please select a valid key."
    },
    "NODE_QUOTA_EXCEEDED": {
        title: "Neural Grid Saturated",
        desc: "The AI model has reached its rate limit. Entering 5-minute cooldown to allow the neural pathways to reset."
    },
    "NODE_SAFETY_BLOCK": {
        title: "Safety Filter Triggered",
        desc: "The requested analysis contains content that was flagged by the safety filters. Adjusting parameters for a cleaner intercept."
    },
    "NODE_OVERLOADED": {
        title: "Sentinel Node Overloaded",
        desc: "The AI service is currently experiencing high traffic. Retrying connection to a secondary node."
    },
    "NODE_TIMEOUT": {
        title: "Connection Timeout",
        desc: "The neural intercept took too long to respond. This may be due to complex technical divergence analysis."
    },
    "SENTINEL_RELAY_ERROR": {
        title: "Relay Communication Failure",
        desc: "An unknown error occurred during the intelligence intercept. Check the system console for raw logs."
    }
};

const App: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [allScans, setAllScans] = useState<AnalysisData[]>(() => {
      const stored = localStorage.getItem('xau_saved_analyses');
      return stored ? JSON.parse(stored) : [];
  });

  const [data, setData] = useState<AnalysisData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [scanPhase, setScanPhase] = useState<string>("");
  const [pulseTime, setPulseTime] = useState<number>(Date.now());
  const [activeFeed, setActiveFeed] = useState<'SENTINEL' | 'PROXY' | 'OFFLINE'>('SENTINEL');
  const [serviceHealth, setServiceHealth] = useState<'HEALTHY' | 'INTERMITTENT' | 'OUTAGE'>('HEALTHY');
  
  const [priceData, setPriceData] = useState<PriceData>(() => {
      const saved = localStorage.getItem('xau_last_price');
      return saved ? JSON.parse(saved) : {
          symbol: 'XAU/USDT', 
          exchange: 'Institutional Relay',
          bid: 0, ask: 0, price: 0, change: 0, changePercent: 0, high: 0, low: 0, spread: 0, timestamp: Date.now()
      };
  });

  const [autoScan, setAutoScan] = useState<boolean>(true); 
  const [scanInterval, setScanInterval] = useState<number>(180000); 
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => socialService.getCurrentUser());
  const [showAuthModal, setShowAuthModal] = useState<boolean>(false);
  const view = useMemo(() => {
    const path = location.pathname;
    if (path.startsWith('/rss')) return 'rss';
    if (path.startsWith('/admin')) return 'admin';
    if (path.startsWith('/news')) return 'news';
    if (path.startsWith('/intelligence')) return 'intelligence';
    if (path.startsWith('/super_ai')) return 'super_ai';
    if (path.startsWith('/economic_calendar')) return 'economic_calendar';
    if (path.startsWith('/premium')) return 'premium';
    if (path.startsWith('/live_map')) return 'live_map';
    if (path.startsWith('/profile')) return 'profile';
    return 'scanner';
  }, [location.pathname]);

  const setView = (v: string) => {
    navigate(`/${v === 'scanner' ? '' : v}`);
  };
  const [selectedArticle, setSelectedArticle] = useState<SocialPost | null>(null);
  const [broadcastNews, setBroadcastNews] = useState<NewsItem[]>([]);
  const [systemSettings, setSystemSettings] = useState<SystemSettings>(socialService.getSystemSettings());
  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);
  const [sharedDraft, setSharedDraft] = useState<string>("");
  const [activeSpeech, setActiveSpeech] = useState<string | null>(null);
  const [audioState, setAudioState] = useState<'suspended' | 'running' | 'closed'>('suspended');

  const loadingRef = useRef(loading);
  useEffect(() => { loadingRef.current = loading; }, [loading]);

  const processedArticlesRef = useRef<Set<string>>(new Set());
  const consecutiveFailuresRef = useRef<number>(0);
  const isQuotaCooldownRef = useRef<boolean>(false);

  const [isLayoutEditing, setIsLayoutEditing] = useState(false);
  const [draggedWidget, setDraggedWidget] = useState<{ id: string, sourceList: WidgetListId } | null>(null);
  const [hoveredList, setHoveredList] = useState<WidgetListId | null>(null);

  /**
   * Dispatches OS-level notification for breaking news
   */
  const dispatchNativeNotification = useCallback((item: NewsItem) => {
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted' && systemSettings.enablePushNotifications) {
          try {
              new Notification("XAU.NEWS | BREAKING", {
                  body: item.headline,
                  icon: "https://xau.news/assets/img/xau%20news.png",
                  badge: "https://xau.news/assets/img/xau%20news.png",
                  tag: "breaking_news"
              });
          } catch (e) {
              console.warn("Notification dispatch failed.");
          }
      }
  }, [systemSettings.enablePushNotifications]);

  /**
   * Syncs the latest scan intelligence to the Institutional FTP/API Relay.
   */
  const syncToInstitutionalRelay = useCallback(async (intelligence: AnalysisData) => {
      console.log(`[Relay] Syncing intelligence package to ${FTP_CONFIG.host}...`);
      try {
          await fetch(`${API_BASE_URL}sync`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                  auth: { user: FTP_CONFIG.user, pass: FTP_CONFIG.pass },
                  data: intelligence
              })
          });
      } catch (e) {
          console.warn("[Relay] Background sync failed.");
      }
  }, []);

  /**
   * Neural Recovery Sequence: Restores state from Remote Relay or Local Archive.
   */
  const performNeuralRecovery = useCallback(async () => {
      setLoading(true);
      setScanPhase("Intercepting Remote Intelligence...");
      
      const relayData = await fetchLastScanFromRelay();
      if (relayData) {
          setData(relayData);
          setLoading(false);
          toast.success("Remote Recovery: Synchronized with API Hub");
          return;
      }

      const cached = getSharedIntelligence();
      if (cached) {
          setData(cached);
      }

      setLoading(false);
  }, []);

  useEffect(() => { performNeuralRecovery(); }, [performNeuralRecovery]);

  useEffect(() => {
    const monitor = () => {
        setServiceHealth(getServiceHealth());
        setAudioState(getAudioContext().state);
    };
    const interval = setInterval(monitor, 3000);
    return () => clearInterval(interval);
  }, []);

  // Removed hash-based routing in favor of react-router-dom

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--theme-accent', systemSettings.themeColor || '#fbbf24');
  }, [systemSettings.themeColor]);

  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}`;
    let socket: WebSocket | null = null;
    let reconnectTimeout: any = null;
    let reconnectAttempts = 0;
    const baseDelay = 1000;
    const maxDelay = 30000;

    const connect = () => {
      socket = new WebSocket(wsUrl);

      socket.onopen = () => {
        console.log("Connected to Sentinel Price WebSocket");
        setError(null);
        reconnectAttempts = 0; // Reset attempts on successful connection
      };

      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          if (message.type === "PRICE_UPDATE") {
            const apiData = message.data;
            const lastPrice = Number(apiData.price || apiData.bid || 0);
            const newPriceData: PriceData = {
                symbol: 'XAU/USDT', exchange: apiData.exchange || 'Institutional Terminal',
                bid: Number(apiData.bid || lastPrice - 0.05), ask: Number(apiData.ask || lastPrice + 0.05),
                price: lastPrice, change: Number(apiData.ch || 0), changePercent: Number(apiData.chp || 0),
                high: Number(apiData.high || 0), low: Number(apiData.low || 0),
                spread: Math.max(0.01, Number(apiData.ask || 0) - Number(apiData.bid || 0)),
                timestamp: apiData.timestamp ? apiData.timestamp * 1000 : Date.now(),
                grams: { k24: Number(apiData.price_gram_24k || 0), k22: Number(apiData.price_gram_22k || 0), k21: Number(apiData.price_gram_21k || 0), k18: Number(apiData.price_gram_18k || 0) }
            };
            setPriceData(newPriceData);
            localStorage.setItem('xau_last_price', JSON.stringify(newPriceData));
            setActiveFeed('SENTINEL');
            setPulseTime(Date.now());
          } else if (message.type === "TRADINGVIEW_SIGNAL") {
            const { signal, price, symbol } = message;
            toast.info(`${symbol || 'XAUUSD'} Signal: ${signal} @ $${price}`, {
                description: `Intercepted from Sentinel AI Webhook Node`,
                icon: signal === 'BUY' ? '📈' : '📉',
                duration: 10000
            });
            if (systemSettings.speechPreferences.announceEASignal) {
                announceNews(`TradingView alert: Sentinel ${signal} signal detected at ${price} dollars.`);
            }
          }
        } catch (e) {
          console.error("Failed to parse WebSocket message:", e);
        }
      };

      socket.onclose = (event) => {
        if (event.wasClean) {
          console.log("WebSocket connection closed cleanly");
        } else {
          const delay = Math.min(maxDelay, baseDelay * Math.pow(2, reconnectAttempts));
          console.log(`Disconnected from Sentinel Price WebSocket. Reconnecting in ${delay}ms (Attempt ${reconnectAttempts + 1})...`);
          
          reconnectTimeout = setTimeout(() => {
            reconnectAttempts++;
            connect();
          }, delay);
        }
      };

      socket.onerror = (err) => {
        console.error("WebSocket error:", err);
        socket?.close();
      };
    };

    connect();

    return () => {
      if (socket) socket.close();
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
    };
  }, []);

  const handleAutoPost = useCallback(async (item: NewsItem, sources: any[]) => {
      if (processedArticlesRef.current.has(item.headline)) return;
      processedArticlesRef.current.add(item.headline);
      
      // Push Notification Trigger
      if (item.impact === 'High') {
          dispatchNativeNotification(item);
      }

      try {
          const { content } = await generateArticleFromSources(item.headline, sources);
          socialService.createPost(currentUser || GUEST_USER, content, ['#AUTO_SCAN', '#SENTINEL'], undefined, true);
          
          // YouTube/Telegram/Discord Broadcast
          socialService.broadcastDispatch(`🚨 *BREAKING NEWS INTERCEPT*\n\n${item.headline}\n\n#XAU #GOLD #SENTINEL`);

          if (systemSettings.enableIntelSpeech && item.impact === 'High') {
              setActiveSpeech(item.headline);
              announceNews(item.headline, systemSettings.soundType, systemSettings.speechMode, () => setActiveSpeech(null), 3);
          }
      } catch (err) { console.error(err); }
  }, [systemSettings.enableIntelSpeech, systemSettings.soundType, systemSettings.speechMode, currentUser, dispatchNativeNotification]);

  const handleScan = useCallback(async (force: boolean = false) => {
    if (loadingRef.current || (force && isQuotaCooldownRef.current)) return;
    setLoading(true); setError(null); setScanPhase(SCAN_PHASES[0]);
    try { 
        const result = await scanMarket(force); 
        setData(result); 
        if (!result.cached) {
            setAllScans(prev => {
                const updated = [...prev, result].slice(-500);
                localStorage.setItem('xau_saved_analyses', JSON.stringify(updated));
                return updated;
            });
            syncToInstitutionalRelay(result);

            // Broadcast Wire Intercept
            socialService.broadcastDispatch(`📡 *WIRE INTERCEPT: MARKET SCAN COMPLETE*\n\nSignal: ${result.signal}\nTrend: ${result.trend}\nSentiment: ${result.sentimentScore}%\n\n#XAU #GOLD #TRADING`);

            result.globalNews.filter(n => n.impact === 'High').forEach(item => handleAutoPost(item, result.sources));
            window.dispatchEvent(new Event('storage'));
        }
    } catch (err: any) { 
        const errorCode = err.message || "SENTINEL_RELAY_ERROR";
        const errorInfo = ERROR_MAP[errorCode] || { title: "System Error", desc: errorCode };
        
        if (errorCode === "NODE_QUOTA_EXCEEDED") {
            isQuotaCooldownRef.current = true;
            toast.error(`${errorInfo.title}: ${errorInfo.desc}`);
            setTimeout(() => {
                isQuotaCooldownRef.current = false;
            }, 300000); // 5 minute cooldown

            // Fallback to relay or cache on quota error
            const fallback = await fetchLastScanFromRelay() || getSharedIntelligence();
            if (fallback) {
                setData(fallback);
                toast.info("Quota Fallback: Intelligence Restored from Relay");
            }
        } else {
            setError(errorCode);
            toast.error(errorInfo.title);
        }
    }
    finally { setLoading(false); setScanPhase(""); }
  }, [handleAutoPost, syncToInstitutionalRelay]);

  useEffect(() => {
    if (autoScan) {
      handleScan(false);
      const sInterval = setInterval(() => handleScan(true), scanInterval);
      return () => clearInterval(sInterval);
    }
  }, [autoScan, scanInterval, handleScan]);

  // Hourly Report Trigger
  useEffect(() => {
      const checkHourly = () => {
          const now = new Date();
          if (now.getMinutes() === 0 && now.getSeconds() < 30) {
              if (data) {
                  socialService.broadcastDispatch(`📊 *HOURLY MARKET INTELLIGENCE REPORT*\n\nGold Spot: $${priceData.price.toFixed(2)}\nSentiment: ${data.sentimentScore}%\nSignal: ${data.signal}\n\n#XAU #GOLD #REPORT`);
              }
          }
      };
      const hInterval = setInterval(checkHourly, 60000); // Check every minute
      return () => clearInterval(hInterval);
  }, [data, priceData.price]);

  useEffect(() => {
      const syncStorage = () => {
          const newUser = socialService.getCurrentUser();
          const newSettings = socialService.getSystemSettings();
          
          if (newUser) {
              setCurrentUser(prev => JSON.stringify(prev) !== JSON.stringify(newUser) ? newUser : prev);
          }
          setSystemSettings(prev => JSON.stringify(prev) !== JSON.stringify(newSettings) ? newSettings : prev);
      };
      window.addEventListener('storage', syncStorage);
      return () => window.removeEventListener('storage', syncStorage);
  }, []);

  const handleLogout = () => {
      socialService.logout();
      setCurrentUser(null);
      window.location.hash = '#/scanner';
  };

  const renderWidget = (id: string, listId: WidgetListId, index: number) => {
    const isDraggable = isLayoutEditing;
    const widgetContent = (() => {
        if (loading && !data && ['report', 'chart', 'signal', 'ea', 'ea_terminal'].includes(id)) {
            return (
                <div className="bg-slate-800 border border-slate-700 rounded-3xl p-8 flex flex-col items-center justify-center min-h-[300px] text-center animate-pulse">
                    <div className="w-20 h-20 bg-yellow-500 rounded-3xl flex items-center justify-center shadow-2xl animate-pumping mb-6 overflow-hidden">
                        <img 
                          src="https://xau.news/assets/img/xau%20news.png" 
                          alt="XAU.NEWS" 
                          className="w-full h-full object-contain p-0" 
                        />
                    </div>
                    <div className="flex flex-col items-center gap-1">
                        <p className="text-[9px] text-[var(--theme-accent)] font-black uppercase tracking-[0.3em]">{scanPhase}</p>
                        <span className="text-[7px] text-slate-500 font-mono uppercase">Interfacing Neural Grid...</span>
                    </div>
                </div>
            );
        }
        switch(id) {
            case 'live_widget': return <LivePriceWidget data={priceData} />;
            case 'ticker': return <MarketTickerCard data={priceData} />;
            case 'core': return (
                <div className="bg-slate-800 border border-slate-700 rounded-3xl p-5 shadow-2xl space-y-4">
                    <div className="flex justify-between items-center border-b border-slate-700 pb-4">
                        <h3 className="text-white font-black text-xs uppercase tracking-widest">Sentinel Core</h3>
                    </div>
                    <button onClick={() => { unlockAudio(); handleScan(true); }} disabled={loading} className={`w-full py-3 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase border border-slate-700 hover:border-[var(--theme-accent)] transition-all ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}>
                        {loading ? 'Interfacing...' : 'Manual Intercept'}
                    </button>
                </div>
            );
            case 'price': return <PriceDisplay data={priceData} />;
            case 'signal': return <SignalGauge score={data?.sentimentScore ?? 50} signal={data?.signal ?? 'NEUTRAL'} />;
            case 'chart': return <CandlestickChart priceData={priceData} />;
            case 'report': return <AnalysisReportSafe report={data?.rawText || "# SYSTEM READY\nAwaiting scan."} />;
            case 'feed': return <GlobalNewsFeed news={[...broadcastNews, ...(data?.globalNews || [])]} loading={loading && !data} onDraft={(h) => setSharedDraft(`# ${h}\n\nAnalyzing...`)} />;
            case 'sources': return <NewsSources sources={data?.sources || []} />;
            case 'desk': return <AiNewsDesk data={data} autoDraft={false} draft={sharedDraft} setDraft={setSharedDraft} currentUser={currentUser} onReqLogin={() => setShowAuthModal(true)} />;
            default: return null;
        }
    })();

    return (
      <div key={id} draggable={isDraggable} onDragStart={() => isLayoutEditing && setDraggedWidget({ id, sourceList: listId })} onDragOver={(e) => isLayoutEditing && e.preventDefault()} onDrop={(e) => { e.stopPropagation(); if(isLayoutEditing && draggedWidget) {
        const { id: dId, sourceList: sL } = draggedWidget;
        const newLayout = { ...systemSettings.layoutConfig };
        newLayout[sL] = newLayout[sL].filter(wId => wId !== dId);
        newLayout[listId].splice(index, 0, dId);
        setSystemSettings(socialService.updateSystemSettings({ layoutConfig: newLayout }));
        setDraggedWidget(null); setHoveredList(null);
      }}} className={`relative group ${isDraggable ? 'cursor-grab active:cursor-grabbing hover:ring-2 ring-blue-500 rounded-[2.5rem] transition-all' : ''}`}>
        <div className={isDraggable && draggedWidget?.id === id ? 'opacity-30 scale-95' : 'opacity-100'}>{widgetContent}</div>
      </div>
    );
  };

  const visibleTabs = ['scanner', 'news', 'economic_calendar', 'super_ai', 'rss', 'premium', 'live_map'].filter(t => !systemSettings.hiddenTabs?.includes(t));
  if (currentUser?.role === 'admin') {
    visibleTabs.push('admin');
  }

  return (
    <div className={`min-h-screen ${systemSettings.themePreset === 'gold' ? 'bg-[#0a0a0a]' : 'bg-slate-950'} text-white font-sans selection:bg-amber-500/30 flex flex-col relative transition-colors duration-500`} onClick={unlockAudio}>
      <Toaster position="bottom-right" theme="dark" richColors />
      <SEO { ...(() => {
          const pageContent = systemSettings.pageContent?.[view];
          const baseTitle = pageContent?.seo?.title || (view === 'scanner' ? "Sentinel Terminal | Live Gold Intelligence" : systemSettings.siteTitle);
          const baseDesc = pageContent?.seo?.description || (view === 'scanner' ? "Real-time XAU/USD market scanner and AI technical analysis hub." : systemSettings.siteDescription);
          const baseKeywords = pageContent?.seo?.keywords || systemSettings.keywords;
          const baseImage = pageContent?.seo?.ogImage || systemSettings.ogImage;
          const baseCanonical = pageContent?.seo?.canonicalUrl;

          if (view === 'news' && selectedArticle) {
              return { 
                title: selectedArticle.seo?.title || selectedArticle.content.substring(0, 60), 
                description: selectedArticle.content.substring(0, 160), 
                type: 'article' as const,
                image: selectedArticle.image || baseImage,
                keywords: selectedArticle.seo?.keywords || baseKeywords
              };
          }
          
          return { 
            title: baseTitle, 
            description: baseDesc, 
            keywords: baseKeywords,
            image: baseImage,
            canonical: baseCanonical,
            type: 'website' as const 
          };
      })() } />
      {showSettingsModal && <SettingsModal isEditMode={isLayoutEditing} onToggleEdit={() => setIsLayoutEditing(!isLayoutEditing)} currentSettings={systemSettings} onUpdate={(k, v) => setSystemSettings(socialService.updateSystemSettings({[k]:v}))} onClose={() => setShowSettingsModal(false)} onReset={() => setSystemSettings(socialService.updateSystemSettings(DEFAULT_SETTINGS))} />}
      {showAuthModal && <AuthModal onLogin={(u) => { 
        setCurrentUser(u); 
        setShowAuthModal(false); 
        if (u.role === 'admin') {
          navigate('/admin');
        }
      }} onClose={() => setShowAuthModal(false)} />}
      <SpeechOverlay headline={activeSpeech} />
      
      <header className="bg-slate-900/95 backdrop-blur-xl border-b border-slate-800 sticky top-0 z-50 shadow-2xl">
        <div className="max-w-7xl mx-auto px-4 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer group" onClick={() => navigate('/')}>
            <div className="w-11 h-11 rounded-2xl flex items-center justify-center shadow-xl bg-yellow-500 overflow-hidden">
               <img src="https://xau.news/assets/img/xau%20news.png" alt="XAU.NEWS" className="w-full h-full object-contain p-0" />
            </div>
            <h1 className="text-2xl font-black tracking-tighter hidden sm:block uppercase">XAU<span className="text-[var(--theme-accent)]">.NEWS</span></h1>
          </div>
          <div className="flex items-center gap-4">
             <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-800 bg-slate-950/50">
                <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Logic Hub:</span>
                <span className={`text-[9px] font-black uppercase tracking-widest ${data?.cached ? 'text-amber-400' : 'text-emerald-400'}`}>
                    {data?.isFromArchive ? 'Archived Relay' : data?.cached ? 'Cached Node' : 'Live Stream'}
                </span>
             </div>

             <div className={`hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-800 transition-all ${serviceHealth === 'HEALTHY' ? 'text-emerald-400' : 'text-red-500'}`}>
                <div className={`w-2 h-2 rounded-full ${serviceHealth === 'HEALTHY' ? 'bg-emerald-500' : 'bg-red-600 animate-ping'}`}></div>
                <span className="text-[9px] font-black uppercase tracking-widest">{serviceHealth} Node</span>
             </div>
             
             <button onClick={() => setShowSettingsModal(true)} className="p-3 rounded-2xl bg-slate-800 border border-slate-700 text-slate-400 hover:text-white transition-colors">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 00 1.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
             </button>
             {currentUser ? (
                <button 
                    onClick={() => navigate('/profile')}
                    className="flex items-center gap-2 p-1.5 pr-4 rounded-2xl bg-slate-800 border border-slate-700 hover:border-amber-500/50 transition-all group"
                >
                    <img 
                        src={currentUser.avatar || `https://ui-avatars.com/api/?name=${currentUser.username}&background=random`} 
                        alt={currentUser.username} 
                        className="w-8 h-8 rounded-xl object-cover border border-slate-700 group-hover:border-amber-500"
                    />
                    <span className="text-[10px] font-black text-slate-400 group-hover:text-white uppercase tracking-widest hidden sm:block">Profile</span>
                </button>
             ) : (
                <button 
                    onClick={() => setShowAuthModal(true)}
                    className="p-3 rounded-2xl bg-slate-800 border border-slate-700 text-slate-400 hover:text-white transition-colors"
                >
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                </button>
             )}
             <button onClick={() => { unlockAudio(); handleScan(true); }} disabled={loading} className={`rounded-2xl px-8 py-3.5 font-black text-xs uppercase tracking-widest transition-all ${loading ? 'bg-slate-800 text-slate-500 scale-95' : 'bg-[var(--theme-accent)] text-slate-900 shadow-xl hover:scale-105 active:scale-95'}`}>
                {loading ? 'SYNK...' : 'AUTO-SCAN'}
             </button>
          </div>
        </div>
        <NewsTicker news={[...broadcastNews, ...(data?.globalNews || [])]} loading={loading && !data} />
        <div className="bg-slate-900/50 border-t border-slate-800 overflow-x-auto no-scrollbar">
            <div className="mx-auto flex items-center justify-center gap-6 py-4 min-w-max px-6">
                {visibleTabs.map(v => (
                    <Link 
                        key={v} 
                        to={v === 'scanner' ? '/' : `/${v}`} 
                        className={`text-[10px] font-black uppercase tracking-widest transition-all px-2 pb-1 border-b-2 ${view === v ? 'text-[var(--theme-accent)] border-[var(--theme-accent)] scale-110' : 'text-slate-500 border-transparent hover:text-slate-300'}`}
                    >
                        {v.replace('_', ' ')}
                    </Link>
                ))}
            </div>
        </div>
      </header>

      <LivePriceBanner data={priceData} activeFeed={activeFeed} />
      
      {error && (
        <div className="max-w-7xl mx-auto px-4 mt-8">
            <div className="bg-red-500/10 border border-red-500/20 rounded-[2rem] p-8 flex flex-col md:flex-row items-center gap-6 shadow-2xl animate-in fade-in slide-in-from-top-4 duration-500">
                <div className="w-16 h-16 bg-red-500/20 rounded-2xl flex items-center justify-center text-red-500 shrink-0">
                    <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                </div>
                <div className="flex-grow text-center md:text-left">
                    <h3 className="text-xl font-black text-white uppercase tracking-tight">{ERROR_MAP[error]?.title || "System Interruption"}</h3>
                    <p className="text-slate-400 text-sm mt-1 leading-relaxed">{ERROR_MAP[error]?.desc || error}</p>
                </div>
                <button onClick={() => { setError(null); handleScan(true); }} className="px-8 py-4 bg-red-600 hover:bg-red-500 text-white font-black rounded-2xl uppercase tracking-widest text-[10px] transition-all active:scale-95 shrink-0">
                    Retry Intercept
                </button>
            </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 py-12 flex-grow w-full relative z-10">
         <Routes>
             <Route path="/" element={
                 <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                     <div className="space-y-8">{systemSettings.layoutConfig.left.map((id, idx) => renderWidget(id, 'left', idx))}</div>
                     <div className="space-y-8">{systemSettings.layoutConfig.center.map((id, idx) => renderWidget(id, 'center', idx))}</div>
                     <div className="space-y-8">{systemSettings.layoutConfig.right.map((id, idx) => renderWidget(id, 'right', idx))}</div>
                 </div>
             } />
             <Route path="/news" element={<NewsPage data={data} priceData={priceData} currentUser={currentUser} onReqLogin={() => setShowAuthModal(true)} selectedArticle={selectedArticle} onSelectArticle={setSelectedArticle} cms={systemSettings.pageContent?.news} />} />
             <Route path="/intelligence" element={<IntelligencePage currentData={data} currentUser={currentUser} onReqLogin={() => setShowAuthModal(true)} onRestore={(d) => setData(d)} />} />
             <Route path="/economic_calendar" element={<EconomicCalendarPage events={data?.economicCalendar || []} />} />
             <Route path="/super_ai" element={<SuperAiPage cms={systemSettings.pageContent?.super_ai} />} />
             <Route path="/premium" element={<StorePage currentUser={currentUser} onReqLogin={() => setShowAuthModal(true)} />} />
             <Route path="/live_map" element={<LiveMapPage />} />
             <Route path="/rss" element={<RssPage />} />
             <Route path="/admin" element={currentUser?.role === 'admin' ? <AdminPanel currentUser={currentUser} /> : <Navigate to="/" />} />
             <Route path="/profile" element={currentUser ? <UserProfileView user={currentUser} onClose={() => navigate('/')} /> : <Navigate to="/" />} />
             <Route path="*" element={<Navigate to="/" />} />
         </Routes>
      </main>
      <Footer />
      <AiChatBot />
    </div>
  );
};

export default App;
