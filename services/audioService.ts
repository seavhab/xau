
import { GoogleGenAI, Modality } from "@google/genai";
import { socialService } from "./socialService";

const getApiKey = () => {
    const settings = socialService.getSystemSettings();
    return settings.geminiApiKey || process.env.API_KEY;
};

// Priority levels for news types
export type AnnouncementPriority = 1 | 2 | 3; // 1: Summary, 2: Signal, 3: Breaking

interface QueuedSpeech {
    text: string;
    priority: AnnouncementPriority;
    soundType: 'airport' | 'sonar' | 'blip';
    speechMode: 'full' | 'chime_only' | 'off';
    onEnd?: () => void;
}

let speechQueue: QueuedSpeech[] = [];
let isProcessingQueue = false;
let currentSource: AudioBufferSourceNode | null = null;
let currentPriority: AnnouncementPriority = 1;
let currentlyPlaying: QueuedSpeech | null = null;
let heartbeatInterval: number | null = null;
let wakeLock: any = null;

const requestWakeLock = async () => {
    if ('wakeLock' in navigator && !wakeLock) {
        try {
            wakeLock = await (navigator as any).wakeLock.request('screen');
            console.log("Sentinel Audio Engine: Wake Lock Active.");
            wakeLock.addEventListener('release', () => {
                wakeLock = null;
            });
        } catch (err: any) {
            if (err.name === 'NotAllowedError' || err.message?.includes('permissions policy')) {
                console.warn("Sentinel Audio Engine: Wake Lock disabled by environment policy.");
            } else {
                console.error("Wake Lock Error:", err);
            }
        }
    }
};

const releaseWakeLock = () => {
    if (wakeLock) {
        wakeLock.release();
        wakeLock = null;
    }
};

// Quota and Error handling
let lastQuotaExceededTime = 0;
let lastApiCallTime = 0;
const QUOTA_COOLDOWN_MS = 120000; 
const MIN_API_INTERVAL_MS = 8000; 

