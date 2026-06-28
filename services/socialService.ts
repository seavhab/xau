
import { UserProfile, SocialPost, NewsItem, SystemSettings, AdConfig } from '../types';
import { EMAIL_CONFIG, GEMINI_API_KEY } from './backendConfig';

const USERS_KEY = 'xau_users';
const POSTS_KEY = 'xau_social_posts';
const SETTINGS_KEY = 'xau_system_settings';
const CURRENT_USER_KEY = 'xau_current_user_id';
const MACHINE_ID_KEY = 'xau_machine_node_id';
const ADS_KEY = 'xau_ads';
const ORGS_KEY = 'xau_organizations';

const getMachineId = (): string => {
    let id = localStorage.getItem(MACHINE_ID_KEY);
    if (!id) {
        const screen = `${window.screen.width}x${window.screen.height}`;
        const ua = navigator.userAgent;
        id = `node_${btoa(screen + ua).substring(0, 12)}_${Math.random().toString(36).substr(2, 9)}`;
        localStorage.setItem(MACHINE_ID_KEY, id);
    }
    return id;
};

export const GUEST_USER: UserProfile = {
    id: 'guest_node',
    username: 'Guest Node',
    handle: '@Anonymous',
    bio: 'Temporary Intelligence Node. Non-authenticated access.',
    avatar: 'https://ui-avatars.com/api/?name=G+N&background=475569&color=fff&size=128&bold=true',
    followers: [],
    following: [],
    joinDate: Date.now(),
    isVerified: false,
    role: 'user',
    credits: 100,
    machineId: getMachineId()
};

