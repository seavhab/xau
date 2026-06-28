import { GoogleGenAI, Type, Modality, GenerateContentResponse } from "@google/genai";
import { AnalysisData, GroundingChunk, NewsItem, HistoryItem, EAParams, EconomicEvent } from "../types";
import { API_BASE_URL } from "./backendConfig";
import { socialService } from "./socialService";

const getApiKey = () => {
    const settings = socialService.getSystemSettings();
    return settings.geminiApiKey || process.env.GEMINI_API_KEY;
};

const CACHE_KEY = 'xau_sentinel_shared_intel';
const ARCHIVE_KEY = 'xau_sentinel_lkg_archive'; // Last Known Good Archive
const CACHE_EXPIRY = 3 * 60 * 1000; 

// Service Health Monitoring
let consecutiveErrors = 0;
const MAX_RETRIES = 4;

export const getServiceHealth = () => {
    if (consecutiveErrors === 0) return 'HEALTHY';
    if (consecutiveErrors < 3) return 'INTERMITTENT';
    return 'OUTAGE';
};

const saveToSharedCache = (data: AnalysisData) => {
    try {
        const cacheObj = { data, timestamp: Date.now() };
        localStorage.setItem(CACHE_KEY, JSON.stringify(cacheObj));
        // Also update the permanent archive for cold boots
        localStorage.setItem(ARCHIVE_KEY, JSON.stringify(data));
    } catch (e) {
        console.warn("Storage cap exceeded.");
        localStorage.removeItem(CACHE_KEY);
    }
};

/**
 * Recovers intelligence from the remote API relay to ensure no empty states.
 */
export const fetchLastScanFromRelay = async (): Promise<AnalysisData | null> => {
    try {
        const response = await fetch(`${API_BASE_URL}last_scan.json?_t=${Date.now()}`);
        if (response.ok) {
            const data = await response.json();
            return { ...data, cached: true, isFromArchive: true };
        }
    } catch (e) {
        console.warn("Relay Recovery: Remote node unreachable.");
    }
    return null;
};

export const getSharedIntelligence = (): AnalysisData | null => {
    if (typeof localStorage === 'undefined') return null;
    
    // Try primary cache first
    const stored = localStorage.getItem(CACHE_KEY);
    if (stored) {
        try {
            const parsed = JSON.parse(stored);
            const { data, timestamp } = parsed;
            if (Date.now() - timestamp < CACHE_EXPIRY) {
                return { ...data, cached: true };
            }
        } catch (e) {}
    }

    // Fallback to local archive if cache is expired/missing
    const archive = localStorage.getItem(ARCHIVE_KEY);
    if (archive) {
        try {
            const data = JSON.parse(archive);
            return { ...data, cached: true, isFromArchive: true };
        } catch (e) {}
    }

    return null;
};

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const callWithRetry = async <T>(fn: () => Promise<T>, retries = MAX_RETRIES): Promise<T> => {
    try {
        const result = await fn();
        consecutiveErrors = 0;
        return result;
    } catch (error: any) {
        const errorStr = String(error);
        const errorStatus = error?.status || error?.code || 0;
        const errorMsg = (error?.message || errorStr).toUpperCase();
        
        const isQuotaError = errorStatus === 429 || errorMsg.includes("429") || errorMsg.includes("RESOURCE_EXHAUSTED") || errorMsg.includes("QUOTA") || errorMsg.includes("LIMIT_EXCEEDED");
        const isNetworkError = errorStatus >= 500 || errorMsg.includes("500") || errorMsg.includes("503") || errorMsg.includes("UNKNOWN") || errorMsg.includes("RPC FAILED") || errorMsg.includes("DEADLINE EXCEEDED") || errorMsg.includes("NETWORK");
        
        if ((isQuotaError || isNetworkError) && retries > 0) {
            consecutiveErrors++;
            // Longer backoff for quota errors to allow reset
            const baseBackoff = isQuotaError ? 30000 : 2000; 
            const backoff = (MAX_RETRIES - retries + 1) * baseBackoff + (Math.random() * 5000);
            console.warn(`Sentinel Node: ${isQuotaError ? 'Quota/Rate Limit' : 'Network Failure'} detected. Retrying in ${Math.round(backoff/1000)}s... (${retries} left)`);
            await wait(backoff);
            return callWithRetry(fn, retries - 1);
        }
        if (!isQuotaError) consecutiveErrors = 5; 
        throw error;
    }
};

