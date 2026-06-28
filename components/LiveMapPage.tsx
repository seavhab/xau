
import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Circle, Popup, LayersControl, useMap } from 'react-leaflet';
import L from 'leaflet';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, TrendingUp, AlertTriangle, Terminal, Maximize, Minimize } from 'lucide-react';

// Fix Leaflet icon issue
import 'leaflet/dist/leaflet.css';

let DefaultIcon = L.icon({
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

// Geopolitical Risk Data
const GEOPOLITICAL_RISKS = [
    { id: 1, name: "Eastern Europe Conflict", lat: 48.3794, lng: 31.1656, origin: [55.7558, 37.6173], risk: 98, type: "war", desc: "High-intensity conflict impacting energy and grain markets. Strategic stalemate reported." },
    { id: 2, name: "Middle East Tensions", lat: 31.0461, lng: 34.8516, origin: [32.4279, 53.6880], risk: 92, type: "war", desc: "Regional instability affecting oil supply routes and global logistics." },
    { id: 3, name: "South China Sea Dispute", lat: 12.0, lng: 114.0, risk: 72, type: "geopolitical", desc: "Maritime territorial disputes impacting critical trade routes." },
    { id: 4, name: "Taiwan Strait Tension", lat: 24.0, lng: 121.0, risk: 85, type: "geopolitical", desc: "Strategic semiconductor supply chain risk. Increased naval activity." },
    { id: 5, name: "Red Sea Shipping Disruptions", lat: 20.0, lng: 38.0, origin: [15.3694, 44.1910], risk: 88, type: "war", desc: "Asymmetric threats to commercial vessels impacting Suez Canal traffic." },
    { id: 6, name: "Korean Peninsula Alert", lat: 38.0, lng: 127.0, risk: 68, type: "geopolitical", desc: "Increased missile testing and military posturing." },
    { id: 7, name: "Sahel Region Instability", lat: 15.0, lng: 10.0, origin: [12.6392, -8.0029], risk: 75, type: "war", desc: "Political upheaval and insurgency impacting gold mining operations." }
];

// Economic Hotspots Data
const ECONOMIC_HOTSPOTS = [
    { id: 101, name: "US Federal Reserve HQ", lat: 38.9072, lng: -77.0369, impact: 95, type: "economic", desc: "Interest rate decisions causing high volatility in XAU/USD and USD indices." },
    { id: 102, name: "European Central Bank", lat: 50.1109, lng: 8.6821, impact: 88, type: "economic", desc: "Monetary policy shifts impacting EUR/USD and safe-haven demand." },
    { id: 103, name: "Shanghai Gold Exchange", lat: 31.2304, lng: 121.4737, impact: 82, type: "economic", desc: "Physical gold demand and premium fluctuations in the Asian market." },
    { id: 104, name: "Bank of Japan", lat: 35.6762, lng: 139.6503, impact: 80, type: "economic", desc: "Yield curve control adjustments impacting global liquidity flows." },
    { id: 105, name: "London Bullion Market", lat: 51.5074, lng: -0.1278, impact: 90, type: "economic", desc: "Global benchmark for gold pricing and institutional settlement." },
    { id: 106, name: "Wall Street / NYSE", lat: 40.7069, lng: -74.0113, impact: 92, type: "economic", desc: "Equities market sentiment driving safe-haven rotations." }
];

const WarStrike: React.FC<{ origin: [number, number]; target: [number, number]; active: boolean }> = ({ origin, target, active }) => {
    const [progress, setProgress] = useState(0);
    const [impact, setImpact] = useState(false);

    useEffect(() => {
        if (active) {
            setImpact(false);
            setProgress(0);
            const duration = 2000;
            const start = Date.now();
            
            const animate = () => {
                const now = Date.now();
                const p = Math.min(1, (now - start) / duration);
                setProgress(p);
                
                if (p < 1) {
                    requestAnimationFrame(animate);
                } else {
                    setImpact(true);
                }
            };
            requestAnimationFrame(animate);
        }
    }, [active, origin, target]);

    if (!active) return null;

    // Calculate intermediate point for the "missile"
    const currentLat = origin[0] + (target[0] - origin[0]) * progress;
    const currentLng = origin[1] + (target[1] - origin[1]) * progress;

    return (
        <>
            {/* Trajectory Line */}
            <Circle 
                center={origin} 
                radius={5000} 
                pathOptions={{ color: '#ef4444', fillColor: '#ef4444', fillOpacity: 1 }} 
            />
            <Circle 
                center={[currentLat, currentLng]} 
                radius={8000} 
                pathOptions={{ color: '#fff', fillColor: '#ef4444', fillOpacity: 0.8, weight: 2 }} 
            />
            
            {impact && (
                <motion.div>
                    <Circle 
                        center={target} 
                        radius={50000 * progress} 
                        pathOptions={{ color: '#ff0000', fillColor: '#ff0000', fillOpacity: 0.3, weight: 1 }} 
                    />
                    <Circle 
                        center={target} 
                        radius={20000} 
                        pathOptions={{ color: '#fff', fillColor: '#fff', fillOpacity: 0.8 }} 
                    />
                </motion.div>
            )}
        </>
    );
};

const TypewriterText: React.FC<{ text: string; speed?: number }> = ({ text, speed = 30 }) => {
    const [displayedText, setDisplayedText] = useState('');
    
    useEffect(() => {
        setDisplayedText('');
        let i = 0;
        const timer = setInterval(() => {
            if (i < text.length) {
                setDisplayedText(prev => prev + text.charAt(i));
                i++;
            } else {
                clearInterval(timer);
            }
        }, speed);
        return () => clearInterval(timer);
    }, [text, speed]);

    return <span>{displayedText}</span>;
};

const LiveMapPage: React.FC = () => {
    const [selectedLayer, setSelectedLayer] = useState<'all' | 'war' | 'economic'>('all');
    const [mapCenter, setMapCenter] = useState<[number, number]>([20, 0]);
    const [zoom, setZoom] = useState(2);
    const [latestEvent, setLatestEvent] = useState<any>(null);
    const [isAutoZoomEnabled, setIsAutoZoomEnabled] = useState(true);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    const toggleFullscreen = () => {
        if (!containerRef.current) return;

        if (!document.fullscreenElement) {
            containerRef.current.requestFullscreen().catch(err => {
                console.error(`Error attempting to enable full-screen mode: ${err.message}`);
            });
        } else {
            document.exitFullscreen();
        }
    };

    useEffect(() => {
        const handleFullscreenChange = () => {
            setIsFullscreen(!!document.fullscreenElement);
        };
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
    }, []);

    // Map Controller to handle programmatic movements
    const MapController = ({ center, zoomLevel }: { center: [number, number], zoomLevel: number }) => {
        const map = useMap();
        useEffect(() => {
            if (isAutoZoomEnabled) {
                map.flyTo(center, zoomLevel, {
                    duration: 2.5,
                    easeLinearity: 0.25
                });
            }
        }, [center, zoomLevel, map]);
        return null;
    };

    // Simulation: Detect "New Events" and auto-zoom
    useEffect(() => {
        const allEvents = [...GEOPOLITICAL_RISKS, ...ECONOMIC_HOTSPOTS];
        
        const triggerNewEvent = () => {
            if (!isAutoZoomEnabled) return;
            
            const randomEvent = allEvents[Math.floor(Math.random() * allEvents.length)];
            setLatestEvent(randomEvent);
            setMapCenter([randomEvent.lat, randomEvent.lng]);
            setZoom(6);

            // Reset to global view after some time
            setTimeout(() => {
                if (isAutoZoomEnabled) {
                    setZoom(2);
                    setMapCenter([20, 0]);
                    setLatestEvent(null);
                }
            }, 10000); // Extended for movie effect
        };

        const interval = setInterval(triggerNewEvent, 18000);
        return () => clearInterval(interval);
    }, [isAutoZoomEnabled]);

    const getRiskColor = (risk: number) => {
        if (risk > 80) return "#ef4444"; // Red
        if (risk > 60) return "#f97316"; // Orange
        return "#eab308"; // Yellow
    };

    const getEconomicColor = (impact: number) => {
        if (impact > 80) return "#3b82f6"; // Blue
        if (impact > 60) return "#8b5cf6"; // Purple
        return "#06b6d4"; // Cyan
    };

    return (
        <div className="space-y-8 animate-fade-in pb-12">
            {/* Header Section */}
            <div className="relative rounded-3xl overflow-hidden bg-slate-800 border border-slate-700 shadow-2xl p-8 flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="relative z-10">
                    <h2 className="text-3xl md:text-4xl font-black text-white mb-2 tracking-tight uppercase">
                        Global <span className="text-[var(--theme-accent)]">Sentinel Map</span>
                    </h2>
                    <p className="text-slate-400 text-sm max-w-xl">
                        Real-time geopolitical risk assessment and economic volatility heatmap. Interfacing with global intelligence nodes to visualize market-moving events.
                    </p>
                </div>
                
                <div className="flex flex-wrap gap-3">
                    <button 
                        onClick={toggleFullscreen}
                        className="px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border bg-slate-900 text-slate-400 border-slate-700 hover:border-slate-500 flex items-center gap-2"
                    >
                        {isFullscreen ? <Minimize size={14} /> : <Maximize size={14} />}
                        {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                    </button>
                    <button 
                        onClick={() => setIsAutoZoomEnabled(!isAutoZoomEnabled)}
                        className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border flex items-center gap-2 ${isAutoZoomEnabled ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-900 text-slate-400 border-slate-700'}`}
                    >
                        <div className={`w-1.5 h-1.5 rounded-full ${isAutoZoomEnabled ? 'bg-white animate-pulse' : 'bg-slate-500'}`}></div>
                        Auto-Zoom: {isAutoZoomEnabled ? 'ON' : 'OFF'}
                    </button>
                    <button 
                        onClick={() => setSelectedLayer('all')}
                        className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border ${selectedLayer === 'all' ? 'bg-[var(--theme-accent)] text-slate-900 border-[var(--theme-accent)]' : 'bg-slate-900 text-slate-400 border-slate-700 hover:border-slate-500'}`}
                    >
                        All Intel
                    </button>
                    <button 
                        onClick={() => setSelectedLayer('war')}
                        className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border ${selectedLayer === 'war' ? 'bg-red-600 text-white border-red-600' : 'bg-slate-900 text-slate-400 border-slate-700 hover:border-red-500'}`}
                    >
                        Conflict Zones
                    </button>
                    <button 
                        onClick={() => setSelectedLayer('economic')}
                        className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border ${selectedLayer === 'economic' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-900 text-slate-400 border-slate-700 hover:border-blue-500'}`}
                    >
                        Economic Hubs
                    </button>
                </div>
            </div>

            {/* Map Container */}
            <div ref={containerRef} className={`relative overflow-hidden bg-slate-950 border border-slate-800 shadow-2xl z-0 ${isFullscreen ? 'fixed inset-0 w-screen h-screen rounded-0 border-0' : 'rounded-[2.5rem] h-[600px]'}`}>
                <MapContainer 
                    center={mapCenter} 
                    zoom={zoom} 
                    style={{ height: '100%', width: '100%', background: '#020617' }}
                    scrollWheelZoom={true}
                    minZoom={2}
                >
                    <MapController center={mapCenter} zoomLevel={zoom} />
                    <LayersControl position="topright">
                        <LayersControl.BaseLayer checked name="Dark Sentinel">
                            <TileLayer
                                url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                            />
                        </LayersControl.BaseLayer>
                        <LayersControl.BaseLayer name="Satellite Intercept">
                            <TileLayer
                                url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                                attribution='Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EBP, and the GIS User Community'
                            />
                        </LayersControl.BaseLayer>
                    </LayersControl>

                    {/* Geopolitical Risk Layer */}
                    {(selectedLayer === 'all' || selectedLayer === 'war') && GEOPOLITICAL_RISKS.map(risk => (
                        <React.Fragment key={risk.id}>
                            <Circle
                                center={[risk.lat, risk.lng]}
                                pathOptions={{ 
                                    fillColor: getRiskColor(risk.risk), 
                                    color: getRiskColor(risk.risk), 
                                    fillOpacity: 0.4,
                                    weight: 1
                                }}
                                radius={risk.risk * 5000}
                            >
                                <Popup className="custom-popup">
                                    <div className="p-2 bg-slate-900 text-white rounded-lg border border-slate-700 min-w-[200px]">
                                        <div className="flex items-center gap-2 mb-2">
                                            <Shield size={14} className="text-red-500" />
                                            <span className="text-xs font-black uppercase tracking-widest">{risk.name}</span>
                                        </div>
                                        <p className="text-[10px] text-slate-400 mb-3">{risk.desc}</p>
                                        <div className="flex justify-between items-center">
                                            <span className="text-[8px] font-bold text-slate-500 uppercase">Risk Level:</span>
                                            <span className="text-xs font-black text-red-500">{risk.risk}%</span>
                                        </div>
                                        <div className="w-full bg-slate-800 h-1 rounded-full mt-1 overflow-hidden">
                                            <div className="bg-red-500 h-full" style={{ width: `${risk.risk}%` }}></div>
                                        </div>
                                    </div>
                                </Popup>
                            </Circle>
                            {latestEvent?.id === risk.id && risk.origin && (
                                <WarStrike 
                                    origin={risk.origin as [number, number]} 
                                    target={[risk.lat, risk.lng]} 
                                    active={true} 
                                />
                            )}
                        </React.Fragment>
                    ))}

                    {/* Economic Hotspots Layer */}
                    {(selectedLayer === 'all' || selectedLayer === 'economic') && ECONOMIC_HOTSPOTS.map(spot => (
                        <Circle
                            key={spot.id}
                            center={[spot.lat, spot.lng]}
                            pathOptions={{ 
                                fillColor: getEconomicColor(spot.impact), 
                                color: getEconomicColor(spot.impact), 
                                fillOpacity: 0.4,
                                weight: 1
                            }}
                            radius={spot.impact * 4000}
                        >
                            <Popup>
                                <div className="p-2 bg-slate-900 text-white rounded-lg border border-slate-700 min-w-[200px]">
                                    <div className="flex items-center gap-2 mb-2">
                                        <TrendingUp size={14} className="text-blue-500" />
                                        <span className="text-xs font-black uppercase tracking-widest">{spot.name}</span>
                                    </div>
                                    <p className="text-[10px] text-slate-400 mb-3">{spot.desc}</p>
                                    <div className="flex justify-between items-center">
                                        <span className="text-[8px] font-bold text-slate-500 uppercase">Volatility:</span>
                                        <span className="text-xs font-black text-blue-500">{spot.impact}%</span>
                                    </div>
                                    <div className="w-full bg-slate-800 h-1 rounded-full mt-1 overflow-hidden">
                                        <div className="bg-blue-500 h-full" style={{ width: `${spot.impact}%` }}></div>
                                    </div>
                                </div>
                            </Popup>
                        </Circle>
                    ))}
                </MapContainer>

                {/* Legend Overlay */}
                <div className="absolute bottom-6 left-6 z-[1000] bg-slate-900/90 backdrop-blur-md border border-slate-800 p-4 rounded-2xl shadow-2xl">
                    <h4 className="text-[9px] font-black text-slate-500 uppercase tracking-[0.2em] mb-3">Map Legend</h4>
                    <div className="space-y-3">
                        <div className="flex items-center gap-3">
                            <div className="w-3 h-3 rounded-full bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]"></div>
                            <span className="text-[10px] font-bold text-slate-300 uppercase">Geopolitical Risk</span>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="w-3 h-3 rounded-full bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]"></div>
                            <span className="text-[10px] font-bold text-slate-300 uppercase">Economic Volatility</span>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="w-3 h-3 rounded-full bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]"></div>
                            <span className="text-[10px] font-bold text-slate-300 uppercase">Strategic Alert</span>
                        </div>
                    </div>
                </div>

                {/* Status Overlay */}
                <div className="absolute top-6 left-6 z-[1000] bg-slate-900/90 backdrop-blur-md border border-slate-800 px-4 py-2 rounded-xl shadow-2xl flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                    <span className="text-[9px] font-black text-white uppercase tracking-widest">Sentinel Grid Live</span>
                </div>

                {/* Cinematic Movie Mode Overlays */}
                <AnimatePresence>
                    {latestEvent?.type === 'war' && (
                        <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 z-[999] pointer-events-none"
                        >
                            {/* Vignette */}
                            <div className="absolute inset-0 bg-[radial-gradient(circle,transparent_40%,rgba(0,0,0,0.8)_100%)]" />
                            
                            {/* CRT Scanlines */}
                            <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_2px,3px_100%]" />
                            
                            {/* Noise/Grain */}
                            <div className="absolute inset-0 opacity-[0.03] bg-[url('https://grainy-gradients.vercel.app/noise.svg')]" />
                            
                            {/* Red Alert Flash */}
                            <motion.div 
                                animate={{ opacity: [0, 0.1, 0] }}
                                transition={{ duration: 2, repeat: Infinity }}
                                className="absolute inset-0 bg-red-600"
                            />
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* New Event Alert Overlay - Cinematic Movie Style */}
                <AnimatePresence>
                    {latestEvent && (
                        <motion.div 
                            initial={{ opacity: 0, scale: 0.8, y: 50 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.8, y: 50 }}
                            className="absolute bottom-12 right-12 z-[1000] bg-slate-950/95 backdrop-blur-xl border-2 border-red-600/50 p-6 rounded-3xl shadow-[0_0_50px_rgba(220,38,38,0.3)] max-w-[400px] overflow-hidden"
                        >
                            {/* Scanning Line Effect */}
                            <motion.div 
                                animate={{ top: ['0%', '100%', '0%'] }}
                                transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                                className="absolute left-0 right-0 h-[2px] bg-red-500/30 z-0 pointer-events-none"
                            />

                            <div className="relative z-10">
                                <div className="flex items-center justify-between mb-4">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-red-600 rounded-lg shadow-lg shadow-red-600/20">
                                            <Terminal size={18} className="text-white" />
                                        </div>
                                        <span className="text-[11px] font-black text-red-500 uppercase tracking-[0.3em] animate-pulse">Incoming Intercept</span>
                                    </div>
                                    <div className="px-2 py-1 rounded bg-red-600/20 border border-red-600/30">
                                        <span className="text-[9px] font-black text-red-500 uppercase tracking-widest">Priority: Alpha</span>
                                    </div>
                                </div>

                                <h5 className="text-xl font-black text-white uppercase mb-3 tracking-tight border-b border-slate-800 pb-2">
                                    {latestEvent.name}
                                </h5>

                                <div className="font-mono text-[11px] text-slate-300 leading-relaxed min-h-[60px]">
                                    <TypewriterText text={latestEvent.desc} />
                                    <motion.span 
                                        animate={{ opacity: [1, 0] }}
                                        transition={{ duration: 0.8, repeat: Infinity }}
                                        className="inline-block w-2 h-4 bg-red-500 ml-1 align-middle"
                                    />
                                </div>

                                <div className="mt-6 flex items-center justify-between">
                                    <div className="flex flex-col">
                                        <span className="text-[8px] font-bold text-slate-500 uppercase tracking-widest">Coordinates</span>
                                        <span className="text-[10px] font-mono text-slate-400">{latestEvent.lat.toFixed(4)}°N, {latestEvent.lng.toFixed(4)}°E</span>
                                    </div>
                                    <div className="flex flex-col items-end">
                                        <span className="text-[8px] font-bold text-slate-500 uppercase tracking-widest">Risk Factor</span>
                                        <span className="text-sm font-black text-red-500">{(latestEvent.risk || latestEvent.impact)}%</span>
                                    </div>
                                </div>

                                <div className="mt-4 w-full bg-slate-900 h-1 rounded-full overflow-hidden">
                                    <motion.div 
                                        initial={{ width: 0 }}
                                        animate={{ width: '100%' }}
                                        transition={{ duration: 10, ease: "linear" }}
                                        className="bg-red-600 h-full"
                                    />
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Intel Feed Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="bg-slate-800 border border-slate-700 rounded-3xl p-6 shadow-xl">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="p-2 bg-red-500/20 rounded-lg text-red-500">
                            <AlertTriangle size={20} />
                        </div>
                        <h3 className="text-white font-black text-xs uppercase tracking-widest">Active Conflict Zones</h3>
                    </div>
                    <div className="space-y-4">
                        {GEOPOLITICAL_RISKS.filter(r => r.type === 'war').map(risk => (
                            <div key={risk.id} className="p-4 bg-slate-900/50 rounded-2xl border border-slate-700 hover:border-red-500/50 transition-all">
                                <div className="flex justify-between items-start mb-2">
                                    <span className="text-xs font-bold text-white">{risk.name}</span>
                                    <span className="text-[10px] font-black text-red-500 uppercase">Risk: {risk.risk}%</span>
                                </div>
                                <p className="text-[10px] text-slate-500">{risk.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="bg-slate-800 border border-slate-700 rounded-3xl p-6 shadow-xl">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="p-2 bg-blue-500/20 rounded-lg text-blue-500">
                            <TrendingUp size={20} />
                        </div>
                        <h3 className="text-white font-black text-xs uppercase tracking-widest">Economic Volatility Hubs</h3>
                    </div>
                    <div className="space-y-4">
                        {ECONOMIC_HOTSPOTS.map(spot => (
                            <div key={spot.id} className="p-4 bg-slate-900/50 rounded-2xl border border-slate-700 hover:border-blue-500/50 transition-all">
                                <div className="flex justify-between items-start mb-2">
                                    <span className="text-xs font-bold text-white">{spot.name}</span>
                                    <span className="text-[10px] font-black text-blue-500 uppercase">Impact: {spot.impact}%</span>
                                </div>
                                <p className="text-[10px] text-slate-500">{spot.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LiveMapPage;