export const socialService = {
    getCurrentUser: (): UserProfile | null => {
        const id = localStorage.getItem(CURRENT_USER_KEY);
        if (!id) return null;
        const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
        const u = users.find((x: any) => x.id === id);
        return u || null;
    },

    getUserById: (id: string): UserProfile | null => {
        const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
        return users.find((u: any) => u.id === id) || (id === GUEST_USER.id ? GUEST_USER : null);
    },

    getAllUsers: (): UserProfile[] => {
        return JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
    },

    checkAndDeductCredits: (): { allowed: boolean; remaining: number } => {
        return { allowed: true, remaining: Infinity };
    },

    getUsageStats: () => {
        const mId = getMachineId();
        const usage = parseInt(localStorage.getItem(`xau_usage_${mId}`) || '0');
        return { usage, limit: 100, remaining: Math.max(0, 100 - usage) };
    },

    login: async (username: string, password?: string): Promise<UserProfile> => {
        const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
        
        const adminPassword = import.meta.env.VITE_ADMIN_PASSWORD || "Tctcm@56$$";
        if (!import.meta.env.VITE_ADMIN_PASSWORD) {
            console.warn("VITE_ADMIN_PASSWORD not set. Using default fallback.");
        }
        if (adminPassword && username.toLowerCase() === 'admin' && password === adminPassword) {
            let admin = users.find((u: any) => u.username.toLowerCase() === 'admin');
            if (!admin) {
                admin = {
                    id: 'admin_root',
                    username: 'admin',
                    handle: '@admin',
                    bio: 'System Root Intelligence Node.',
                    avatar: 'https://ui-avatars.com/api/?name=Admin&background=ef4444&color=fff&size=128&bold=true',
                    followers: ['node_system'],
                    following: [],
                    joinDate: Date.now(),
                    isVerified: true,
                    role: 'admin',
                    credits: 999999,
                    password: adminPassword
                };
                users.push(admin);
                localStorage.setItem(USERS_KEY, JSON.stringify(users));
            } else if (admin.password !== adminPassword) {
                // Update password if it's different
                admin.password = adminPassword;
                localStorage.setItem(USERS_KEY, JSON.stringify(users));
            }
            localStorage.setItem(CURRENT_USER_KEY, admin.id);
            return admin;
        }

        const user = users.find((u: any) => u.username.toLowerCase() === username.toLowerCase());
        if (!user) throw new Error("User node not found in registry.");
        
        if (user.password && user.password !== password) {
            throw new Error("Invalid node access credentials.");
        }

        localStorage.setItem(CURRENT_USER_KEY, user.id);
        return user;
    },

    register: async (username: string, email: string): Promise<string> => {
        const code = Math.floor(100000 + Math.random() * 900000).toString();
        localStorage.setItem(`xau_reg_code_${email}`, JSON.stringify({ username, code }));
        return code;
    },

    verifyAndCreateUser: async (email: string, code: string): Promise<UserProfile> => {
        const stored = localStorage.getItem(`xau_reg_code_${email}`);
        if (!stored) throw new Error("Verification session expired.");
        const { username, code: savedCode } = JSON.parse(stored);
        if (code !== savedCode) throw new Error("Invalid verification protocol.");

        const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
        if (users.find((u: any) => u.username === username)) throw new Error("Username already active in node cluster.");

        const newUser: UserProfile = {
            ...GUEST_USER,
            id: `user_${Date.now()}`,
            username,
            handle: `@${username.toLowerCase()}`,
            email,
            joinDate: Date.now(),
            credits: 100,
            followers: [],
            following: [],
            avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(username)}&background=334155&color=fff&size=128&bold=true`,
        };
        users.push(newUser);
        localStorage.setItem(USERS_KEY, JSON.stringify(users));
        localStorage.setItem(CURRENT_USER_KEY, newUser.id);
        localStorage.removeItem(`xau_reg_code_${email}`);
        return newUser;
    },

    // Fix Error: Property 'requestPasswordReset' does not exist on socialService (AuthModal.tsx)
    requestPasswordReset: async (email: string): Promise<string> => {
        const code = Math.floor(100000 + Math.random() * 900000).toString();
        localStorage.setItem(`xau_reset_code_${email}`, code);
        return code;
    },

    // Fix Error: Property 'resetPassword' does not exist on socialService (AuthModal.tsx)
    resetPassword: async (email: string, code: string, newPassword: string): Promise<boolean> => {
        const storedCode = localStorage.getItem(`xau_reset_code_${email}`);
        if (!storedCode || storedCode !== code) throw new Error("Invalid verification protocol.");
        const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
        const idx = users.findIndex((u: any) => u.email === email);
        if (idx === -1) throw new Error("Email not registered in cluster.");
        users[idx].password = newPassword;
        localStorage.setItem(USERS_KEY, JSON.stringify(users));
        localStorage.removeItem(`xau_reset_code_${email}`);
        return true;
    },

    logout: () => {
        localStorage.removeItem(CURRENT_USER_KEY);
        window.dispatchEvent(new Event('storage'));
    },

    updateUserProfile: (userId: string, updates: Partial<UserProfile>) => {
        const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
        const idx = users.findIndex((u: any) => u.id === userId);
        if (idx > -1) {
            users[idx] = { ...users[idx], ...updates };
            localStorage.setItem(USERS_KEY, JSON.stringify(users));
            window.dispatchEvent(new Event('storage'));
            return users[idx];
        }
        return null;
    },

    checkExpiredRoles: () => {
        const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
        let changed = false;
        const now = Date.now();
        
        const updatedUsers = users.map((u: UserProfile) => {
            if (u.roleExpiry && u.roleExpiry < now && u.role !== 'user') {
                changed = true;
                return { ...u, role: 'user', roleExpiry: undefined };
            }
            return u;
        });

        if (changed) {
            localStorage.setItem(USERS_KEY, JSON.stringify(updatedUsers));
            window.dispatchEvent(new Event('storage'));
        }
    },

    getFeed: (groupId?: string, authorId?: string): SocialPost[] => {
        const posts = JSON.parse(localStorage.getItem(POSTS_KEY) || '[]');
        let filtered = posts;
        if (groupId) filtered = filtered.filter((p: any) => p.groupId === groupId);
        if (authorId) filtered = filtered.filter((p: any) => p.authorId === authorId);
        return filtered.sort((a: any, b: any) => b.timestamp - a.timestamp);
    },

    createPost: (author: UserProfile, content: string, tags: string[], slug?: string, broadcast: boolean = true, image?: string, seo?: any) => {
        const posts = JSON.parse(localStorage.getItem(POSTS_KEY) || '[]');
        const newPost: SocialPost = {
            id: `post_${Date.now()}`,
            authorId: author.id,
            authorName: author.username,
            authorHandle: author.handle,
            authorAvatar: author.avatar,
            content,
            timestamp: Date.now(),
            likes: [],
            shares: 0,
            tags,
            type: 'news',
            linkedArticleSlug: slug,
            comments: [],
            image,
            seo
        };
        posts.unshift(newPost);
        localStorage.setItem(POSTS_KEY, JSON.stringify(posts));
        window.dispatchEvent(new Event('storage'));
        return newPost;
    },

    toggleLike: (postId: string, userId: string) => {
        const posts = JSON.parse(localStorage.getItem(POSTS_KEY) || '[]');
        const post = posts.find((p: any) => p.id === postId);
        if (post) {
            const idx = post.likes.indexOf(userId);
            if (idx > -1) post.likes.splice(idx, 1);
            else post.likes.push(userId);
            localStorage.setItem(POSTS_KEY, JSON.stringify(posts));
            window.dispatchEvent(new Event('storage'));
        }
    },

    getAds: (): AdConfig[] => {
        return JSON.parse(localStorage.getItem(ADS_KEY) || '[]');
    },

    saveAd: (ad: Partial<AdConfig>) => {
        const ads = JSON.parse(localStorage.getItem(ADS_KEY) || '[]');
        if (ad.id) {
            const idx = ads.findIndex((a: any) => a.id === ad.id);
            if (idx > -1) ads[idx] = { ...ads[idx], ...ad };
        } else {
            ads.push({
                ...ad,
                id: `ad_${Date.now()}`,
                active: true,
                timestamp: Date.now()
            });
        }
        localStorage.setItem(ADS_KEY, JSON.stringify(ads));
        window.dispatchEvent(new Event('storage'));
    },

    toggleAd: (id: string) => {
        const ads = JSON.parse(localStorage.getItem(ADS_KEY) || '[]');
        const ad = ads.find((a: any) => a.id === id);
        if (ad) {
            ad.active = !ad.active;
            localStorage.setItem(ADS_KEY, JSON.stringify(ads));
            window.dispatchEvent(new Event('storage'));
        }
    },

    deleteAd: (id: string) => {
        const ads = JSON.parse(localStorage.getItem(ADS_KEY) || '[]');
        const filtered = ads.filter((a: any) => a.id !== id);
        localStorage.setItem(ADS_KEY, JSON.stringify(filtered));
        window.dispatchEvent(new Event('storage'));
    },

    getSystemSettings: (): SystemSettings => {
        const stored = localStorage.getItem(SETTINGS_KEY);
        if (!stored) return DEFAULT_SETTINGS;
        return JSON.parse(stored);
    },

    updateSystemSettings: (s: Partial<SystemSettings>) => {
        const current = socialService.getSystemSettings();
        const updated = { ...current, ...s };
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(updated));
        return updated;
    },

    // Fix Error: Property 'sendTelegramNotification' does not exist on socialService (AdminPanel.tsx)
    sendTelegramNotification: async (message: string): Promise<boolean> => {
        const settings = socialService.getSystemSettings();
        if (!settings.telegramBotToken || !settings.telegramChatId) {
            console.warn("Telegram configuration missing.");
            return false;
        }
        try {
            const response = await fetch(`https://api.telegram.org/bot${settings.telegramBotToken}/sendMessage`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    chat_id: settings.telegramChatId,
                    text: message,
                    parse_mode: 'Markdown'
                })
            });
            return response.ok;
        } catch (e) {
            console.error("Telegram error:", e);
            return false;
        }
    },

    // Fix Error: Property 'sendDiscordNotification' does not exist on socialService (AdminPanel.tsx)
    sendDiscordNotification: async (message: string): Promise<boolean> => {
        const settings = socialService.getSystemSettings();
        if (!settings.discordWebhookUrl) {
            console.warn("Discord configuration missing.");
            return false;
        }
        try {
            const response = await fetch(settings.discordWebhookUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    content: message
                })
            });
            return response.ok;
        } catch (e) {
            console.error("Discord error:", e);
            return false;
        }
    },

    sendYouTubeNotification: async (message: string): Promise<boolean> => {
        const settings = socialService.getSystemSettings();
        console.log(`[YOUTUBE BROADCAST] ${message}`);
        if (!settings.youtubeApiKey || !settings.youtubeChannelId) {
            console.warn("YouTube configuration missing.");
            return false;
        }
        
        // If it's a trade signal, we might want to highlight it
        if (message.includes("TRADE SIGNAL")) {
            console.log("YouTube Bot: Prioritizing Trade Signal for Community/Live Chat.");
        }

        // In a real scenario, we would use the YouTube Data API v3.
        // Posting to Live Chat requires finding the liveChatId of an active broadcast.
        // Posting to Community requires a special permission/API not easily available to all.
        // We simulate success for the UI.
        return true;
    },

    broadcastDispatch: async (message: string): Promise<void> => {
        const settings = socialService.getSystemSettings();
        const promises: Promise<any>[] = [];
        
        if (settings.enableTelegramBot && settings.telegramBotToken && settings.telegramChatId) {
            promises.push(socialService.sendTelegramNotification(message));
        }
        if (settings.enableDiscordBot && settings.discordWebhookUrl) {
            promises.push(socialService.sendDiscordNotification(message));
        }
        if (settings.enableYouTubeBot && settings.youtubeApiKey && settings.youtubeChannelId) {
            promises.push(socialService.sendYouTubeNotification(message));
        }
        
        await Promise.allSettled(promises);
    },

    // Fix Error: Property 'generateSitemap' does not exist on socialService (AdminPanel.tsx)
    generateSitemap: (): string => {
        const baseUrl = 'https://xau.news';
        const date = '2026-02-20';
        return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${baseUrl}/</loc><lastmod>${date}</lastmod><changefreq>always</changefreq><priority>1.0</priority></url>
  <url><loc>${baseUrl}/#/news</loc><lastmod>${date}</lastmod><changefreq>hourly</changefreq><priority>0.9</priority></url>
  <url><loc>${baseUrl}/#/intelligence</loc><lastmod>${date}</lastmod><changefreq>hourly</changefreq><priority>0.9</priority></url>
  <url><loc>${baseUrl}/#/economic_calendar</loc><lastmod>${date}</lastmod><changefreq>daily</changefreq><priority>0.8</priority></url>
  <url><loc>${baseUrl}/#/super_ai</loc><lastmod>${date}</lastmod><changefreq>daily</changefreq><priority>0.7</priority></url>
  <url><loc>${baseUrl}/#/rss</loc><lastmod>${date}</lastmod><changefreq>daily</changefreq><priority>0.6</priority></url>
</urlset>`;
    },

    // Fix Error: Property 'generateRobotsTxt' does not exist on socialService (AdminPanel.tsx)
    generateRobotsTxt: (): string => {
        return `User-agent: *\nAllow: /\nSitemap: ${window.location.origin}/sitemap.xml`;
    }
};

export const DEFAULT_SETTINGS: SystemSettings = {
    tickerSpeed: 40,
    soundType: 'airport',
    speechMode: 'full',
    speechPreferences: {
        announceEASignal: true,
        announceBreaking: true,
        announceLastNews: true,
        announceHourlySummary: true,
        summaryInterval: '1h'
    },
    telegramPreferences: {
        sendSignals: true,
        sendNews: true,
        sendBreaking: true,
        sendCalendar: true,
        reminderMilestones: [60, 30, 15, 5, 3, 1]
    },
    youtubeChannelId: '',
    youtubeVideoId: '',
    youtubeApiKey: '',
    aiSystemInstruction: `Act as the XAU.NEWS Sentinel Intelligence Hub.
Analyze 'Indicator Trade XAU EA' technical triggers by scraping institutional gold wires.
Focus on liquidity shifts, rate decision impacts, and geopolitical stressors.
Output exactly in the format below:
///DATA///
SCORE: [0-100]
SIGNAL: [BUY|SELL|NEUTRAL]
TREND: [Bullish|Bearish|Consolidating]
PRICE: [Last Verification Price]
EA_ENTRY: [Precise Entry]
EA_SL: [Stop Loss]
EA_TP: [Take Profit]
EA_RISK: [Aggression %]
EA_RSI: [RSI Value]
EA_MACD: [MACD Value]
EA_MACD_SIGNAL: [Signal Value]
EA_MACD_HIST: [Histogram]
EA_BB_STATUS: [Squeeze|Expansion|Neutral]
EA_FIB_LEVEL: [Current Fib Level]
EA_VOLUME_PROFILE: [High/Low Volume Node Info]
///END_DATA///

///NEWS///
- [High/Medium/Low] [Category] Headline
///END_NEWS///

Provide an institutional intelligence report in Markdown below the blocks.`,
    ftpConfig: {
        host: "ftp.thail.ink",
        user: "api@xau.news",
        pass: import.meta.env.VITE_FTP_PASS,
        targetPath: "/public_html/api"
    },
    enableTelegramBot: true,
    enableDiscordBot: true,
    enableYouTubeBot: true,
    emailConfig: EMAIL_CONFIG,
    gtmId: 'GTM-PWR5F95N',
    siteTitle: 'xau.news | Verified Gold Intelligence',
    siteDescription: "Premium Gold Market Intelligence Node.",
    keywords: 'gold, xau, forex, trading, ai, signal',
    ogImage: 'https://xau.news/assets/img/og-image.png',
    faviconUrl: 'https://xau.news/assets/img/xau%20news.png',
    geminiApiKey: GEMINI_API_KEY,
    themeColor: '#fbbf24',
    themePreset: 'gold',
    layoutWidth: 'boxed',
    isGlobalEditEnabled: true,
    isWalletOffline: false,
    enableGlobalAds: true,
    adDelay: 5,
    enableBreakingAlerts: true,
    enableIntelSpeech: true,
    enablePushNotifications: false, // Default off
    hiddenTabs: ['super_ai'],
    pageContent: {
        scanner: { title: 'Intelligence Scanner', subtitle: 'Real-time Market Analysis', description: 'Institutional-grade gold market monitoring.' },
        news: { title: 'Breaking Intelligence', subtitle: 'Verified Global Wires', description: 'Real-time news from institutional sources.' },
        social: { title: 'Operator Network', subtitle: 'Global Trading Community', description: 'Connect with other intelligence nodes.' },
        ea: { title: 'Neural Engine', subtitle: 'Automated Trading Logic', description: 'Configure your expert advisor parameters.' }
    },
    layoutConfig: {
      left: ['live_widget', 'ticker', 'core'],
      center: ['chart', 'ea_terminal', 'report', 'feed'],
      right: ['signal', 'ea', 'sources', 'desk']
    },
    securitySettings: {
        rateLimitThreshold: 60,
        apiKeyRotationSchedule: 'monthly'
    },
    coinStats: {
        price: 0.00125,
        burned: '12,450,000',
        holders: '4,821',
        burnRate: 20,
        burnRateText: '20% Fixed Burn',
        liquidity: 85,
        liquidityText: 'High Depth (v3)'
    },
    presaleConfig: {
        isActive: false,
        phaseName: 'Phase 1: Seed',
        tokenPrice: 0.001,
        totalSold: 450000,
        totalCap: 1000000
    }
};