const handleGeminiError = async (error: any): Promise<never> => {
    const errorStr = String(error);
    const errorStatus = error?.status || error?.code || 0;
    const msg = (error?.message || errorStr).toUpperCase();

    if (msg.includes("REQUESTED ENTITY WAS NOT FOUND") || msg.includes("API KEY NOT VALID") || msg.includes("API_KEY_INVALID") || errorStatus === 401 || errorStatus === 403) {
        if (typeof window !== 'undefined' && (window as any).aistudio) {
            await (window as any).aistudio.openSelectKey();
        }
        throw new Error("NODE_SYNC_REQUIRED");
    }
    if (msg.includes("RESOURCE_EXHAUSTED") || msg.includes("429") || msg.includes("QUOTA") || errorStatus === 429) {
        throw new Error("NODE_QUOTA_EXCEEDED");
    }
    if (msg.includes("SAFETY") || msg.includes("BLOCKED") || msg.includes("CANDIDATE_BLOCKED")) {
        throw new Error("NODE_SAFETY_BLOCK");
    }
    if (msg.includes("OVERLOADED") || msg.includes("SERVICE_UNAVAILABLE") || errorStatus === 503) {
        throw new Error("NODE_OVERLOADED");
    }
    if (msg.includes("DEADLINE_EXCEEDED") || errorStatus === 504) {
        throw new Error("NODE_TIMEOUT");
    }
    throw new Error(error?.message || errorStr || "SENTINEL_RELAY_ERROR");
};

const parseAnalysis = (text: string, groundingChunks: any[] = []): AnalysisData => {
  let sentimentScore = 50;
  let signal: 'BUY' | 'SELL' | 'NEUTRAL' = 'NEUTRAL';
  let trend = 'Consolidating';
  let globalNews: NewsItem[] = [];
  let history: HistoryItem[] = [];
  let eaParams: EAParams = { entry: 0, sl: 0, tp: 0, risk: "0.5%", confidence: 50 };
  let newsImpact = 'NONE';
  let newsSentiment = 'NEUTRAL';
  let bbStatus: string | undefined;
  let fibLevel: string | undefined;
  let volumeProfile: string | undefined;

  const dataBlockRegex = /\/\/\/DATA\/\/\/([\s\S]*?)\/\/\/END_DATA\/\/\//;
  const match = text.match(dataBlockRegex);

  if (match && match[1]) {
    const dataContent = match[1];
    sentimentScore = parseInt(dataContent.match(/SCORE:\s*(\d+)/i)?.[1] || "50");
    signal = (dataContent.match(/SIGNAL:\s*(BUY|SELL|NEUTRAL)/i)?.[1].toUpperCase() || "NEUTRAL") as any;
    trend = dataContent.match(/TREND:\s*(.*)/i)?.[1].trim() || "Consolidating";
    
    const getNum = (key: string) => {
        const regex = new RegExp(`${key}[:\\s]*\\$?([-]?\\d+[\\d,]*\\.?\\d*)`, 'i');
        const m = dataContent.match(regex);
        return m ? parseFloat(m[1].replace(/,/g, '')) : 0;
    };

    eaParams = {
        entry: getNum('EA_ENTRY'),
        sl: getNum('EA_SL'),
        tp: getNum('EA_TP'),
        trailingDist: getNum('EA_TRAILING_DIST') || 300,
        risk: dataContent.match(/EA_RISK:\s*(.*)/i)?.[1].trim() || "1%",
        confidence: sentimentScore
    };

    newsImpact = dataContent.match(/NEWS_IMPACT:\s*(HIGH|MEDIUM|LOW|NONE)/i)?.[1].toUpperCase() || "NONE";
    newsSentiment = dataContent.match(/NEWS_SENTIMENT:\s*(BUY|SELL|NEUTRAL)/i)?.[1].toUpperCase() || "NEUTRAL";

    const price = getNum('PRICE') || eaParams.entry;
    bbStatus = dataContent.match(/EA_BB_STATUS:\s*(.*)/i)?.[1].trim();
    fibLevel = dataContent.match(/EA_FIB_LEVEL:\s*(.*)/i)?.[1].trim();
    volumeProfile = dataContent.match(/EA_VOLUME_PROFILE:\s*(.*)/i)?.[1].trim();
    
    history.push({
        date: new Date().toISOString(),
        price: price,
        sentiment: sentimentScore,
        rsi: getNum('EA_RSI') || 50,
        macd: getNum('EA_MACD'),
        macdSignal: getNum('EA_MACD_SIGNAL'),
        macdHist: getNum('EA_MACD_HIST'),
        event: trend
    });
  }

  const newsBlockRegex = /\/\/\/NEWS\/\/\/([\s\S]*?)\/\/\/END_NEWS\/\/\//;
  const newsMatch = text.match(newsBlockRegex);
  if (newsMatch && newsMatch[1]) {
      const newsLines = newsMatch[1].split('\n').filter(l => l.trim().length > 2);
      newsLines.forEach(line => {
          const m = line.match(/[-*]?\s*\[(High|Medium|Low)\]\s*\[(.*?)\]\s*(.*)/i);
          if (m) {
              globalNews.push({ headline: m[3].trim(), impact: m[1] as any, category: m[2], source: 'AI', isVerified: true });
          }
      });
  }

  const sources: GroundingChunk[] = (groundingChunks || [])
    .filter(c => c.web?.uri)
    .map(c => ({ web: { uri: c.web.uri, title: c.web.title || "EA Source" } }));

  return {
    rawText: text.replace(dataBlockRegex, '').replace(newsBlockRegex, '').trim(),
    sentimentScore, signal, trend, timestamp: new Date().toLocaleTimeString(), timestampValue: Date.now(),
    sources, globalNews, history, eaParams, economicCalendar: [],
    bbStatus, fibLevel, volumeProfile,
    news_impact: newsImpact,
    news_sentiment: newsSentiment
  };
};

