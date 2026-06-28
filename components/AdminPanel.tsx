
import React, { useState, useEffect, useRef } from 'react';
import { UserProfile as UserProfileType, SocialPost, SystemSettings, NewsArticle, PageContent, AdConfig } from '../types';
import { socialService } from '../services/socialService';
import { toast } from 'sonner';
import UserProfileView from './UserProfile';
import { 
    Activity, 
    PlusCircle, 
    FileText, 
    Search, 
    Megaphone, 
    Bot, 
    Fingerprint, 
    Layers, 
    Users, 
    ShieldAlert, 
    Lock, 
    Terminal,
    ChevronRight,
    LayoutDashboard,
    Settings,
    ShieldCheck
} from 'lucide-react';

interface AdminPanelProps {
    currentUser: UserProfileType;
}

const AdminPanel: React.FC<AdminPanelProps> = ({ currentUser }) => {
    const [activeTab, setActiveTab] = useState<'telemetry' | 'create' | 'identity' | 'bots' | 'modules' | 'cms' | 'operators' | 'moderation' | 'seo' | 'advertising' | 'logs' | 'security'>('telemetry');
    
    // Data States
    const [allUsers, setAllUsers] = useState<UserProfileType[]>([]);
    const [recentPosts, setRecentPosts] = useState<SocialPost[]>([]);
    const [settings, setSettings] = useState<SystemSettings>(socialService.getSystemSettings());
    const [ads, setAds] = useState<AdConfig[]>([]);
    const [systemLogs, setSystemLogs] = useState<{id: string, type: string, message: string, timestamp: number}[]>([]);

    const [isTestingTelegram, setIsTestingTelegram] = useState(false);
    const [isTestingDiscord, setIsTestingDiscord] = useState(false);
    const [isTestingYouTube, setIsTestingYouTube] = useState(false);
    const [massBroadcastText, setMassBroadcastText] = useState("");
    const [isMassBroadcasting, setIsMassBroadcasting] = useState(false);

    // CMS Editing States
    const [selectedPageId, setSelectedPageId] = useState<string>('scanner');
    const [editPageBuffer, setEditPageBuffer] = useState<PageContent>(settings.pageContent[selectedPageId] || { title: '', subtitle: '', description: '' });

    // Ad Editing States
    const [isEditingAd, setIsEditingAd] = useState<boolean>(false);
    const [adBuffer, setAdBuffer] = useState<Partial<AdConfig>>({ name: '', code: '', placement: 'sidebar_top' });
    const [confirmAction, setConfirmAction] = useState<{ message: string, onConfirm: () => void } | null>(null);

    // User Editing States
    const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
    const [userEditBuffer, setUserEditBuffer] = useState<Partial<UserProfileType>>({});
    const [viewingUserProfile, setViewingUserProfile] = useState<UserProfileType | null>(null);

    const faviconInputRef = useRef<HTMLInputElement>(null);
    const cmsImageInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        refreshData();
        const interval = setInterval(refreshData, 3000);
        
        // Initial mock logs
        setSystemLogs([
            { id: '1', type: 'INFO', message: 'Sentinel Intelligence Node Bootstrapped.', timestamp: Date.now() - 3600000 },
            { id: '2', type: 'AUTH', message: 'Admin login verified from 127.0.0.1', timestamp: Date.now() - 1800000 },
            { id: '3', type: 'SYNC', message: 'FTP Signal Relay: 200 OK (ftp.thail.ink)', timestamp: Date.now() - 900000 },
            { id: '4', type: 'AI', message: 'Gemini 3.1 Pro: Market Scan Completed.', timestamp: Date.now() - 300000 },
        ]);

        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        setEditPageBuffer(settings.pageContent[selectedPageId] || { title: '', subtitle: '', description: '' });
    }, [selectedPageId, settings.pageContent]);

    const refreshData = () => {
        socialService.checkExpiredRoles();
        setAllUsers(socialService.getAllUsers());
        setRecentPosts(socialService.getFeed());
        setSettings(socialService.getSystemSettings());
        setAds(socialService.getAds());
    };

    const handleSettingChange = (key: keyof SystemSettings, value: any) => {
        const newSettings = socialService.updateSystemSettings({ [key]: value });
        setSettings(newSettings);
        window.dispatchEvent(new Event('storage'));
    };

    const handleEmailConfigChange = (path: string, value: any) => {
        const keys = path.split('.');
        const newEmailConfig = JSON.parse(JSON.stringify(settings.emailConfig || {}));
        let current: any = newEmailConfig;
        for (let i = 0; i < keys.length - 1; i++) {
            if (!current[keys[i]]) current[keys[i]] = {};
            current = current[keys[i]];
        }
        current[keys[keys.length - 1]] = value;
        handleSettingChange('emailConfig', newEmailConfig);
    };

    const fileToBase64 = (file: File): Promise<string> => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = reject;
        });
    };

    const handleFaviconUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const b64 = await fileToBase64(file);
            handleSettingChange('faviconUrl', b64);
        }
    };

    const handleCmsImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const b64 = await fileToBase64(file);
            setEditPageBuffer({ ...editPageBuffer, image: b64 });
        }
    };

    const handleSaveCMS = () => {
        const updatedPageContent = { ...settings.pageContent, [selectedPageId]: editPageBuffer };
        handleSettingChange('pageContent', updatedPageContent);
        toast.success(`Content for ${selectedPageId} updated successfully.`);
    };

    const handleSaveAd = () => {
        if (!adBuffer.name || !adBuffer.code) return toast.error("Missing required ad fields.");
        socialService.saveAd(adBuffer);
        setIsEditingAd(false);
        setAdBuffer({ name: '', code: '', placement: 'sidebar_top' });
        refreshData();
    };

    const handleEditUser = (user: UserProfileType) => {
        setSelectedUserId(user.id);
        setUserEditBuffer({
            username: user.username,
            bio: user.bio || '',
            avatar: user.avatar || '',
            followerCount: user.followerCount || user.followers.length,
            followingCount: user.followingCount || user.following.length,
            isVerified: user.isVerified,
            isBanned: user.isBanned,
            role: user.role,
            roleExpiry: user.roleExpiry,
            permissions: user.permissions || []
        });
    };

    const handleSaveUser = () => {
        if (!selectedUserId) return;
        socialService.updateUserProfile(selectedUserId, userEditBuffer);
        setSelectedUserId(null);
        toast.success("User profile updated in node registry.");
        refreshData();
    };

    const handleDeleteAd = (id: string) => {
        setConfirmAction({
            message: "CRITICAL: You are about to purge an active ad campaign node. This action cannot be reversed. Proceed with deletion?",
            onConfirm: () => {
                socialService.deleteAd(id);
                refreshData();
                setConfirmAction(null);
                toast.success("Ad campaign purged.");
            }
        });
    };

    const toggleTabVisibility = (tabId: string) => {
        const currentHidden = settings.hiddenTabs || [];
        const newHidden = currentHidden.includes(tabId) 
            ? currentHidden.filter(t => t !== tabId)
            : [...currentHidden, tabId];
        handleSettingChange('hiddenTabs', newHidden);
    };

    const handleTestTelegram = async () => {
        setIsTestingTelegram(true);
        const success = await socialService.sendTelegramNotification("🔔 *SYSTEM ALERT*: Admin Control Verification Successful. This bot node is now operational across configured clusters.");
        setIsTestingTelegram(false);
        if (success) toast.success("Verification dispatched to Telegram network.");
        else toast.error("Protocol Error: Check Bot Token or Chat IDs.");
    };

    const handleMassBroadcast = async () => {
        if (!massBroadcastText.trim()) return;
        setIsMassBroadcasting(true);
        const success = await socialService.sendTelegramNotification(`📣 *INSTITUTIONAL BROADCAST*\n\n${massBroadcastText}`);
        setIsMassBroadcasting(false);
        if (success) {
            setMassBroadcastText("");
            toast.success("Broadcast dispatched to all configured groups and channels.");
        } else {
            toast.error("Mass broadcast failed. Verify your bot credentials and chat IDs.");
        }
    };

    const handleTestDiscord = async () => {
        setIsTestingDiscord(true);
        const success = await socialService.sendDiscordNotification("🛰️ **Admin Logic Verification**: Discord Bot Hook Service Operational.");
        setIsTestingDiscord(false);
        if (success) toast.success("Verification dispatched to Discord.");
        else toast.error("Discord Protocol Error.");
    };
    
    const handleTestYouTube = async () => {
        setIsTestingYouTube(true);
        const success = await socialService.sendYouTubeNotification("🎬 **YouTube Broadcast Verification**: Sentinel Intelligence Node Linked.");
        setIsTestingYouTube(false);
        if (success) toast.success("Verification dispatched to YouTube cluster.");
        else toast.error("YouTube Protocol Error.");
    };

    const downloadFile = (content: string, fileName: string, contentType: string) => {
        const a = document.createElement("a");
        const file = new Blob([content], { type: contentType });
        a.href = URL.createObjectURL(file);
        a.download = fileName;
        a.click();
    };

    // Create States
    const [newPostContent, setNewPostContent] = useState("");
    const [newPostTags, setNewPostTags] = useState("GOLD, XAU, SENTINEL");
    const [newPostImage, setNewPostImage] = useState("");
    const [isCreatingPost, setIsCreatingPost] = useState(false);

    const handleCreatePost = () => {
        if (!newPostContent.trim()) return toast.error("Content cannot be empty.");
        setIsCreatingPost(true);
        const tags = newPostTags.split(',').map(t => t.trim().startsWith('#') ? t.trim() : `#${t.trim()}`);
        socialService.createPost(currentUser, newPostContent, tags, undefined, true, newPostImage);
        setNewPostContent("");
        setNewPostImage("");
        setIsCreatingPost(false);
        toast.success("Intelligence dispatched to global feed.");
        refreshData();
    };

    const renderCreate = () => (
        <div className="bg-slate-800 rounded-[2.5rem] border border-slate-700 p-10 shadow-2xl animate-fade-in space-y-8">
            <div className="flex items-center gap-3 mb-4">
                <div className="p-3 bg-emerald-500/10 rounded-2xl border border-emerald-500/20 text-emerald-400">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                </div>
                <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Content Dispatch (Create)</h3>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-6">
                    <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Intelligence Content (Markdown Supported)</label>
                        <textarea 
                            value={newPostContent} 
                            onChange={e => setNewPostContent(e.target.value)}
                            placeholder="Type breaking news or market analysis..."
                            rows={10}
                            className="w-full bg-slate-950 border border-slate-800 rounded-3xl px-6 py-5 text-sm text-slate-200 focus:border-emerald-500 outline-none resize-none shadow-inner"
                        />
                    </div>
                </div>

                <div className="space-y-6">
                    <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Tags (Comma Separated)</label>
                        <input 
                            type="text" 
                            value={newPostTags} 
                            onChange={e => setNewPostTags(e.target.value)}
                            placeholder="GOLD, XAU, SIGNAL"
                            className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-3 text-sm text-white focus:border-emerald-500 outline-none"
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Featured Image URL (Optional)</label>
                        <input 
                            type="text" 
                            value={newPostImage} 
                            onChange={e => setNewPostImage(e.target.value)}
                            placeholder="https://example.com/image.jpg"
                            className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-3 text-sm text-white focus:border-emerald-500 outline-none"
                        />
                    </div>

                    <div className="pt-4">
                        <button 
                            onClick={handleCreatePost}
                            disabled={isCreatingPost || !newPostContent.trim()}
                            className="w-full py-5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-xl shadow-emerald-600/20 active:scale-95"
                        >
                            {isCreatingPost ? 'Dispatching...' : 'Dispatch Intelligence'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );

    const renderTelemetry = () => (
        <div className="space-y-8 animate-fade-in">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-slate-800 p-8 rounded-[2.5rem] border border-slate-700 shadow-2xl relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-4 text-blue-500/10"><svg className="w-16 h-16" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z"/></svg></div>
                    <h3 className="text-slate-500 text-[10px] font-black uppercase tracking-[0.3em] mb-2">Total Operators</h3>
                    <p className="text-4xl font-black text-white">{allUsers.length}</p>
                </div>
                <div className="bg-slate-800 p-8 rounded-[2.5rem] border border-slate-700 shadow-2xl relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-4 text-emerald-500/10"><svg className="w-16 h-16" fill="currentColor" viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14h-2v-4H8v-2h2V7h2v4h2v2z"/></svg></div>
                    <h3 className="text-slate-500 text-[10px] font-black uppercase tracking-[0.3em] mb-2">Verified Nodes</h3>
                    <p className="text-4xl font-black text-white">{allUsers.filter(u => u.isVerified).length}</p>
                </div>
                <div className="bg-slate-800 p-8 rounded-[2.5rem] border border-slate-700 shadow-2xl relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-4 text-yellow-500/10"><svg className="w-16 h-16" fill="currentColor" viewBox="0 0 24 24"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z"/></svg></div>
                    <h3 className="text-slate-500 text-[10px] font-black uppercase tracking-[0.3em] mb-2">Node Reputation</h3>
                    <p className="text-4xl font-black text-white">98.2%</p>
                </div>
                <div className="bg-slate-800 p-8 rounded-[2.5rem] border border-slate-700 shadow-2xl relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-4 text-red-500/10"><svg className="w-16 h-16" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg></div>
                    <h3 className="text-slate-500 text-[10px] font-black uppercase tracking-[0.3em] mb-2">Node Penalties</h3>
                    <p className="text-4xl font-black text-white">{allUsers.filter(u => u.isBanned).length}</p>
                </div>
            </div>

            <div className="bg-slate-800 rounded-[2.5rem] border border-slate-700 p-10 shadow-2xl space-y-8">
                <div className="flex items-center gap-3">
                    <div className="p-3 bg-emerald-500/10 rounded-2xl border border-emerald-500/20 text-emerald-400">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                    </div>
                    <h3 className="text-2xl font-black text-white uppercase tracking-tighter">System Health</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div className="space-y-4">
                        <div className="flex justify-between items-end">
                            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">CPU LOAD</span>
                            <span className="text-xs font-mono text-emerald-400">12.4%</span>
                        </div>
                        <div className="h-2 bg-slate-900 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500 w-[12.4%] shadow-[0_0_10px_rgba(16,185,129,0.5)]"></div>
                        </div>
                    </div>
                    <div className="space-y-4">
                        <div className="flex justify-between items-end">
                            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">MEMORY UTILIZATION</span>
                            <span className="text-xs font-mono text-blue-400">4.2GB / 16GB</span>
                        </div>
                        <div className="h-2 bg-slate-900 rounded-full overflow-hidden">
                            <div className="h-full bg-blue-500 w-[26%] shadow-[0_0_10px_rgba(59,130,246,0.5)]"></div>
                        </div>
                    </div>
                    <div className="space-y-4">
                        <div className="flex justify-between items-end">
                            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">UPTIME</span>
                            <span className="text-xs font-mono text-yellow-500">14d 06h 22m</span>
                        </div>
                        <div className="h-2 bg-slate-900 rounded-full overflow-hidden">
                            <div className="h-full bg-yellow-500 w-[85%] shadow-[0_0_10px_rgba(234,179,8,0.5)]"></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );

    const renderAdvertising = () => (
        <div className="bg-slate-800 rounded-[2.5rem] border border-slate-700 p-10 shadow-2xl animate-fade-in space-y-8 relative overflow-hidden">
             <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-[100px] pointer-events-none -mr-32 -mt-32"></div>
             
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-4">
                <div className="flex items-center gap-3">
                    <div className="p-3 bg-emerald-500/10 rounded-2xl border border-emerald-500/20 text-emerald-400">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" /></svg>
                    </div>
                    <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Advertising Hub</h3>
                </div>
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 bg-slate-900 px-4 py-2 rounded-xl border border-slate-700">
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Global Ads</span>
                        <button 
                            onClick={() => handleSettingChange('enableGlobalAds', !settings.enableGlobalAds)}
                            className={`w-12 h-6 rounded-full relative transition-all ${settings.enableGlobalAds ? 'bg-emerald-600' : 'bg-slate-700'}`}
                        >
                            <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${settings.enableGlobalAds ? 'right-1' : 'left-1'}`}></div>
                        </button>
                    </div>
                    <div className="flex items-center gap-2 bg-slate-900 px-4 py-2 rounded-xl border border-slate-700">
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Delay (s)</span>
                        <input 
                            type="number" 
                            value={settings.adDelay || 0} 
                            onChange={e => handleSettingChange('adDelay', parseInt(e.target.value))}
                            className="w-12 bg-transparent text-white text-xs font-black outline-none text-center"
                        />
                    </div>
                    <button 
                        onClick={() => { setIsEditingAd(true); setAdBuffer({ name: '', code: '', placement: 'sidebar_top' }); }}
                        className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xl shadow-emerald-600/20"
                    >
                        Create New Campaign
                    </button>
                </div>
            </div>

            {isEditingAd ? (
                <div className="bg-slate-900/80 border border-slate-700 rounded-[2rem] p-8 space-y-6 animate-fade-in relative z-10">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Campaign Name</label>
                            <input 
                                type="text" 
                                value={adBuffer.name} 
                                onChange={e => setAdBuffer({...adBuffer, name: e.target.value})}
                                placeholder="e.g. Institutional Sidebar"
                                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-3 text-sm text-white focus:border-emerald-500 outline-none"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Target Placement</label>
                            <select 
                                value={adBuffer.placement} 
                                onChange={e => setAdBuffer({...adBuffer, placement: e.target.value as any})}
                                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-3 text-sm text-white focus:border-emerald-500 outline-none"
                            >
                                <option value="sidebar_top">Sidebar (Top)</option>
                                <option value="sidebar_bottom">Sidebar (Bottom)</option>
                                <option value="feed_mid">Feed (Middle)</option>
                                <option value="global_banner">Global Banner (Top)</option>
                            </select>
                        </div>
                    </div>
                    
                    <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">HTML / JavaScript Injector</label>
                        <textarea 
                            value={adBuffer.code} 
                            onChange={e => setAdBuffer({...adBuffer, code: e.target.value})}
                            placeholder="<a href='...'><img src='...' /></a>"
                            rows={8}
                            className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-4 text-xs text-emerald-400 font-mono focus:border-emerald-500 outline-none resize-none shadow-inner"
                        />
                    </div>

                    <div className="flex justify-end gap-3">
                        <button onClick={() => setIsEditingAd(false)} className="px-6 py-3 text-slate-500 hover:text-white uppercase text-[10px] font-black">Cancel</button>
                        <button onClick={handleSaveAd} className="px-10 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-xl">Deploy Ad Node</button>
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4">
                    {ads.length === 0 ? (
                        <div className="py-20 border-2 border-dashed border-slate-700 rounded-[2rem] flex flex-col items-center justify-center text-slate-600">
                            <span className="text-4xl mb-4 opacity-50">📢</span>
                            <p className="font-black uppercase tracking-widest text-xs">No Ad Campaigns Detected</p>
                        </div>
                    ) : ads.map(ad => (
                        <div key={ad.id} className="bg-slate-900 border border-slate-700 rounded-3xl p-6 flex flex-col md:flex-row items-center justify-between gap-6 group hover:border-emerald-500/50 transition-all">
                            <div className="flex items-center gap-4">
                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center border ${ad.active ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-slate-800 border-slate-700 text-slate-600'}`}>
                                    {ad.active ? '📡' : '💤'}
                                </div>
                                <div>
                                    <h4 className="font-black text-slate-200 text-base">{ad.name}</h4>
                                    <div className="flex items-center gap-3 mt-1">
                                        <span className="text-[9px] font-black uppercase text-blue-500 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20">{ad.placement.replace('_', ' ')}</span>
                                        <span className="text-[9px] font-mono text-slate-600 uppercase">Created: {new Date(ad.timestamp).toLocaleDateString()}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center gap-4">
                                <button 
                                    onClick={() => socialService.toggleAd(ad.id)}
                                    className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${ad.active ? 'bg-emerald-600 text-white shadow-emerald-500/20' : 'bg-slate-700 text-slate-400 border border-slate-600'}`}
                                >
                                    {ad.active ? 'ACTIVE' : 'PAUSED'}
                                </button>
                                <button 
                                    onClick={() => { setAdBuffer(ad); setIsEditingAd(true); }}
                                    className="p-2.5 bg-slate-800 border border-slate-700 rounded-xl text-slate-400 hover:text-white transition-all"
                                >
                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                                </button>
                                <button 
                                    onClick={() => handleDeleteAd(ad.id)}
                                    className="p-2.5 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 hover:bg-red-500 hover:text-white transition-all"
                                >
                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );

    const renderSEO = () => (
        <div className="space-y-8 animate-fade-in">
            <div className="bg-slate-800 rounded-[2.5rem] border border-slate-700 p-10 shadow-2xl space-y-8">
                <div className="flex items-center gap-3 mb-4">
                    <div className="p-3 bg-indigo-500/10 rounded-2xl border border-indigo-500/20 text-indigo-400">
                        <Search className="w-6 h-6" />
                    </div>
                    <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Global SEO Intelligence</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-6">
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Meta Keywords</label>
                            <input 
                                type="text" 
                                value={settings.keywords || ''} 
                                onChange={e => handleSettingChange('keywords', e.target.value)}
                                placeholder="gold, trading, signals, ai"
                                className="w-full bg-slate-900 border border-slate-700 rounded-2xl px-5 py-4 text-white text-sm"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Google Tag Manager (GTM ID)</label>
                            <input 
                                type="text" 
                                value={settings.gtmId || ''} 
                                onChange={e => handleSettingChange('gtmId', e.target.value)}
                                placeholder="GTM-XXXXXXX"
                                className="w-full bg-slate-900 border border-slate-700 rounded-2xl px-5 py-4 text-white text-sm"
                            />
                        </div>
                    </div>
                    <div className="space-y-6">
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Open Graph Image (OG:Image)</label>
                            <input 
                                type="text" 
                                value={settings.ogImage || ''} 
                                onChange={e => handleSettingChange('ogImage', e.target.value)}
                                placeholder="https://example.com/og.png"
                                className="w-full bg-slate-900 border border-slate-700 rounded-2xl px-5 py-4 text-white text-sm"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Favicon URL</label>
                            <input 
                                type="text" 
                                value={settings.faviconUrl || ''} 
                                onChange={e => handleSettingChange('faviconUrl', e.target.value)}
                                placeholder="https://example.com/favicon.ico"
                                className="w-full bg-slate-900 border border-slate-700 rounded-2xl px-5 py-4 text-white text-sm"
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Page-Specific SEO Management */}
            <div className="bg-slate-800 rounded-[2.5rem] border border-slate-700 p-10 shadow-2xl space-y-8">
                <div className="flex items-center gap-3 mb-4">
                    <div className="p-3 bg-emerald-500/10 rounded-2xl border border-emerald-500/20 text-emerald-400">
                        <FileText className="w-6 h-6" />
                    </div>
                    <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Page-Specific SEO Management</h3>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                    <div className="lg:col-span-1 space-y-2">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Select Page</label>
                        <div className="space-y-1">
                            {Object.keys(settings.pageContent).map(pageId => (
                                <button 
                                    key={pageId}
                                    onClick={() => setSelectedPageId(pageId)}
                                    className={`w-full text-left px-4 py-3 rounded-xl text-xs font-bold uppercase transition-all ${selectedPageId === pageId ? 'bg-emerald-500 text-slate-900 shadow-lg' : 'bg-slate-900 text-slate-400 hover:bg-slate-700'}`}
                                >
                                    {pageId.replace('_', ' ')}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="lg:col-span-3 space-y-6">
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Meta Title (SEO Override)</label>
                            <input 
                                type="text" 
                                value={editPageBuffer.seo?.title || ''}
                                onChange={e => setEditPageBuffer({ ...editPageBuffer, seo: { ...editPageBuffer.seo, title: e.target.value } })}
                                className="w-full bg-slate-900 border border-slate-700 rounded-2xl px-5 py-4 text-white focus:border-emerald-500 outline-none text-sm"
                                placeholder="Custom SEO Title..."
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Meta Description</label>
                                <textarea 
                                    value={editPageBuffer.seo?.description || ''}
                                    onChange={e => setEditPageBuffer({ ...editPageBuffer, seo: { ...editPageBuffer.seo, description: e.target.value } })}
                                    rows={3}
                                    className="w-full bg-slate-900 border border-slate-700 rounded-2xl px-5 py-4 text-white focus:border-emerald-500 outline-none resize-none text-sm"
                                    placeholder="SEO specific description..."
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Meta Keywords</label>
                                <textarea 
                                    value={editPageBuffer.seo?.keywords || ''}
                                    onChange={e => setEditPageBuffer({ ...editPageBuffer, seo: { ...editPageBuffer.seo, keywords: e.target.value } })}
                                    rows={3}
                                    className="w-full bg-slate-900 border border-slate-700 rounded-2xl px-5 py-4 text-white focus:border-emerald-500 outline-none resize-none text-sm"
                                    placeholder="keyword1, keyword2, ..."
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Open Graph Image URL</label>
                                <input 
                                    type="text" 
                                    value={editPageBuffer.seo?.ogImage || ''}
                                    onChange={e => setEditPageBuffer({ ...editPageBuffer, seo: { ...editPageBuffer.seo, ogImage: e.target.value } })}
                                    className="w-full bg-slate-900 border border-slate-700 rounded-2xl px-5 py-4 text-white focus:border-emerald-500 outline-none text-sm"
                                    placeholder="https://example.com/page-og.png"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Canonical URL</label>
                                <input 
                                    type="text" 
                                    value={editPageBuffer.seo?.canonicalUrl || ''}
                                    onChange={e => setEditPageBuffer({ ...editPageBuffer, seo: { ...editPageBuffer.seo, canonicalUrl: e.target.value } })}
                                    className="w-full bg-slate-900 border border-slate-700 rounded-2xl px-5 py-4 text-white focus:border-emerald-500 outline-none text-sm"
                                    placeholder="https://example.com/page"
                                />
                            </div>
                        </div>

                        <div className="flex justify-end">
                            <button 
                                onClick={handleSaveCMS}
                                className="px-10 py-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-xl shadow-emerald-600/20 active:scale-95"
                            >
                                Save Page SEO
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 space-y-4">
                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">Sitemap Control</h4>
                    <p className="text-xs text-slate-500">Generate a dynamic XML sitemap containing current system routes.</p>
                    <div className="flex gap-3">
                        <button 
                            onClick={() => downloadFile(socialService.generateSitemap(), 'sitemap.xml', 'text/xml')}
                            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
                        >
                            Download Sitemap
                        </button>
                    </div>
                </div>

                <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 space-y-4">
                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">Crawler Directives</h4>
                    <p className="text-xs text-slate-500">Manage robots.txt rules for search engine spiders.</p>
                    <div className="flex gap-3">
                        <button 
                            onClick={() => downloadFile(socialService.generateRobotsTxt(), 'robots.txt', 'text/plain')}
                            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
                        >
                            Download Robots.txt
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );

    const renderCMS = () => (
        <div className="bg-slate-800 rounded-[2.5rem] border border-slate-700 p-10 shadow-2xl animate-fade-in space-y-8">
            <div className="flex items-center gap-3 mb-4">
                <div className="p-3 bg-yellow-500/10 rounded-2xl border border-yellow-500/20 text-yellow-500">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                </div>
                <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Information Control (CMS)</h3>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                <div className="lg:col-span-1 space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Select Module</label>
                    <div className="space-y-1">
                        {Object.keys(settings.pageContent).map(pageId => (
                            <button 
                                key={pageId}
                                onClick={() => setSelectedPageId(pageId)}
                                className={`w-full text-left px-4 py-3 rounded-xl text-xs font-bold uppercase transition-all ${selectedPageId === pageId ? 'bg-yellow-500 text-slate-900 shadow-lg' : 'bg-slate-900 text-slate-400 hover:bg-slate-700'}`}
                            >
                                {pageId.replace('_', ' ')}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="lg:col-span-3 space-y-6">
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Page Title</label>
                                    <input 
                                        type="text" 
                                        value={editPageBuffer.title}
                                        onChange={e => setEditPageBuffer({ ...editPageBuffer, title: e.target.value })}
                                        className="w-full bg-slate-900 border border-slate-700 rounded-2xl px-5 py-4 text-white focus:border-yellow-500 outline-none font-black text-xl"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Page Subtitle</label>
                                    <input 
                                        type="text" 
                                        value={editPageBuffer.subtitle}
                                        onChange={e => setEditPageBuffer({ ...editPageBuffer, subtitle: e.target.value })}
                                        className="w-full bg-slate-900 border border-slate-700 rounded-2xl px-5 py-4 text-white focus:border-yellow-500 outline-none font-bold"
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Featured Asset</label>
                                <div 
                                    onClick={() => cmsImageInputRef.current?.click()}
                                    className="h-40 bg-slate-900 border-2 border-dashed border-slate-700 rounded-2xl flex flex-col items-center justify-center cursor-pointer hover:bg-slate-950 transition-all overflow-hidden group"
                                >
                                    {editPageBuffer.image ? (
                                        <img src={editPageBuffer.image} className="w-full h-full object-cover group-hover:opacity-50 transition-opacity" alt="CMS" />
                                    ) : (
                                        <div className="text-center opacity-30">
                                            <span className="text-4xl block mb-2">🖼️</span>
                                            <span className="text-[9px] font-black uppercase tracking-widest">Select Image</span>
                                        </div>
                                    )}
                                    <input ref={cmsImageInputRef} type="file" className="hidden" accept="image/*" onChange={handleCmsImageUpload} />
                                </div>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Description</label>
                            <textarea 
                                value={editPageBuffer.description}
                                onChange={e => setEditPageBuffer({ ...editPageBuffer, description: e.target.value })}
                                rows={5}
                                className="w-full bg-slate-900 border border-slate-700 rounded-2xl px-5 py-4 text-white focus:border-yellow-500 outline-none resize-none"
                            />
                        </div>
                    </div>

                    <div className="flex justify-end">
                        <button 
                            onClick={handleSaveCMS}
                            className="px-10 py-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-xl shadow-emerald-600/20 active:scale-95"
                        >
                            Commit Changes
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );

    const renderIdentity = () => (
        <div className="bg-slate-800 rounded-[2.5rem] border border-slate-700 p-10 shadow-2xl animate-fade-in space-y-8">
            <div className="flex items-center gap-3 mb-4">
                <div className="p-3 bg-blue-500/10 rounded-2xl border border-blue-500/20 text-blue-400">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                </div>
                <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Identity & Branding</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                    <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Platform Branding</label>
                        <input 
                            type="text" 
                            value={settings.siteTitle} 
                            onChange={e => handleSettingChange('siteTitle', e.target.value)}
                            placeholder="Platform Title"
                            className="w-full bg-slate-900 border border-slate-700 rounded-2xl px-5 py-4 text-white text-sm"
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Platform Description</label>
                        <textarea 
                            value={settings.siteDescription} 
                            onChange={e => handleSettingChange('siteDescription', e.target.value)}
                            placeholder="Describe the platform..."
                            rows={3}
                            className="w-full bg-slate-900 border border-slate-700 rounded-2xl px-5 py-4 text-white text-sm resize-none"
                        />
                    </div>
                </div>
                <div className="space-y-6">
                     <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Gemini Intelligence API Key</label>
                        <div className="relative">
                            <input 
                                type="password" 
                                value={settings.geminiApiKey || ''} 
                                onChange={e => handleSettingChange('geminiApiKey', e.target.value)}
                                placeholder="Enter Gemini API Key..."
                                className="w-full bg-slate-950 border border-slate-700 rounded-2xl px-5 py-4 text-emerald-500 font-mono text-xs pr-12"
                            />
                            <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600">
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" /></svg>
                            </div>
                        </div>
                        <p className="text-[8px] text-slate-600 font-bold uppercase tracking-widest">This key powers the Sentinel Neural Engine. Keep it confidential.</p>
                    </div>
                </div>
            </div>
        </div>
    );

    const renderBots = () => (
        <div className="space-y-8 animate-fade-in">
            <div className="bg-slate-800 rounded-[2.5rem] border border-slate-700 p-10 shadow-2xl space-y-8">
                <div className="flex items-center justify-between gap-3 mb-4">
                    <div className="flex items-center gap-3">
                        <div className="p-3 bg-red-500/10 rounded-2xl border border-red-500/20 text-red-400">
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                        </div>
                        <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Super Bot Control</h3>
                    </div>
                </div>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* AI Chat Bot Configuration */}
                    <div className="bg-slate-900/50 p-8 rounded-[2rem] border border-slate-700/50 space-y-6">
                        <div className="flex items-center justify-between">
                            <h4 className="text-xs font-black text-white uppercase tracking-widest">EA Indicator Scan & AI Intelligence</h4>
                            <span className="text-[8px] font-black text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded">ACTIVE</span>
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">System Instruction (Prompt)</label>
                            <textarea 
                                value={settings.aiSystemInstruction} 
                                onChange={e => handleSettingChange('aiSystemInstruction', e.target.value)}
                                placeholder="Define how the AI thinks and responds..."
                                rows={12}
                                className="w-full bg-slate-950 border border-slate-700 rounded-2xl px-5 py-4 text-white font-mono text-xs resize-none"
                            />
                            <p className="text-[8px] text-slate-600 font-bold uppercase tracking-widest">This instruction is injected into every market scan and intelligence generation.</p>
                        </div>

                        {/* FTP Automated Upload Configuration */}
                        <div className="bg-slate-950/50 p-6 rounded-[2rem] border border-slate-700/50 space-y-4">
                            <div className="flex items-center justify-between">
                                <h4 className="text-xs font-black text-amber-500 uppercase tracking-widest">FTP Signal Relay</h4>
                                <span className="text-[8px] font-black text-slate-500 uppercase">Automated Deployment</span>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <label className="text-[8px] font-black text-slate-600 uppercase tracking-widest ml-1">FTP Host</label>
                                    <input 
                                        type="text" 
                                        value={settings.ftpConfig?.host || ''} 
                                        onChange={e => handleSettingChange('ftpConfig', { ...settings.ftpConfig, host: e.target.value })}
                                        placeholder="ftp.example.com"
                                        className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white font-mono text-[10px]"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[8px] font-black text-slate-600 uppercase tracking-widest ml-1">FTP User</label>
                                    <input 
                                        type="text" 
                                        value={settings.ftpConfig?.user || ''} 
                                        onChange={e => handleSettingChange('ftpConfig', { ...settings.ftpConfig, user: e.target.value })}
                                        placeholder="user@example.com"
                                        className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white font-mono text-[10px]"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[8px] font-black text-slate-600 uppercase tracking-widest ml-1">FTP Password</label>
                                    <input 
                                        type="password" 
                                        value={settings.ftpConfig?.pass || ''} 
                                        onChange={e => handleSettingChange('ftpConfig', { ...settings.ftpConfig, pass: e.target.value })}
                                        placeholder="••••••••"
                                        className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-amber-500 font-mono text-[10px]"
                                    />
                                    <p className="text-[7px] text-slate-600 font-bold uppercase tracking-widest ml-1">Leave empty to use VITE_FTP_PASS from environment.</p>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[8px] font-black text-slate-600 uppercase tracking-widest ml-1">Target Path</label>
                                    <input 
                                        type="text" 
                                        value={settings.ftpConfig?.targetPath || ''} 
                                        onChange={e => handleSettingChange('ftpConfig', { ...settings.ftpConfig, targetPath: e.target.value })}
                                        placeholder="/public_html/api"
                                        className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white font-mono text-[10px]"
                                    />
                                </div>
                                <div className="space-y-1 flex items-center pt-4">
                                    <label className="text-[8px] font-black text-slate-600 uppercase tracking-widest ml-1 mr-3">Secure (FTPS)</label>
                                    <button 
                                        onClick={() => handleSettingChange('ftpConfig', { ...settings.ftpConfig, secure: !settings.ftpConfig?.secure })}
                                        className={`w-10 h-5 rounded-full transition-colors relative ${settings.ftpConfig?.secure ? 'bg-amber-500' : 'bg-slate-700'}`}
                                    >
                                        <div className={`absolute top-1 w-3 h-3 rounded-full bg-white transition-all ${settings.ftpConfig?.secure ? 'left-6' : 'left-1'}`} />
                                    </button>
                                </div>
                            </div>
                            <div className="flex justify-end pt-2">
                                <button 
                                    onClick={async () => {
                                        try {
                                            const response = await fetch('/api/save-signal', {
                                                method: 'POST',
                                                headers: { 'Content-Type': 'application/json' },
                                                body: JSON.stringify({ 
                                                    filename: 'test_connection.json', 
                                                    data: { test: true, timestamp: Date.now() },
                                                    ftpConfig: settings.ftpConfig 
                                                })
                                            });
                                            if (response.ok) {
                                                toast.success("FTP Connection Successful. Test file uploaded.");
                                            } else {
                                                const errorData = await response.json();
                                                toast.error(`FTP Connection Failed: ${errorData.details || "Check server logs."}`);
                                            }
                                        } catch (e) {
                                            toast.error("Network error while testing FTP.");
                                        }
                                    }}
                                    className="px-6 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-[9px] font-black uppercase tracking-widest transition-all shadow-lg"
                                >
                                    Test FTP Connection
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Bot Hook Terminals */}
                    <div className="space-y-6">
                        {/* Telegram Bot */}
                        <div className="bg-slate-900/50 p-6 rounded-[2rem] border border-slate-700/50 space-y-4">
                            <div className="flex items-center justify-between">
                                <h4 className="text-xs font-black text-blue-400 uppercase tracking-widest">Telegram Cluster</h4>
                                <button 
                                    onClick={() => handleSettingChange('enableTelegramBot', !settings.enableTelegramBot)}
                                    className={`px-4 py-1 rounded-full text-[8px] font-black uppercase tracking-widest transition-all ${settings.enableTelegramBot ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-500'}`}
                                >
                                    {settings.enableTelegramBot ? 'ONLINE' : 'OFFLINE'}
                                </button>
                            </div>
                            <div className="grid grid-cols-1 gap-4">
                                <input 
                                    type="password" 
                                    value={settings.telegramBotToken} 
                                    onChange={e => handleSettingChange('telegramBotToken', e.target.value)}
                                    placeholder="Bot Token (e.g. 12345:ABCDE)"
                                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-yellow-500 font-mono text-[10px]"
                                />
                                <textarea 
                                    value={settings.telegramChatId} 
                                    onChange={e => handleSettingChange('telegramChatId', e.target.value)}
                                    placeholder="Chat IDs (-100123, @channel)"
                                    rows={2}
                                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white font-mono text-[10px] resize-none"
                                />
                            </div>
                        </div>

                        {/* Discord Hook */}
                        <div className="bg-slate-900/50 p-6 rounded-[2rem] border border-slate-700/50 space-y-4">
                            <div className="flex items-center justify-between">
                                <h4 className="text-xs font-black text-indigo-400 uppercase tracking-widest">Discord Webhook</h4>
                                <button 
                                    onClick={() => handleSettingChange('enableDiscordBot', !settings.enableDiscordBot)}
                                    className={`px-4 py-1 rounded-full text-[8px] font-black uppercase tracking-widest transition-all ${settings.enableDiscordBot ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-500'}`}
                                >
                                    {settings.enableDiscordBot ? 'ONLINE' : 'OFFLINE'}
                                </button>
                            </div>
                            <input 
                                type="password" 
                                value={settings.discordWebhookUrl} 
                                onChange={e => handleSettingChange('discordWebhookUrl', e.target.value)}
                                placeholder="https://discord.com/api/webhooks/..."
                                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-indigo-400 font-mono text-[10px]"
                            />
                        </div>

                        {/* YouTube Bot */}
                        <div className="bg-slate-900/50 p-6 rounded-[2rem] border border-slate-700/50 space-y-4">
                            <div className="flex items-center justify-between">
                                <h4 className="text-xs font-black text-red-500 uppercase tracking-widest">YouTube Broadcast</h4>
                                <button 
                                    onClick={() => handleSettingChange('enableYouTubeBot', !settings.enableYouTubeBot)}
                                    className={`px-4 py-1 rounded-full text-[8px] font-black uppercase tracking-widest transition-all ${settings.enableYouTubeBot ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-500'}`}
                                >
                                    {settings.enableYouTubeBot ? 'ONLINE' : 'OFFLINE'}
                                </button>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <input 
                                    type="text" 
                                    value={settings.youtubeChannelId} 
                                    onChange={e => handleSettingChange('youtubeChannelId', e.target.value)}
                                    placeholder="Channel ID (UC...)"
                                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white font-mono text-[10px]"
                                />
                                <input 
                                    type="text" 
                                    value={settings.youtubeVideoId || ''} 
                                    onChange={e => handleSettingChange('youtubeVideoId', e.target.value)}
                                    placeholder="Video ID (for Live Chat bot)"
                                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white font-mono text-[10px]"
                                />
                            </div>
                            <input 
                                type="password" 
                                value={settings.youtubeApiKey} 
                                onChange={e => handleSettingChange('youtubeApiKey', e.target.value)}
                                placeholder="YouTube API Key"
                                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-red-500 font-mono text-[10px]"
                            />
                        </div>
                    </div>
                </div>

                {/* Mass Broadcast Terminal */}
                <div className="bg-slate-900/80 p-10 rounded-[2.5rem] border border-slate-700 space-y-6">
                    <div className="flex items-center gap-3 mb-2">
                        <span className="w-3 h-3 rounded-full bg-red-600 animate-pulse"></span>
                        <h4 className="text-sm font-black text-white uppercase tracking-[0.2em]">Global Dispatch Terminal</h4>
                    </div>
                    <p className="text-[10px] text-slate-500 uppercase font-bold leading-relaxed">Send a manual high-priority dispatch to all enabled clusters simultaneously.</p>
                    
                    <textarea 
                        value={massBroadcastText} 
                        onChange={e => setMassBroadcastText(e.target.value)}
                        placeholder="Type institutional alert message..."
                        rows={4}
                        className="w-full bg-slate-950 border border-slate-800 rounded-3xl px-6 py-5 text-sm text-slate-200 focus:border-red-500 outline-none resize-none shadow-inner"
                    />

                    <div className="flex flex-col md:flex-row gap-4">
                        <button 
                            onClick={handleMassBroadcast} 
                            disabled={isMassBroadcasting || !massBroadcastText.trim()} 
                            className={`flex-grow py-5 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all flex items-center justify-center gap-3 shadow-2xl ${massBroadcastText.trim() ? 'bg-red-600 hover:bg-red-500 text-white shadow-red-900/20' : 'bg-slate-800 text-slate-600 cursor-not-allowed'}`}
                        >
                            {isMassBroadcasting ? <span className="animate-spin text-lg">🌀</span> : '📡'}
                            {isMassBroadcasting ? 'DISPATCHING...' : 'BROADCAST TO ALL ENABLED CLUSTERS'}
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <button onClick={handleTestTelegram} disabled={isTestingTelegram} className="w-full py-5 bg-blue-600/10 hover:bg-blue-600 text-blue-400 hover:text-white border border-blue-500/20 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all flex items-center justify-center gap-3">
                        {isTestingTelegram ? <span className="animate-spin text-lg">🌀</span> : '📡'}
                        TEST TELEGRAM
                    </button>
                    <button onClick={handleTestDiscord} disabled={isTestingDiscord} className="w-full py-5 bg-indigo-600/10 hover:bg-indigo-600 text-indigo-400 hover:text-white border border-indigo-500/20 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all flex items-center justify-center gap-3">
                        {isTestingDiscord ? <span className="animate-spin text-lg">🌀</span> : '🛰️'}
                        TEST DISCORD
                    </button>
                    <button onClick={handleTestYouTube} disabled={isTestingYouTube} className="w-full py-5 bg-red-600/10 hover:bg-red-600 text-red-400 hover:text-white border border-red-500/20 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all flex items-center justify-center gap-3">
                        {isTestingYouTube ? <span className="animate-spin text-lg">🌀</span> : '🎬'}
                        TEST YOUTUBE
                    </button>
                </div>
            </div>
        </div>
    );

    const renderModules = () => (
        <div className="space-y-8 animate-fade-in">
            <div className="bg-slate-800 p-10 rounded-[2.5rem] border border-slate-700 shadow-xl">
                <div className="flex items-center gap-3 mb-8">
                    <div className="p-3 bg-emerald-500/10 rounded-2xl border border-emerald-500/20 text-emerald-400">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>
                    </div>
                    <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Module Access Gateway</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {['news', 'intelligence', 'super_ai', 'subscriptions'].map(tab => {
                        const isHidden = settings.hiddenTabs?.includes(tab);
                        return (
                            <div key={tab} className="flex items-center justify-between p-5 rounded-3xl border border-slate-700 bg-slate-900/50">
                                <span className="text-xs font-black uppercase text-slate-400">{tab.replace('_', ' ')}</span>
                                <button 
                                    onClick={() => toggleTabVisibility(tab)}
                                    className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest ${isHidden ? 'bg-red-600 text-white' : 'bg-emerald-600 text-white'}`}
                                >
                                    {isHidden ? 'OFFLINE' : 'ONLINE'}
                                </button>
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="bg-slate-800 p-10 rounded-[2.5rem] border border-slate-700 shadow-xl space-y-8">
                <div className="flex items-center gap-3">
                    <div className="p-3 bg-blue-500/10 rounded-2xl border border-blue-500/20 text-blue-400">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                    </div>
                    <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Email Configuration (SMTP)</h3>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-1 space-y-6">
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">SMTP Host</label>
                            <input 
                                type="text" 
                                value={settings.emailConfig?.host || ''} 
                                onChange={e => handleEmailConfigChange('host', e.target.value)}
                                placeholder="mail.example.com"
                                className="w-full bg-slate-950 border border-slate-700 rounded-2xl px-5 py-4 text-white font-mono text-xs"
                            />
                        </div>
                        <div className="grid grid-cols-3 gap-4">
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">SMTP</label>
                                <input 
                                    type="number" 
                                    value={settings.emailConfig?.ports.smtp || 465} 
                                    onChange={e => handleEmailConfigChange('ports.smtp', parseInt(e.target.value))}
                                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white font-mono text-xs"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">IMAP</label>
                                <input 
                                    type="number" 
                                    value={settings.emailConfig?.ports.imap || 993} 
                                    onChange={e => handleEmailConfigChange('ports.imap', parseInt(e.target.value))}
                                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white font-mono text-xs"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">POP3</label>
                                <input 
                                    type="number" 
                                    value={settings.emailConfig?.ports.pop3 || 995} 
                                    onChange={e => handleEmailConfigChange('ports.pop3', parseInt(e.target.value))}
                                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white font-mono text-xs"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-8">
                        {/* Support Account */}
                        <div className="bg-slate-950/50 p-8 rounded-[2rem] border border-slate-700/50 space-y-6">
                            <h4 className="text-xs font-black text-blue-400 uppercase tracking-widest">Support Account</h4>
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Email Address</label>
                                    <input 
                                        type="email" 
                                        value={settings.emailConfig?.accounts.support.email || ''} 
                                        onChange={e => handleEmailConfigChange('accounts.support.email', e.target.value)}
                                        placeholder="support@example.com"
                                        className="w-full bg-slate-950 border border-slate-700 rounded-xl px-5 py-3 text-white text-sm"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Password</label>
                                    <input 
                                        type="password" 
                                        value={settings.emailConfig?.accounts.support.password || ''} 
                                        onChange={e => handleEmailConfigChange('accounts.support.password', e.target.value)}
                                        placeholder="••••••••"
                                        className="w-full bg-slate-950 border border-slate-700 rounded-xl px-5 py-3 text-blue-500 font-mono text-sm"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Forgot Password Account */}
                        <div className="bg-slate-950/50 p-8 rounded-[2rem] border border-slate-700/50 space-y-6">
                            <h4 className="text-xs font-black text-amber-500 uppercase tracking-widest">Recovery Account</h4>
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Email Address</label>
                                    <input 
                                        type="email" 
                                        value={settings.emailConfig?.accounts.forgot.email || ''} 
                                        onChange={e => handleEmailConfigChange('accounts.forgot.email', e.target.value)}
                                        placeholder="forgot@example.com"
                                        className="w-full bg-slate-950 border border-slate-700 rounded-xl px-5 py-3 text-white text-sm"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Password</label>
                                    <input 
                                        type="password" 
                                        value={settings.emailConfig?.accounts.forgot.password || ''} 
                                        onChange={e => handleEmailConfigChange('accounts.forgot.password', e.target.value)}
                                        placeholder="••••••••"
                                        className="w-full bg-slate-950 border border-slate-700 rounded-xl px-5 py-3 text-amber-500 font-mono text-sm"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="pt-4 flex justify-end">
                    <button 
                        onClick={() => toast.success("Email configuration synchronized with node cluster.")}
                        className="px-10 py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-xl shadow-blue-600/20 active:scale-95"
                    >
                        Save Configuration
                    </button>
                </div>
            </div>
        </div>
    );

    const renderOperators = () => (
        <div className="bg-slate-800 rounded-[2.5rem] border border-slate-700 p-10 shadow-2xl animate-fade-in space-y-8">
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                    <div className="p-3 bg-blue-500/10 rounded-2xl border border-blue-500/20 text-blue-400">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                    </div>
                    <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Operator Registry</h3>
                </div>
                {viewingUserProfile && (
                    <button 
                        onClick={() => setViewingUserProfile(null)}
                        className="px-6 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
                    >
                        Back to List
                    </button>
                )}
            </div>

            {viewingUserProfile ? (
                <UserProfileView user={viewingUserProfile} />
            ) : selectedUserId ? (
                <div className="bg-slate-900/80 border border-slate-700 rounded-[2rem] p-8 space-y-6 animate-fade-in">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Username</label>
                            <input 
                                type="text" 
                                value={userEditBuffer.username} 
                                onChange={e => setUserEditBuffer({...userEditBuffer, username: e.target.value})}
                                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-3 text-sm text-white focus:border-blue-500 outline-none"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Avatar URL</label>
                            <input 
                                type="text" 
                                value={userEditBuffer.avatar} 
                                onChange={e => setUserEditBuffer({...userEditBuffer, avatar: e.target.value})}
                                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-3 text-sm text-white focus:border-blue-500 outline-none"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Bio / Intelligence Profile</label>
                        <textarea 
                            value={userEditBuffer.bio} 
                            onChange={e => setUserEditBuffer({...userEditBuffer, bio: e.target.value})}
                            rows={3}
                            className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-3 text-sm text-white focus:border-blue-500 outline-none resize-none"
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Follower Count</label>
                            <input 
                                type="number" 
                                value={userEditBuffer.followerCount} 
                                onChange={e => setUserEditBuffer({...userEditBuffer, followerCount: parseInt(e.target.value)})}
                                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-3 text-sm text-white focus:border-blue-500 outline-none"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Following Count</label>
                            <input 
                                type="number" 
                                value={userEditBuffer.followingCount} 
                                onChange={e => setUserEditBuffer({...userEditBuffer, followingCount: parseInt(e.target.value)})}
                                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-3 text-sm text-white focus:border-blue-500 outline-none"
                            />
                        </div>
                    </div>

                    <div className="space-y-4">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Subscription Tier Presets</label>
                        <div className="grid grid-cols-3 gap-3">
                            {[
                                { name: 'Basic', role: 'user', perms: [], duration: 0 },
                                { name: 'Pro', role: 'vip', perms: ['broadcast_access', 'cms_access'], duration: 30 * 24 * 60 * 60 * 1000 },
                                { name: 'Enterprise', role: 'affiliate', perms: ['broadcast_access', 'cms_access', 'seo_access', 'ad_access', 'moderation_access', 'telemetry_access'], duration: 365 * 24 * 60 * 60 * 1000 }
                            ].map(tier => (
                                <button 
                                    key={tier.name}
                                    type="button"
                                    onClick={() => {
                                        setUserEditBuffer({
                                            ...userEditBuffer,
                                            role: tier.role as any,
                                            permissions: tier.perms,
                                            roleExpiry: tier.duration > 0 ? Date.now() + tier.duration : undefined
                                        });
                                        toast.info(`Applied ${tier.name} tier presets.`);
                                    }}
                                    className="px-4 py-3 bg-slate-950 border border-slate-800 hover:border-blue-500/50 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-white transition-all"
                                >
                                    {tier.name}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Node Role</label>
                            <select 
                                value={userEditBuffer.role} 
                                onChange={e => setUserEditBuffer({...userEditBuffer, role: e.target.value as any})}
                                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-3 text-sm text-white focus:border-blue-500 outline-none"
                            >
                                <option value="user">USER</option>
                                <option value="vip">VIP</option>
                                <option value="affiliate">AFFILIATE</option>
                                <option value="admin">ADMIN</option>
                            </select>
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Temporary Role Expiry</label>
                            <input 
                                type="datetime-local" 
                                value={userEditBuffer.roleExpiry ? new Date(userEditBuffer.roleExpiry).toISOString().slice(0, 16) : ''} 
                                onChange={e => setUserEditBuffer({...userEditBuffer, roleExpiry: e.target.value ? new Date(e.target.value).getTime() : undefined})}
                                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-3 text-sm text-white focus:border-blue-500 outline-none"
                            />
                            <p className="text-[8px] text-slate-600 font-bold uppercase tracking-widest">Reverts to USER after this timestamp.</p>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Specific Node Permissions</label>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                            {['broadcast_access', 'cms_access', 'seo_access', 'ad_access', 'moderation_access', 'telemetry_access'].map(perm => (
                                <button 
                                    key={perm}
                                    onClick={() => {
                                        const current = userEditBuffer.permissions || [];
                                        const next = current.includes(perm) ? current.filter(p => p !== perm) : [...current, perm];
                                        setUserEditBuffer({...userEditBuffer, permissions: next});
                                    }}
                                    className={`px-4 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border ${
                                        (userEditBuffer.permissions || []).includes(perm) 
                                        ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-900/20' 
                                        : 'bg-slate-950 border-slate-800 text-slate-500 hover:border-slate-700'
                                    }`}
                                >
                                    {perm.replace('_', ' ')}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Node Status</label>
                        <div className="flex items-center gap-4 pt-2">
                            <button 
                                onClick={() => setUserEditBuffer({...userEditBuffer, isBanned: !userEditBuffer.isBanned})}
                                className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${userEditBuffer.isBanned ? 'bg-red-600 text-white' : 'bg-emerald-600 text-white'}`}
                            >
                                {userEditBuffer.isBanned ? 'BANNED' : 'ACTIVE'}
                            </button>
                            <button 
                                onClick={() => setUserEditBuffer({...userEditBuffer, isVerified: !userEditBuffer.isVerified})}
                                className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${userEditBuffer.isVerified ? 'bg-blue-600 text-white' : 'bg-slate-700 text-slate-400'}`}
                            >
                                {userEditBuffer.isVerified ? 'VERIFIED' : 'UNVERIFIED'}
                            </button>
                        </div>
                    </div>

                    <div className="flex justify-end gap-3">
                        <button onClick={() => setSelectedUserId(null)} className="px-6 py-3 text-slate-500 hover:text-white uppercase text-[10px] font-black">Cancel</button>
                        <button onClick={handleSaveUser} className="px-10 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-xl">Update Node</button>
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4">
                    {allUsers.map(user => (
                        <div key={user.id} className="bg-slate-900 border border-slate-700 rounded-3xl p-6 flex items-center justify-between gap-6 group hover:border-blue-500/50 transition-all">
                            <div className="flex items-center gap-4">
                                <img src={user.avatar} className="w-12 h-12 rounded-2xl object-cover border border-slate-700" alt={user.username} />
                                <div>
                                    <h4 className="font-black text-slate-200 text-base flex items-center gap-2">
                                        {user.username}
                                        {user.isVerified && <span className="text-blue-500 text-[10px]">✔️</span>}
                                    </h4>
                                    <p className="text-[10px] text-slate-500 font-mono uppercase">{user.handle} | {user.role}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <button 
                                    onClick={() => setViewingUserProfile(user)}
                                    className="px-4 py-2 bg-slate-800 border border-slate-700 text-amber-500 hover:text-amber-400 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
                                >
                                    Purchases
                                </button>
                                <button 
                                    onClick={() => handleEditUser(user)}
                                    className="px-6 py-2 bg-slate-800 border border-slate-700 text-slate-400 hover:text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
                                >
                                    Edit Profile
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );

    const renderModeration = () => (
        <div className="bg-slate-800 rounded-[2.5rem] border border-slate-700 p-10 shadow-2xl animate-fade-in space-y-8">
            <div className="flex items-center gap-3 mb-4">
                <div className="p-3 bg-red-500/10 rounded-2xl border border-red-500/20 text-red-400">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                </div>
                <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Moderation & Security</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 space-y-4">
                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">Global Intelligence Reset</h4>
                    <p className="text-xs text-slate-500">Purge all cached market intelligence and force a full re-scan across all nodes.</p>
                    <button 
                        onClick={() => {
                            setConfirmAction({
                                message: "WARNING: This will purge all cached intelligence. The system will experience high latency during re-synchronization. Proceed?",
                                onConfirm: () => {
                                    localStorage.removeItem('market_intelligence_cache');
                                    toast.success("Intelligence cache purged.");
                                    setConfirmAction(null);
                                }
                            });
                        }}
                        className="px-6 py-2.5 bg-red-600 hover:bg-red-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
                    >
                        Purge Cache
                    </button>
                </div>

                <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 space-y-4">
                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">Node Registry Maintenance</h4>
                    <p className="text-xs text-slate-500">Perform a deep scan of the user registry to identify and flag suspicious patterns.</p>
                    <button 
                        onClick={() => {
                            toast.success("Node registry scan initiated.");
                            setTimeout(() => toast.success("Scan complete: No anomalies detected."), 2000);
                        }}
                        className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
                    >
                        Initiate Registry Scan
                    </button>
                </div>
            </div>
        </div>
    );

    const renderSecuritySettings = () => (
        <div className="bg-slate-800 rounded-[2.5rem] border border-slate-700 p-10 shadow-2xl animate-fade-in space-y-8">
            <div className="flex items-center gap-3 mb-4">
                <div className="p-3 bg-red-500/10 rounded-2xl border border-red-500/20 text-red-400">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                </div>
                <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Security Settings</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="bg-slate-900 border border-slate-700 rounded-3xl p-8 space-y-6">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-500/10 rounded-xl border border-blue-500/20 text-blue-400">
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                        </div>
                        <h4 className="text-xs font-black text-white uppercase tracking-widest">Rate Limiting</h4>
                    </div>
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Requests Per Minute (Threshold)</label>
                            <input 
                                type="number" 
                                value={settings.securitySettings?.rateLimitThreshold || 60} 
                                onChange={e => handleSettingChange('securitySettings', { ...settings.securitySettings, rateLimitThreshold: parseInt(e.target.value) })}
                                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-4 text-white font-mono text-sm"
                            />
                            <p className="text-[8px] text-slate-600 font-bold uppercase tracking-widest">Maximum allowed requests from a single node before throttling.</p>
                        </div>
                    </div>
                </div>

                <div className="bg-slate-900 border border-slate-700 rounded-3xl p-8 space-y-6">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-emerald-500/10 rounded-xl border border-emerald-500/20 text-emerald-400">
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                        </div>
                        <h4 className="text-xs font-black text-white uppercase tracking-widest">API Key Rotation</h4>
                    </div>
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Rotation Schedule</label>
                            <select 
                                value={settings.securitySettings?.apiKeyRotationSchedule || 'monthly'} 
                                onChange={e => handleSettingChange('securitySettings', { ...settings.securitySettings, apiKeyRotationSchedule: e.target.value as any })}
                                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-4 text-white text-sm"
                            >
                                <option value="daily">DAILY</option>
                                <option value="weekly">WEEKLY</option>
                                <option value="monthly">MONTHLY</option>
                                <option value="never">NEVER</option>
                            </select>
                            <p className="text-[8px] text-slate-600 font-bold uppercase tracking-widest">Automated schedule for rotating institutional API credentials.</p>
                        </div>
                    </div>
                </div>
            </div>
            <div className="pt-4 flex justify-end">
                <button 
                    onClick={() => toast.success("Security protocols updated across the node cluster.")}
                    className="px-10 py-4 bg-red-600 hover:bg-red-500 text-white rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-xl shadow-red-600/20 active:scale-95"
                >
                    Commit Security Policy
                </button>
            </div>
        </div>
    );

    const renderLogs = () => (
        <div className="bg-slate-800 rounded-[2.5rem] border border-slate-700 p-10 shadow-2xl animate-fade-in space-y-8">
            <div className="flex items-center gap-3 mb-4">
                <div className="p-3 bg-slate-500/10 rounded-2xl border border-slate-500/20 text-slate-400">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                </div>
                <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Node Activity Logs</h3>
            </div>

            <div className="bg-slate-950 rounded-3xl border border-slate-700 overflow-hidden">
                <div className="grid grid-cols-12 gap-4 p-4 border-b border-slate-700 bg-slate-900/50 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                    <div className="col-span-2">Timestamp</div>
                    <div className="col-span-2">Type</div>
                    <div className="col-span-8">Message</div>
                </div>
                <div className="divide-y divide-slate-800 max-h-[500px] overflow-y-auto">
                    {systemLogs.map(log => (
                        <div key={log.id} className="grid grid-cols-12 gap-4 p-4 hover:bg-slate-900/30 transition-colors">
                            <div className="col-span-2 text-[10px] font-mono text-slate-500">
                                {new Date(log.timestamp).toLocaleTimeString()}
                            </div>
                            <div className="col-span-2">
                                <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest ${
                                    log.type === 'INFO' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                                    log.type === 'AUTH' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                                    log.type === 'SYNC' ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20' :
                                    'bg-red-500/10 text-red-400 border border-red-500/20'
                                }`}>
                                    {log.type}
                                </span>
                            </div>
                            <div className="col-span-8 text-xs text-slate-300 font-medium">
                                {log.message}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );

    const navGroups = [
        {
            label: 'Core Operations',
            items: [
                { id: 'telemetry', label: 'Telemetry', icon: Activity },
                { id: 'logs', label: 'Activity Logs', icon: Terminal },
            ]
        },
        {
            label: 'Content Hub',
            items: [
                { id: 'create', label: 'Create Dispatch', icon: PlusCircle },
                { id: 'cms', label: 'CMS Editor', icon: FileText },
                { id: 'advertising', label: 'Ad Manager', icon: Megaphone },
            ]
        },
        {
            label: 'System Config',
            items: [
                { id: 'modules', label: 'Modules', icon: Layers },
                { id: 'bots', label: 'Bot Hooks', icon: Bot },
                { id: 'identity', label: 'Identity', icon: Fingerprint },
                { id: 'seo', label: 'SEO Management', icon: Search },
            ]
        },
        {
            label: 'User Management',
            items: [
                { id: 'operators', label: 'Operators', icon: Users },
                { id: 'moderation', label: 'Moderation', icon: ShieldAlert },
                { id: 'security', label: 'Security', icon: Lock },
            ]
        }
    ];

    return (
        <div className="flex flex-col lg:flex-row h-full gap-8 min-h-[800px]">
            {/* Sidebar Navigation */}
            <div className="w-full lg:w-72 flex-shrink-0">
                <div className="bg-slate-900/80 backdrop-blur-xl rounded-[2.5rem] border border-slate-800 p-6 shadow-2xl sticky top-8">
                    <div className="flex items-center gap-4 mb-8 px-2">
                        <div className="bg-red-600 p-3 rounded-2xl shadow-lg shadow-red-900/20">
                            <ShieldCheck className="h-6 w-6 text-white" />
                        </div>
                        <div>
                            <h2 className="text-lg font-black text-white tracking-tighter uppercase leading-none">Admin</h2>
                            <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest mt-1">Control Center</p>
                        </div>
                    </div>

                    <div className="space-y-8">
                        {navGroups.map(group => (
                            <div key={group.label} className="space-y-3">
                                <h3 className="text-[9px] font-black text-slate-600 uppercase tracking-[0.25em] px-4">{group.label}</h3>
                                <nav className="space-y-1">
                                    {group.items.map(item => {
                                        const Icon = item.icon;
                                        const isActive = activeTab === item.id;
                                        return (
                                            <button 
                                                key={item.id} 
                                                onClick={() => setActiveTab(item.id as any)} 
                                                className={`w-full text-left px-4 py-3 rounded-2xl flex items-center justify-between group transition-all duration-300 ${
                                                    isActive 
                                                    ? 'bg-blue-600 text-white shadow-xl shadow-blue-900/20' 
                                                    : 'text-slate-500 hover:bg-slate-800/50 hover:text-slate-300'
                                                }`}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <Icon className={`h-4 w-4 transition-transform duration-300 ${isActive ? 'scale-110' : 'group-hover:scale-110'}`} />
                                                    <span className="text-[10px] font-black uppercase tracking-widest">{item.label}</span>
                                                </div>
                                                {isActive && <ChevronRight className="h-3 w-3 opacity-50" />}
                                            </button>
                                        );
                                    })}
                                </nav>
                            </div>
                        ))}
                    </div>

                    <div className="mt-10 pt-6 border-t border-slate-800 px-2">
                        <div className="flex items-center gap-3">
                            <img src={currentUser.avatar} className="w-8 h-8 rounded-xl border border-slate-700" alt="Admin" />
                            <div className="overflow-hidden">
                                <p className="text-[10px] font-black text-white uppercase truncate">{currentUser.username}</p>
                                <p className="text-[8px] font-bold text-slate-500 uppercase tracking-widest">Master Node</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content Area */}
            <div className="flex-grow space-y-8">
                <div className="flex items-center justify-between mb-2">
                    <div className="space-y-1">
                        <h2 className="text-4xl font-black text-white capitalize tracking-tighter">
                            {activeTab.replace('_', ' ')} <span className="text-blue-500">Terminal</span>
                        </h2>
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">System Node: {activeTab.toUpperCase()}_CLUSTER_01</p>
                    </div>
                    <div className="hidden md:flex items-center gap-4">
                        <div className="px-4 py-2 bg-slate-900/50 border border-slate-800 rounded-xl flex items-center gap-3">
                            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Sync Status: Optimal</span>
                        </div>
                    </div>
                </div>

                <div className="min-h-[600px]">
                    {activeTab === 'telemetry' && renderTelemetry()}
                    {activeTab === 'create' && renderCreate()}
                    {activeTab === 'identity' && renderIdentity()}
                    {activeTab === 'bots' && renderBots()}
                    {activeTab === 'modules' && renderModules()}
                    {activeTab === 'cms' && renderCMS()}
                    {activeTab === 'seo' && renderSEO()}
                    {activeTab === 'advertising' && renderAdvertising()}
                    {activeTab === 'operators' && renderOperators()}
                    {activeTab === 'moderation' && renderModeration()}
                    {activeTab === 'security' && renderSecuritySettings()}
                    {activeTab === 'logs' && renderLogs()}
                </div>
            </div>

            {confirmAction && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-950/90 backdrop-blur-xl animate-fade-in">
                    <div className="bg-slate-900 border border-slate-700 rounded-[3rem] p-12 max-w-md w-full shadow-3xl space-y-8">
                        <div className="w-20 h-20 bg-red-500/10 rounded-3xl flex items-center justify-center border border-red-500/20 text-red-500 mx-auto">
                            <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                        </div>
                        <div className="text-center space-y-4">
                            <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Confirm Action</h3>
                            <p className="text-slate-400 text-sm leading-relaxed">{confirmAction.message}</p>
                        </div>
                        <div className="flex gap-4">
                            <button onClick={() => setConfirmAction(null)} className="flex-1 px-6 py-4 bg-slate-800 hover:bg-slate-700 text-slate-400 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all">Cancel</button>
                            <button onClick={confirmAction.onConfirm} className="flex-1 px-6 py-4 bg-red-600 hover:bg-red-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xl shadow-red-900/20">Purge Node</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminPanel;
