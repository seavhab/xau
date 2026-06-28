
import React, { useState, useEffect } from 'react';
import { SystemSettings, UserProfile } from '../types';
import { socialService } from '../services/socialService';
import { announceNews, playAirportChime } from '../services/audioService';

interface SettingsModalProps {
  currentSettings: Partial<SystemSettings>;
  onUpdate: (key: keyof SystemSettings, value: any) => void;
  onClose: () => void;
  onReset: () => void;
  isEditMode: boolean;
  onToggleEdit: () => void;
}

const THEME_PRESETS = [
    { id: 'gold', label: 'Gold Standard', color: '#fbbf24' },
    { id: 'sapphire', label: 'Digital Sapphire', color: '#3b82f6' },
    { id: 'emerald', label: 'Market Emerald', color: '#10b981' },
    { id: 'carbon', label: 'Stealth Carbon', color: '#94a3b8' },
];

const SettingsModal: React.FC<SettingsModalProps> = ({ currentSettings, onUpdate, onClose, onReset, isEditMode, onToggleEdit }) => {
  const [user, setUser] = useState<UserProfile | null>(socialService.getCurrentUser());
  const [hasApiKey, setHasApiKey] = useState(false);
  const [customColor, setCustomColor] = useState(currentSettings.themeColor || '#fbbf24');
  const [notifPermission, setNotifPermission] = useState<string>(typeof Notification !== 'undefined' ? Notification.permission : 'denied');

  useEffect(() => {
      const checkKey = async () => {
          const has = await (window as any).aistudio.hasSelectedApiKey();
          setHasApiKey(has);
      };
      checkKey();
  }, []);

  const handleSyncKey = async () => {
      if (typeof window !== 'undefined' && (window as any).aistudio) {
          await (window as any).aistudio.openSelectKey();
          setHasApiKey(true);
          await playAirportChime('sonar');
          announceNews("Node authentication linked successfully.");
      }
  };

  const handleRequestNotifs = async () => {
      if ('Notification' in window) {
          const permission = await Notification.requestPermission();
          setNotifPermission(permission);
          if (permission === 'granted') {
              onUpdate('enablePushNotifications', true);
              new Notification("XAU.NEWS | Intelligence Linked", {
                  body: "Push notification node successfully synchronized.",
                  icon: "https://xau.news/assets/img/xau%20news.png"
              });
          }
      }
  };

  const handleThemeSelect = (preset: typeof THEME_PRESETS[0]) => {
      onUpdate('themePreset', preset.id);
      onUpdate('themeColor', preset.color);
      setCustomColor(preset.color);
  };

  const handleCustomColor = (color: string) => {
      setCustomColor(color);
      onUpdate('themePreset', 'custom');
      onUpdate('themeColor', color);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-xl p-4 animate-fade-in overflow-y-auto">
      <div className="bg-slate-800 border border-slate-700 rounded-[3rem] p-8 md:p-12 max-w-xl w-full shadow-3xl relative my-auto overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-[100px] pointer-events-none -mr-32 -mt-32"></div>
        
        <button onClick={onClose} className="absolute top-8 right-8 text-slate-500 hover:text-white transition-all hover:rotate-90 font-black text-2xl">×</button>

        <h2 className="text-3xl font-black text-white mb-2 tracking-tighter uppercase">Terminal Preferences</h2>
        <p className="text-[10px] text-slate-500 mb-8 uppercase tracking-[0.4em] font-black flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></span>
            NODE_ID: {user?.machineId || '---'}
        </p>

        {/* System Alerts & Push Notifs */}
        <div className="mb-10 space-y-6">
            <h3 className="text-[10px] font-black text-blue-400 uppercase tracking-widest border-b border-slate-700 pb-2">System Alerts (Push)</h3>
            <div className="bg-slate-900/50 p-6 rounded-[2rem] border border-slate-700 space-y-6">
                <div className="flex items-center justify-between">
                    <div className="flex flex-col">
                        <h4 className="text-white font-black text-sm uppercase tracking-widest">OS Notifications</h4>
                        <p className="text-slate-500 text-[9px] uppercase font-bold max-w-[200px]">Receive native alerts for high-impact breaking news intercepts.</p>
                    </div>
                    {notifPermission !== 'granted' ? (
                        <button 
                            onClick={handleRequestNotifs}
                            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-blue-500/20"
                        >
                            ENABLE ALERTS
                        </button>
                    ) : (
                        <label className="relative inline-flex items-center cursor-pointer">
                            <input 
                                type="checkbox" 
                                checked={currentSettings.enablePushNotifications} 
                                onChange={(e) => onUpdate('enablePushNotifications', e.target.checked)} 
                                className="sr-only peer" 
                            />
                            <div className="w-11 h-6 bg-slate-700 rounded-full peer peer-checked:bg-emerald-500 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full"></div>
                        </label>
                    )}
                </div>
            </div>
        </div>

        {/* Theme Hub Section */}
        <div className="mb-10 space-y-6">
            <h3 className="text-[10px] font-black text-blue-400 uppercase tracking-widest border-b border-slate-700 pb-2">Visual Identity (Themes)</h3>
            
            <div className="grid grid-cols-2 gap-3">
                {THEME_PRESETS.map(preset => (
                    <button 
                        key={preset.id}
                        onClick={() => handleThemeSelect(preset)}
                        className={`flex items-center gap-3 p-3 bg-slate-900/50 border rounded-2xl transition-all ${currentSettings.themePreset === preset.id ? 'border-[var(--theme-accent)] shadow-lg' : 'border-slate-700 hover:border-slate-500'}`}
                    >
                        <div className="w-6 h-6 rounded-full shadow-inner" style={{ backgroundColor: preset.color }}></div>
                        <span className={`text-[9px] font-black uppercase ${currentSettings.themePreset === preset.id ? 'text-white' : 'text-slate-500'}`}>{preset.label}</span>
                    </button>
                ))}
            </div>
        </div>

        <div className="mb-10 space-y-6">
            <h3 className="text-[10px] font-black text-blue-400 uppercase tracking-widest border-b border-slate-700 pb-2">Audio Notifications</h3>
            <div className="grid grid-cols-2 gap-3">
                {[
                    { id: 'announceEASignal', label: 'Trade Signals' },
                    { id: 'announceBreaking', label: 'Breaking News' },
                    { id: 'announceLastNews', label: 'Wire Intercepts' },
                    { id: 'announceHourlySummary', label: 'Hourly Reports' }
                ].map(pref => (
                    <div key={pref.id} className="flex items-center justify-between p-3 bg-slate-900/50 border border-slate-700 rounded-xl">
                        <span className="text-[9px] font-black text-slate-300 uppercase">{pref.label}</span>
                        <label className="relative inline-flex items-center cursor-pointer scale-75">
                            <input 
                                type="checkbox" 
                                checked={(currentSettings.speechPreferences as any)?.[pref.id]} 
                                onChange={(e) => onUpdate('speechPreferences', { ...currentSettings.speechPreferences, [pref.id]: e.target.checked })} 
                                className="sr-only peer" 
                            />
                            <div className="w-8 h-4 bg-slate-700 rounded-full peer peer-checked:bg-yellow-500 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:after:translate-x-full"></div>
                        </label>
                    </div>
                ))}
            </div>
        </div>

        <div className="flex gap-4">
            <button onClick={onReset} className="flex-1 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-white border border-slate-700 transition-all">Factory Reset</button>
            <button onClick={onClose} className="flex-1 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest bg-white text-slate-900 shadow-2xl active:scale-95 transition-all">Save Terminal State</button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