const saveSignalToFile = async (data: AnalysisData) => {
    try {
        const now = new Date();
        const dateStr = now.toISOString().split('T')[0];
        const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, '-');
        const filename = `${dateStr}_${timeStr}.json`;
        
        const settings = socialService.getSystemSettings();
        const ftpConfig = settings.ftpConfig;

        await fetch('/api/save-signal', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ filename, data, ftpConfig })
        });
    } catch (e) {
        console.warn("Failed to save signal file:", e);
    }
};

export const scanMarket = async (force: boolean = false): Promise<AnalysisData> => {
  if (!force) {
    const shared = getSharedIntelligence();
    if (shared) return { ...shared, cached: true };
  }

  const apiKey = getApiKey();
  if (!apiKey || apiKey === 'undefined') {
      if (typeof window !== 'undefined' && (window as any).aistudio) {
          await (window as any).aistudio.openSelectKey();
      }
      throw new Error("NODE_SYNC_REQUIRED");
  }

  const ai = new GoogleGenAI({ apiKey });
  const systemInstruction = socialService.getSystemSettings().aiSystemInstruction || `Act as the XAU.NEWS Sentinel Intelligence Hub.
Analyze 'Indicator Trade XAU EA' technical triggers by scraping institutional gold wires.
Focus on liquidity shifts, rate decision impacts, and geopolitical stressors.
Include advanced metrics: Fibonacci retracement levels, Bollinger Band squeeze status, and volume profile analysis.

RISK MANAGEMENT DIRECTIVE:
1. Calculate dynamic SL and TP based on current market volatility.
2. If volatility is high, widen SL to avoid premature exits.
3. If volatility is low, tighten SL and TP for scalp opportunities.
4. Implement a Trailing Stop-Loss recommendation (EA_TRAILING_DIST in points).

Output exactly in the format below:
///DATA///
SCORE: [0-100]
SIGNAL: [BUY|SELL|NEUTRAL]
TREND: [Bullish|Bearish|Consolidating]
PRICE: [Last Verification Price]
EA_ENTRY: [Precise Entry]
EA_SL: [Dynamic Stop Loss Price]
EA_TP: [Dynamic Take Profit Price]
EA_TRAILING_DIST: [Trailing Distance in Points]
EA_RISK: [Aggression % based on risk profile]
EA_RSI: [RSI Value]
EA_MACD: [MACD Value]
EA_MACD_SIGNAL: [Signal Value]
EA_MACD_HIST: [Histogram]
EA_BB_STATUS: [Squeeze|Expansion|Neutral]
EA_FIB_LEVEL: [Current Fib Level]
EA_VOLUME_PROFILE: [High/Low Volume Node Info]
NEWS_IMPACT: [HIGH|MEDIUM|LOW|NONE]
NEWS_SENTIMENT: [BUY|SELL|NEUTRAL]
///END_DATA///

///NEWS///
- [High/Medium/Low] [Category] Headline
///END_NEWS///

Provide an institutional intelligence report in Markdown below the blocks.`;
  
  try {
    const response = await callWithRetry(() => ai.models.generateContent({
        model: "gemini-3-flash-preview", 
        contents: "Autonomous indicator scan: Intercept 30-minute Gold (XAU/USD) technical triggers. Focus on RSI(14), MACD divergence, and Bollinger Band volatility. Ground with live Google news sources.",
        config: { systemInstruction, tools: [{ googleSearch: {} }] },
    })) as GenerateContentResponse;
    
    const result = parseAnalysis(response.text || "", response.candidates?.[0]?.groundingMetadata?.groundingChunks || []);
    saveToSharedCache(result);
    
    // Save signal to file on server for MT5 bot polling
    await saveSignalToFile(result);
    
    return { ...result, cached: false };
  } catch (error: any) {
    return handleGeminiError(error);
  }
};