function cleanTextForTTS(text: string): string {
    return text
        .replace(/https?:\/\/\S+/g, 'link') // Replace URLs with "link"
        .replace(/\*\*/g, '') 
        .replace(/#/g, '')    
        .replace(/`/g, '')    
        .replace(/\[.*?\]/g, '') 
        .replace(/[^\w\s.,!?;:()'"-]/gi, ' ') 
        .replace(/\s+/g, ' ') 
        .trim();
}

function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

let globalAudioContext: AudioContext | null = null;

export const getAudioContext = () => {
    if (!globalAudioContext) {
        globalAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    }
    return globalAudioContext;
};

// Advanced Heartbeat & Media Session Persistence
const startHeartbeat = () => {
    if (heartbeatInterval) return;
    console.log("Sentinel Audio Engine: Arming 24h Background Protocol...");

    if ('mediaSession' in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({
            title: 'XAU.NEWS | Intelligence Active',
            artist: 'Sentinel Node',
            album: 'Market Terminal',
            artwork: [{ src: 'https://xau.news/assets/img/xau%20news.png', sizes: '512x512', type: 'image/png' }]
        });
        navigator.mediaSession.setActionHandler('play', () => unlockAudio());
        navigator.mediaSession.setActionHandler('pause', () => {
            if (currentSource) {
                try { currentSource.stop(); } catch(e){}
                currentSource = null;
            }
        });
    }

    heartbeatInterval = window.setInterval(async () => {
        const ctx = getAudioContext();
        if (ctx.state === 'suspended') await ctx.resume();
        
        // Re-request wake lock if it was released by system
        await requestWakeLock();
        
        // Silent pulse to keep audio stack "hot" and prevent background throttling
        try {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.000001, ctx.currentTime); 
            osc.type = 'sine';
            osc.frequency.setValueAtTime(1, ctx.currentTime);
            osc.connect(g);
            g.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 1);
        } catch (e) {}
    }, 5000); 
};

export const unlockAudio = async () => {
    const ctx = getAudioContext();
    if (ctx.state === 'suspended') {
        await ctx.resume();
        console.log("Sentinel Audio Engine: Unlocked.");
    }
    startHeartbeat();
    await requestWakeLock();
};

// Re-acquire wake lock when tab becomes visible
if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', async () => {
        if (wakeLock !== null && document.visibilityState === 'visible') {
            await requestWakeLock();
        }
    });
}

const playBuffer = (buffer: AudioBuffer, onEnd?: () => void): Promise<void> => {
    return new Promise((resolve) => {
        const ctx = getAudioContext();
        const source = ctx.createBufferSource();
        const gainNode = ctx.createGain();
        gainNode.gain.value = 0.95;
        source.buffer = buffer;
        source.connect(gainNode);
        gainNode.connect(ctx.destination);
        currentSource = source;
        source.onended = () => {
            currentSource = null;
            if (onEnd) onEnd();
            resolve();
        };
        source.start();
    });
};

export const playAirportChime = async (type: 'airport' | 'sonar' | 'blip' = 'airport'): Promise<void> => {
  await unlockAudio();
  await requestWakeLock();
  return new Promise((resolve) => {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    const gainNode = ctx.createGain();
    gainNode.connect(ctx.destination);
    gainNode.gain.setValueAtTime(0.15, now);

    if (type === 'sonar') {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, now);
        osc.connect(gainNode);
        osc.start(now);
        osc.stop(now + 0.2);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        setTimeout(resolve, 400);
        return;
    }

    if (type === 'blip') {
        const osc = ctx.createOscillator();
        osc.type = 'square';
        osc.frequency.setValueAtTime(600, now);
        osc.frequency.exponentialRampToValueAtTime(300, now + 0.1);
        osc.connect(gainNode);
        osc.start(now);
        osc.stop(now + 0.1);
        setTimeout(resolve, 200);
        return;
    }

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(554.37, now); 
    osc1.connect(gainNode);
    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(440, now); 
    osc2.connect(gainNode);
    osc1.start(now);
    osc1.stop(now + 0.5);
    setTimeout(() => {
        osc2.start(ctx.currentTime);
        osc2.stop(ctx.currentTime + 0.8);
    }, 400);
    setTimeout(resolve, 1500);
  });
};

const processQueue = async () => {
    if (isProcessingQueue || speechQueue.length === 0) return;
    isProcessingQueue = true;
    
    speechQueue.sort((a, b) => b.priority - a.priority);
    const current = speechQueue.shift()!;
    currentPriority = current.priority;
    
    await executeSpeech(current);
    
    isProcessingQueue = false;
    // Tiny delay to prevent recursive stack issues
    setTimeout(processQueue, 50);
};

const triggerBrowserFallback = (text: string, onEnd?: () => void) => {
    try {
        console.log("Sentinel Audio Engine: Local Synthesis Dispatch.");
        const utterance = new SpeechSynthesisUtterance(cleanTextForTTS(text));
        utterance.rate = 1.0;
        utterance.onend = () => { if(onEnd) onEnd(); };
        window.speechSynthesis.speak(utterance);
    } catch (fbErr) {
        console.error("Critical Audio Failure:", fbErr);
        if (onEnd) onEnd();
    }
};

const executeSpeech = async (speech: QueuedSpeech) => {
    const { text, soundType, speechMode, onEnd } = speech;
    currentlyPlaying = speech;
    
    if (speechMode === 'off') {
        currentlyPlaying = null;
        if (onEnd) onEnd();
        return;
    }

    const ctx = getAudioContext();
    if (ctx.state !== 'running') await ctx.resume();

    // Update MediaSession with current headline
    if ('mediaSession' in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({
            title: text,
            artist: 'Sentinel Intelligence',
            artwork: [{ src: 'https://xau.news/assets/img/xau%20news.png', sizes: '512x512', type: 'image/png' }]
        });
    }

    await playAirportChime(soundType);

    if (speechMode === 'chime_only') {
        currentlyPlaying = null;
        if (onEnd) onEnd();
        return;
    }

    const nowTime = Date.now();
    const apiKey = getApiKey();
    const hasKey = apiKey && apiKey !== 'undefined';
    const isInQuotaCooldown = (nowTime - lastQuotaExceededTime < QUOTA_COOLDOWN_MS);
    const isTooSoonForApi = (nowTime - lastApiCallTime < MIN_API_INTERVAL_MS);

    if (!hasKey || isInQuotaCooldown || isTooSoonForApi) {
        triggerBrowserFallback(text, onEnd);
        currentlyPlaying = null;
        return;
    }

    try {
        const ai = new GoogleGenAI({ apiKey: apiKey || "" });
        const safeText = cleanTextForTTS(text).substring(0, 500); 
        if (!safeText) { if (onEnd) onEnd(); return; }

        lastApiCallTime = Date.now();
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text: `Dispatch: ${safeText}` }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
            },
        });

        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (base64Audio) {
            const buffer = await decodeAudioData(decode(base64Audio), ctx, 24000, 1);
            await playBuffer(buffer, onEnd);
        } else {
            throw new Error("EMPTY_BUFFER");
        }
    } catch (error: any) {
        const errorStr = String(error);
        if (errorStr.includes("429") || errorStr.includes("RESOURCE_EXHAUSTED") || errorStr.includes("quota")) {
            lastQuotaExceededTime = Date.now();
        }
        triggerBrowserFallback(text, onEnd);
    } finally {
        currentlyPlaying = null;
        // Reset MediaSession to idle state
        if ('mediaSession' in navigator) {
            navigator.mediaSession.metadata = new MediaMetadata({
                title: 'XAU.NEWS | Intelligence Active',
                artist: 'Sentinel Node',
                artwork: [{ src: 'https://xau.news/assets/img/xau%20news.png', sizes: '512x512', type: 'image/png' }]
            });
        }
    }
};

export const announceNews = async (
    headline: string, 
    soundType: 'airport' | 'sonar' | 'blip' = 'airport',
    speechMode: 'full' | 'chime_only' | 'off' = 'full',
    onEnd?: () => void,
    priority: AnnouncementPriority = 1
) => {
    // Exact duplicate prevention (last 5 items)
    if (speechQueue.some(q => q.text === headline)) return;
    if (currentlyPlaying?.text === headline) return;

    if (priority === 3 && currentSource && currentPriority < 3) {
        if (currentSource) { 
            try { currentSource.stop(); } catch(e){} 
            currentSource = null; 
        }
        if (currentlyPlaying) { speechQueue.unshift(currentlyPlaying); }
        speechQueue.unshift({ text: headline, priority, soundType, speechMode, onEnd });
    } else {
        if (priority === 3) speechQueue.unshift({ text: headline, priority, soundType, speechMode, onEnd });
        else speechQueue.push({ text: headline, priority, soundType, speechMode, onEnd });
    }

    if (!isProcessingQueue) processQueue();
};