export const generateArticleFromSources = async (headline: string, sources: any[]) => {
    const apiKey = getApiKey();
    const ai = new GoogleGenAI({ apiKey: apiKey || "" });
    try {
        const response = await callWithRetry(() => ai.models.generateContent({ 
            model: 'gemini-3-flash-preview', 
            contents: `Generate an institutional gold intelligence dispatch for: ${headline}. Sources: ${JSON.stringify(sources)}` 
        })) as GenerateContentResponse;
        return { content: response.text || "Dispatch empty." };
    } catch (e) { return { content: "Node error during dispatch generation." }; }
};

export const verifyNewsCredibility = async (headline: string) => {
    const apiKey = getApiKey();
    const ai = new GoogleGenAI({ apiKey: apiKey || "" });
    try {
        const response = await callWithRetry(() => ai.models.generateContent({ 
            model: "gemini-3-flash-preview", 
            contents: `Verify gold indicator: "${headline}". cross-reference with institutional wires. Return Score 0-100.`, 
            config: { tools: [{ googleSearch: {} }] } 
        })) as GenerateContentResponse;
        const text = response.text || "";
        const score = parseInt(text.match(/SCORE:\s*(\d+)/i)?.[1] || "0");
        return { isCredible: score > 70, score, analysis: text.substring(0, 300), sources: response.candidates?.[0]?.groundingMetadata?.groundingChunks || [] };
    } catch (e) { 
        return { isCredible: false, score: 0, analysis: "Verification failed.", sources: [] }; 
    }
};

export const generateVideo = async (
    prompt: string, 
    onProgress: (msg: string) => void,
    image?: { data: string, mimeType: string },
    aspectRatio: '16:9' | '9:16' = '16:9'
): Promise<string> => {
    const apiKey = getApiKey();
    const ai = new GoogleGenAI({ apiKey: apiKey || "" });
    onProgress("Initializing cinematic rendering...");
    try {
        let operation = await callWithRetry(() => ai.models.generateVideos({
            model: 'veo-3.1-fast-generate-preview',
            prompt: prompt,
            ...(image && { image: { imageBytes: image.data, mimeType: image.mimeType } }),
            config: { numberOfVideos: 1, resolution: '720p', aspectRatio }
        })) as any;
        while (!operation.done) {
            onProgress("Processing neural frames...");
            await new Promise(resolve => setTimeout(resolve, 8000));
            operation = await ai.operations.getVideosOperation({ operation: operation }) as any;
        }
        const link = operation.response?.generatedVideos?.[0]?.video?.uri;
        return `/api/proxy-video?url=${encodeURIComponent(link)}&key=${apiKey}`;
    } catch (e: any) { return handleGeminiError(e); }
};

export const composeMusicLyrics = async (prompt: string, language: string, tracks: string[]) => {
    const apiKey = getApiKey();
    const ai = new GoogleGenAI({ apiKey: apiKey || "" });
    try {
        const response = await callWithRetry(() => ai.models.generateContent({
            model: "gemini-3-pro-preview",
            contents: `Produce multi-track music arrangement for theme: "${prompt}". Language: ${language}.`,
            config: { 
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        title: { type: Type.STRING },
                        genre: { type: Type.STRING },
                        bpm: { type: Type.NUMBER },
                        lyrics: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { part: { type: Type.STRING }, text: { type: Type.STRING } } } },
                        soundtrackPrompt: { type: Type.STRING }
                    },
                    required: ["title", "genre", "bpm", "lyrics", "soundtrackPrompt"]
                }
            }
        })) as GenerateContentResponse;
        return JSON.parse(response.text || "{}");
    } catch (e) { throw e; }
};

export const synthesizeVocalTrack = async (text: string, voiceName: 'Puck' | 'Kore' | 'Zephyr' = 'Puck'): Promise<string | null> => {
    const apiKey = getApiKey();
    const ai = new GoogleGenAI({ apiKey: apiKey || "" });
    try {
        const response = await callWithRetry(() => ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } },
            },
        })) as GenerateContentResponse;
        return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || null;
    } catch (error: any) { return null; }
};

export const getRawIntelligenceJSON = (history: AnalysisData[], timeframe: 'hourly' | 'session' | 'daily'): string => {
    let filtered = [...history];
    const now = Date.now();
    if (timeframe === 'hourly') filtered = history.filter(h => now - h.timestampValue < 3600000);
    else if (timeframe === 'session') filtered = history.filter(h => now - h.timestampValue < 4 * 3600000);
    else if (timeframe === 'daily') filtered = history.filter(h => now - h.timestampValue < 24 * 3600000);
    return JSON.stringify(filtered, null, 2);
};

export const predictXauMovement = async (history: HistoryItem[], currentSentiment: number): Promise<any> => {
    const apiKey = getApiKey();
    const ai = new GoogleGenAI({ apiKey: apiKey || "" });
    try {
        const response = await callWithRetry(() => ai.models.generateContent({
            model: "gemini-3-pro-preview",
            contents: `Act as a quantitative analyst. Analyze the following Gold (XAU/USD) technical history and predict the movement range for the next 15 minutes.
            History: ${JSON.stringify(history)}
            Current Sentiment: ${currentSentiment}%
            
            Return the prediction strictly in JSON format as specified.`,
            config: { 
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        low: { type: Type.NUMBER, description: "Predicted range low" },
                        high: { type: Type.NUMBER, description: "Predicted range high" },
                        direction: { type: Type.STRING, description: "One of: UP, DOWN, STABLE" },
                        confidence: { type: Type.NUMBER, description: "Prediction confidence 0-100" },
                        reasoning: { type: Type.STRING, description: "Brief technical explanation" }
                    },
                    required: ["low", "high", "direction", "confidence", "reasoning"]
                }
            }
        })) as GenerateContentResponse;
        return JSON.parse(response.text || "{}");
    } catch (e) {
        console.error("Prediction Hub Error:", e);
        throw e;
    }
};

export const generateAiImage = async (prompt: string): Promise<string> => {
    const apiKey = getApiKey();
    if (!apiKey) throw new Error("NODE_SYNC_REQUIRED");
    const ai = new GoogleGenAI({ apiKey });
    try {
        const response = await callWithRetry(() => ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts: [{ text: prompt }] },
            config: { imageConfig: { aspectRatio: "1:1", imageSize: "1K" } },
        })) as GenerateContentResponse;
        
        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
                return `data:image/png;base64,${part.inlineData.data}`;
            }
        }
        throw new Error("No image generated");
    } catch (e: any) { return handleGeminiError(e); }
};

export const generateAiApp = async (prompt: string): Promise<string> => {
    const apiKey = getApiKey();
    if (!apiKey) throw new Error("NODE_SYNC_REQUIRED");
    const ai = new GoogleGenAI({ apiKey });
    try {
        const response = await callWithRetry(() => ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: `Create a full application structure and code for: ${prompt}. 
            Include:
            1. App Name and Description
            2. Tech Stack
            3. File Structure
            4. Core Logic (React/Node/Python/etc.)
            5. Styling (Tailwind/CSS)
            Format as a professional technical document in Markdown.`,
        })) as GenerateContentResponse;
        return response.text || "Failed to generate application.";
    } catch (e: any) { return handleGeminiError(e); }
};

export const generateAiWebsite = async (prompt: string): Promise<string> => {
    const apiKey = getApiKey();
    if (!apiKey) throw new Error("NODE_SYNC_REQUIRED");
    const ai = new GoogleGenAI({ apiKey });
    try {
        const response = await callWithRetry(() => ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: `Design and code a complete website for: ${prompt}. 
            Include:
            1. Hero Section
            2. Features/Services
            3. About/Contact
            4. Footer
            Provide the full HTML/Tailwind CSS code and a brief explanation of the design choices.
            Format as Markdown with code blocks.`,
        })) as GenerateContentResponse;
        return response.text || "Failed to generate website.";
    } catch (e: any) { return handleGeminiError(e); }
};

export const chatWithAi = async (message: string, history: { role: 'user' | 'model', parts: { text: string }[] }[]): Promise<string> => {
    const apiKey = getApiKey();
    if (!apiKey) throw new Error("NODE_SYNC_REQUIRED");

    const ai = new GoogleGenAI({ apiKey });
    const settings = socialService.getSystemSettings();
    const systemInstruction = settings.aiSystemInstruction || "You are the XAU.NEWS Sentinel AI. Answer questions about gold market trends, analysis, and application features.";

    try {
        const response = await callWithRetry(() => ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: [...history, { role: 'user', parts: [{ text: message }] }],
            config: { systemInstruction }
        })) as GenerateContentResponse;

        return response.text || "I'm sorry, I couldn't process that request.";
    } catch (error: any) {
        return handleGeminiError(error);
    }
};
