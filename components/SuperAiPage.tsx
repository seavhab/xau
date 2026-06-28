
import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, Modality, Type } from "@google/genai";
import ReactMarkdown from 'react-markdown';
import { toast } from 'sonner';
import { generateVideo, composeMusicLyrics, synthesizeVocalTrack, generateAiImage, generateAiApp, generateAiWebsite } from '../services/geminiService';
import { socialService } from '../services/socialService';
import { PageContent } from '../types';
import SEO from './SEO';

type ToolId = 
  | 'assistant' | 'video' | 'music_producer' | 'upscaler' | 'extender' 
  | 'srt_speech' | 'transcriber' | 'summarizer' | 'editor' | 'quick_actions' 
  | 'scanner' | 'speech' | 'ai_image' | 'ai_app' | 'ai_website';

interface ToolDef {
  id: ToolId;
  title: string;
  desc: string;
  icon: string;
  color: string;
  model: string;
}

const TOOLS: ToolDef[] = [
  { id: 'assistant', title: 'Assistant & Prompts', desc: 'Thinking Mode: Get deep reasoning, ideas, or complex logic solving', icon: '🧠', color: 'from-purple-500 to-indigo-600', model: 'gemini-3-pro-preview' },
  { id: 'ai_image', title: 'AI Create Image', desc: 'Generate high-quality images from text prompts using Gemini 2.5', icon: '🎨', color: 'from-orange-500 to-red-600', model: 'gemini-2.5-flash-image' },
  { id: 'ai_app', title: 'AI Create Application', desc: 'Generate full application structures, logic, and code snippets', icon: '📱', color: 'from-green-500 to-emerald-600', model: 'gemini-3-flash-preview' },
  { id: 'ai_website', title: 'AI Create Website', desc: 'Design and code complete websites with HTML and Tailwind CSS', icon: '🌐', color: 'from-blue-500 to-cyan-600', model: 'gemini-3-flash-preview' },
  { id: 'music_producer', title: 'Suno Pro: Music Studio', desc: 'Suno v5 Class: Compose, create, and share with multi-track AI (Hindi +10)', icon: '🎵', color: 'from-pink-500 to-rose-600', model: 'gemini-3-pro-preview' },
  { id: 'video', title: 'AI Video Studio', desc: 'Veo 3.1: Transform text or images into 720p/1080p cinematic motion', icon: '🎬', color: 'from-blue-600 to-indigo-600', model: 'veo-3.1-fast-generate-preview' },
  { id: 'upscaler', title: 'AI HD Upscaler', desc: 'Pro Image: Reconstruct low-res sources into 4K/2K High Res', icon: '💎', color: 'from-cyan-400 to-blue-500', model: 'gemini-3-pro-image-preview' },
  { id: 'extender', title: 'AI Image Extender', desc: 'Outpaint photo boundaries beyond the original frame with AI', icon: '🖼️', color: 'from-emerald-500 to-teal-600', model: 'gemini-3-pro-image-preview' },
  { id: 'editor', title: 'Magic Photo Editor', desc: 'Edit photos with natural language instructions and AI masking', icon: '🪄', color: 'from-fuchsia-600 to-purple-700', model: 'gemini-2.5-flash-image' },
  { id: 'speech', title: 'Text to Speech', desc: 'Natural voice synthesis for high-quality audio content', icon: '🎙️', color: 'from-yellow-500 to-amber-600', model: 'gemini-2.5-flash-preview-tts' },
];

const LANGUAGES = [
  { id: 'en', label: 'English', icon: '🇺🇸' },
  { id: 'hi', label: 'Hindi (हिंदी)', icon: '🇮🇳' },
  { id: 'es', label: 'Spanish', icon: '🇪🇸' },
  { id: 'fr', label: 'French', icon: '🇫🇷' },
  { id: 'de', label: 'German', icon: '🇩🇪' },
  { id: 'ja', label: 'Japanese', icon: '🇯🇵' },
];

const VIDEO_CAMERA_DIRECTIVES = [
    { label: 'FPV Glide', value: 'dynamic FPV drone glide following subject' },
    { label: 'Dolly Zoom', value: 'intense dolly zoom focusing subject' },
    { label: '360 Orbit', value: '360 rotating orbit camera' },
    { label: 'Slow Zoom', value: 'slow dramatic push-in zoom' }
];

const VIDEO_VFX_DIRECTIVES = [
    { label: 'Liquid Gold', value: 'surreal liquid gold textures' },
    { label: 'Volumetric Fog', value: 'light beams through digital smoke' },
    { label: 'Cyberpunk', value: 'neon lighting with glitch artifacts' }
];

interface InstrumentTrack { id: string; name: string; type: string; volume: number; isMuted: boolean; }
interface SavedTrack { id: string; title: string; genre: string; soundtrackPrompt: string; }

const SuperAiPage: React.FC<{ cms?: PageContent }> = ({ cms }) => {
  const [activeTool, setActiveTool] = useState<ToolId | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressMsg, setProgressMsg] = useState("");
  const [hasApiKey, setHasApiKey] = useState(false);

  const [inputText, setInputText] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('English');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [videoResult, setVideoResult] = useState<string | null>(null);
  const [markdownResult, setMarkdownResult] = useState<string | null>(null);
  const [websiteHtml, setWebsiteHtml] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [upscaleSize, setUpscaleSize] = useState<'1K' | '2K' | '4K'>('2K');
  // Fix: Removed '1:1' from state type to match generateVideo signature and fix Error on line 161
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  
  const [selectedCamera, setSelectedCamera] = useState('');
  const [selectedVfx, setSelectedVfx] = useState('');

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawingActive, setDrawingActive] = useState(false);
  const [brushColor, setBrushColor] = useState('#fbbf24');
  const [brushWidth, setBrushWidth] = useState(4);

  const [instrumentTracks, setInstrumentTracks] = useState<InstrumentTrack[]>([
      { id: '1', name: 'Main Vocal', type: 'Vocal', volume: 90, isMuted: false },
      { id: '2', name: 'Drums', type: 'Drum', volume: 75, isMuted: false }
  ]);
  const [composition, setComposition] = useState<any>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [savedTracks, setSavedTracks] = useState<SavedTrack[]>(() => JSON.parse(localStorage.getItem('xau_saved_music_tracks') || '[]'));
  const [selectedVideoTrackId, setSelectedVideoTrackId] = useState('none');

  useEffect(() => {
    (async () => setHasApiKey(await (window as any).aistudio.hasSelectedApiKey()))();
  }, []);

  const handleSelectKey = async () => { await (window as any).aistudio.openSelectKey(); setHasApiKey(true); };

  const startDrawing = (e: any) => {
    if (!drawingActive) return;
    setIsDrawing(true);
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const rect = canvasRef.current!.getBoundingClientRect();
    const x = (e.clientX || e.touches?.[0].clientX) - rect.left;
    const y = (e.clientY || e.touches?.[0].clientY) - rect.top;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineWidth = brushWidth; ctx.lineCap = 'round'; ctx.strokeStyle = brushColor; ctx.shadowBlur = brushWidth > 2 ? 8 : 0; ctx.shadowColor = brushColor;
  };

  const draw = (e: any) => {
    if (!isDrawing || !drawingActive) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const rect = canvasRef.current!.getBoundingClientRect();
    const x = (e.clientX || e.touches?.[0].clientX) - rect.left;
    const y = (e.clientY || e.touches?.[0].clientY) - rect.top;
    ctx.lineTo(x, y); ctx.stroke();
  };

  const clearDrawing = () => {
    const ctx = canvasRef.current?.getContext('2d');
    ctx?.clearRect(0, 0, canvasRef.current!.width, canvasRef.current!.height);
  };

  const getMergedImage = async (): Promise<{ data: string; mimeType: string } | undefined> => {
      if (!imageFile) return undefined;
      const base64 = await new Promise<string>((res) => {
          const reader = new FileReader(); reader.readAsDataURL(imageFile);
          reader.onload = () => res((reader.result as string).split(',')[1]);
      });
      if (!canvasRef.current) return { data: base64, mimeType: imageFile.type };
      const off = document.createElement('canvas'); const img = new Image(); img.src = previewUrl!;
      await new Promise(r => img.onload = r);
      off.width = img.width; off.height = img.height; const ctx = off.getContext('2d');
      ctx?.drawImage(img, 0, 0); ctx?.drawImage(canvasRef.current, 0, 0, canvasRef.current.width, canvasRef.current.height, 0, 0, off.width, off.height);
      return { data: off.toDataURL('image/png').split(',')[1], mimeType: 'image/png' };
  };

  const handleAction = async () => {
    if (!activeTool) return;

    // Pro Image and Veo models require mandatory API key selection
    const highTierModels = ['video', 'upscaler', 'extender', 'music_producer', 'ai_image', 'ai_app', 'ai_website'];
    if (highTierModels.includes(activeTool) && !(await (window as any).aistudio.hasSelectedApiKey())) {
        await (window as any).aistudio.openSelectKey();
        // Proceed as if key selection was successful
    }

    setIsProcessing(true);
    setMarkdownResult(null);
    setVideoResult(null);
    setResultImage(null);
    setComposition(null);

    try {
      if (activeTool === 'ai_image') {
          const res = await generateAiImage(inputText || "Vibrant gold landscape");
          setResultImage(res);
      } else if (activeTool === 'ai_app') {
          const res = await generateAiApp(inputText || "A simple stock tracking app");
          setMarkdownResult(res);
      } else if (activeTool === 'ai_website') {
          const res = await generateAiWebsite(inputText || "A landing page for a gold trading platform");
          setMarkdownResult(res);
          const htmlMatch = res.match(/```html\n([\s\S]*?)```/);
          if (htmlMatch) setWebsiteHtml(htmlMatch[1]);
      } else if (activeTool === 'music_producer') {
          const res = await composeMusicLyrics(inputText || "Market Anthem", selectedLanguage, instrumentTracks.map(t => t.name));
          setComposition(res);
          const vocal = await synthesizeVocalTrack(res.lyrics.map((l: any) => l.text).join(' '));
          if (vocal) setAudioPreviewUrl(URL.createObjectURL(new Blob([new Uint8Array(atob(vocal).split('').map(c => c.charCodeAt(0)))], { type: 'audio/pcm' })));
      } else if (activeTool === 'video') {
          const merged = await getMergedImage();
          const track = savedTracks.find(t => t.id === selectedVideoTrackId);
          let p = inputText || "Cinematic Gold Trading";
          if (selectedCamera) p += `. Camera: ${selectedCamera}.`;
          if (selectedVfx) p += `. VFX: ${selectedVfx}.`;
          // Added soundtrack prompt to main prompt and removed 5th argument to generateVideo to match its defined signature
          if (track?.soundtrackPrompt) p += ` Music Theme: ${track.soundtrackPrompt}`;
          const url = await generateVideo(p, setProgressMsg, merged, aspectRatio);
          setVideoResult(url);
      } else if (activeTool === 'upscaler') {
          if (!imageFile) throw new Error("Upload source.");
          const base64 = await new Promise<string>(r => { const rd = new FileReader(); rd.readAsDataURL(imageFile); rd.onload = () => r((rd.result as string).split(',')[1]); });
          const apiKey = socialService.getSystemSettings().geminiApiKey || process.env.API_KEY;
          const ai = new GoogleGenAI({ apiKey: apiKey || "" });
          const res = await ai.models.generateContent({ model: 'gemini-3-pro-image-preview', contents: { parts: [{ inlineData: { data: base64, mimeType: imageFile.type } }, { text: "Upscale 4K." }] }, config: { imageConfig: { imageSize: upscaleSize, aspectRatio: "1:1" } } });
          const part = res.candidates?.[0]?.content?.parts.find(p => p.inlineData);
          if (part?.inlineData) setResultImage(`data:${part.inlineData.mimeType};base64,${part.inlineData.data}`);
      }
    } catch (e: any) {
      if (String(e).includes("API_KEY_INVALID") || String(e).includes("Requested entity was not found")) {
          await (window as any).aistudio.openSelectKey();
      } else {
          toast.error(`Error: ${e.message}`);
      }
    } finally { setIsProcessing(false); setProgressMsg(""); }
  };

  const renderToolControls = () => {
      switch(activeTool) {
          case 'music_producer': return (
              <div className="space-y-6">
                  <div className="bg-slate-900/50 p-6 rounded-2xl border border-slate-700 space-y-4">
                      <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block">Composition Language</label>
                      <div className="flex flex-wrap gap-2">
                          {LANGUAGES.map(lang => (
                              <button 
                                key={lang.id} 
                                onClick={() => setSelectedLanguage(lang.label)}
                                className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase border transition-all flex items-center gap-2 ${selectedLanguage === lang.label ? 'bg-pink-600 border-pink-500 text-white shadow-lg' : 'bg-slate-800 border-slate-700 text-slate-500 hover:text-slate-300'}`}
                              >
                                  <span>{lang.icon}</span>
                                  {lang.label}
                              </button>
                          ))}
                      </div>
                  </div>
                  <div className="bg-slate-900/80 p-8 rounded-[2rem] border border-slate-700/50 space-y-6 shadow-inner">
                      <h5 className="text-[10px] font-black text-pink-500 uppercase tracking-widest">Suno v5 Multi-Track Engine</h5>
                      <div className="space-y-4 max-h-60 overflow-y-auto custom-scrollbar pr-2">
                          {instrumentTracks.map(t => (
                              <div key={t.id} className="flex items-center gap-4 bg-slate-800 border border-slate-700 p-4 rounded-2xl">
                                  <div className="w-24 truncate font-black text-[10px] text-slate-300 uppercase">{t.name}</div>
                                  <input type="range" className="flex-grow accent-pink-500" value={t.volume} onChange={e => setInstrumentTracks(prev => prev.map(tr => tr.id === t.id ? {...tr, volume: parseInt(e.target.value)} : tr))} />
                                  <button onClick={() => setInstrumentTracks(prev => prev.map(tr => tr.id === t.id ? {...tr, isMuted: !tr.isMuted} : tr))} className={`px-2 py-1 rounded-lg text-[8px] font-black border ${t.isMuted ? 'bg-red-900 border-red-500 text-red-500' : 'bg-slate-700 border-slate-600 text-slate-400'}`}>MUTE</button>
                              </div>
                          ))}
                      </div>
                  </div>
              </div>
          );
          case 'video': return (
              <div className="space-y-6">
                  <div className="bg-slate-900/50 p-6 rounded-2xl border border-slate-700 space-y-4">
                      <label className="text-[9px] font-black text-slate-500 uppercase">Camera & VFX Modules</label>
                      <div className="flex flex-wrap gap-2">
                          {VIDEO_CAMERA_DIRECTIVES.map(c => <button key={c.label} onClick={() => setSelectedCamera(selectedCamera === c.value ? '' : c.value)} className={`px-3 py-1.5 rounded-lg text-[8px] font-black border ${selectedCamera === c.value ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-500'}`}>{c.label}</button>)}
                          {VIDEO_VFX_DIRECTIVES.map(v => <button key={v.label} onClick={() => setSelectedVfx(selectedVfx === v.value ? '' : v.value)} className={`px-3 py-1.5 rounded-lg text-[8px] font-black border ${selectedVfx === v.value ? 'bg-purple-600 border-purple-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-500'}`}>{v.label}</button>)}
                      </div>
                  </div>
                  {previewUrl && (
                      <div className="bg-slate-900/50 p-6 rounded-2xl border border-slate-700 space-y-4">
                          <label className="text-[9px] font-black text-slate-500 uppercase">Neural Trend Sketch</label>
                          <div className="flex items-center gap-4">
                              <div className="flex gap-2">
                                  {['#fbbf24', '#ef4444', '#3b82f6', '#ffffff'].map(c => <button key={c} onClick={() => setBrushColor(c)} className={`w-6 h-6 rounded-full border-2 ${brushColor === c ? 'border-white scale-110' : 'border-transparent opacity-60'}`} style={{ backgroundColor: c }} />)}
                              </div>
                              <input type="range" min="1" max="15" value={brushWidth} onChange={e => setBrushWidth(parseInt(e.target.value))} className="flex-grow accent-blue-500" />
                              <button onClick={() => setDrawingActive(!drawingActive)} className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase border ${drawingActive ? 'bg-yellow-500 border-yellow-400 text-slate-900' : 'bg-slate-800 border-slate-700 text-slate-500'}`}>{drawingActive ? 'Confirm' : 'Sketch'}</button>
                              <button onClick={clearDrawing} className="p-2 bg-red-600/20 text-red-500 rounded-xl text-[9px] font-black uppercase">Clear</button>
                          </div>
                      </div>
                  )}
              </div>
          );
          default: return null;
      }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-16 animate-fade-in pb-20 select-none">
      <SEO 
          title="Super AI Studio | Multimodal Creation" 
          description="Advanced AI tools for video generation, music production, and image upscaling powered by Gemini." 
      />
      <div className="flex flex-col md:flex-row items-center justify-between gap-10 border-b border-slate-800 pb-12">
        <h2 className="text-5xl font-black text-white flex items-center gap-6 tracking-tighter uppercase">
            <div className="w-16 h-16 bg-gradient-to-tr from-cyan-400 to-indigo-600 text-slate-900 rounded-[1.5rem] flex items-center justify-center shadow-2xl">Σ</div>
            {cms?.title || 'Super AI Studio'}
        </h2>
        {!hasApiKey && <button onClick={handleSelectKey} className="bg-slate-800 hover:bg-slate-700 text-white px-10 py-5 rounded-[1.5rem] font-black text-[10px] uppercase tracking-widest border border-slate-700 transition-all shadow-2xl">Sync AI Node</button>}
      </div>

      {!activeTool ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
          {TOOLS.map((t) => (
            <button key={t.id} onClick={() => { setActiveTool(t.id); setVideoResult(null); setResultImage(null); }} className="bg-slate-800/40 border border-slate-700 p-12 rounded-[3.5rem] text-left hover:border-cyan-500/50 hover:bg-slate-800/60 transition-all group overflow-hidden h-full shadow-2xl relative">
              <div className={`w-16 h-16 rounded-3xl bg-gradient-to-br ${t.color} flex items-center justify-center text-4xl mb-10 group-hover:scale-110 transition-all`}>{t.icon}</div>
              <h3 className="text-2xl font-black text-white mb-4 uppercase tracking-tighter group-hover:text-cyan-400">{t.title}</h3>
              <p className="text-slate-500 text-xs font-medium leading-relaxed uppercase tracking-widest opacity-80">{t.desc}</p>
            </button>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 animate-fade-in">
            <div className="space-y-8">
                <div className="bg-slate-800 border border-slate-700 rounded-[3rem] p-12 shadow-3xl">
                    <button onClick={() => setActiveTool(null)} className="text-slate-500 hover:text-white flex items-center gap-4 text-[10px] font-black uppercase mb-8">← Back to Tools</button>
                    {renderToolControls()}
                    <div className="mt-8">
                        {['video', 'upscaler', 'editor'].includes(activeTool) && (
                            <div className="h-72 border-2 border-dashed border-slate-700 rounded-[2rem] flex flex-col items-center justify-center bg-slate-950/40 relative mb-8 overflow-hidden group">
                                {previewUrl ? (
                                    <div className="relative w-full h-full">
                                        <img src={previewUrl} className="w-full h-full object-contain" />
                                        {activeTool === 'video' && <canvas ref={canvasRef} width={800} height={450} onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={() => setIsDrawing(false)} onTouchStart={startDrawing} onTouchMove={draw} onTouchEnd={() => setIsDrawing(false)} className={`absolute inset-0 w-full h-full ${drawingActive ? 'cursor-crosshair z-20' : 'pointer-events-none'}`} />}
                                    </div>
                                ) : (
                                    <div className="text-center opacity-20"><span className="text-6xl block mb-2">🖼️</span><span className="text-[10px] font-black uppercase">Drop Asset</span></div>
                                )}
                                <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" onChange={e => { const f = e.target.files?.[0]; if(f) { setImageFile(f); setPreviewUrl(URL.createObjectURL(f)); } }} />
                            </div>
                        )}
                        <textarea value={inputText} onChange={e => setInputText(e.target.value)} placeholder="Neural prompt logic..." className="w-full bg-slate-950 border border-slate-800 rounded-3xl p-8 text-sm text-slate-200 focus:border-cyan-500/50 outline-none h-48 shadow-inner" />
                    </div>
                </div>
                <button disabled={isProcessing} onClick={handleAction} className={`w-full py-10 rounded-[2.5rem] font-black text-sm uppercase tracking-[0.5em] transition-all bg-gradient-to-r ${TOOLS.find(t => t.id === activeTool)?.color} text-white shadow-2xl active:scale-95 disabled:opacity-30`}>
                    {isProcessing ? `SYNTHESIZING: ${progressMsg}` : 'DEPLOY NEURAL LOGIC'}
                </button>
            </div>
            <div className="bg-slate-900 border border-slate-700 rounded-[3rem] p-12 min-h-[600px] flex items-center justify-center shadow-3xl overflow-hidden relative">
                {isProcessing ? <div className="animate-spin text-6xl">🌀</div> : videoResult ? <video src={videoResult} controls autoPlay className="max-h-full rounded-2xl shadow-2xl" /> : resultImage ? <img src={resultImage} className="max-h-full rounded-2xl shadow-2xl" /> : activeTool === 'ai_website' && websiteHtml ? (
                    <div className="w-full h-full flex flex-col space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                            <h4 className="text-[10px] font-black text-cyan-500 uppercase tracking-widest">Neural Preview Node</h4>
                            <div className="flex gap-2">
                                <button onClick={() => setWebsiteHtml(null)} className="px-3 py-1 bg-slate-800 border border-slate-700 rounded-lg text-[8px] font-black text-slate-400 uppercase">View Code</button>
                                <button onClick={() => {
                                    const blob = new Blob([websiteHtml], { type: 'text/html' });
                                    const url = URL.createObjectURL(blob);
                                    window.open(url, '_blank');
                                }} className="px-3 py-1 bg-cyan-600 border border-cyan-500 rounded-lg text-[8px] font-black text-white uppercase">Full Page</button>
                            </div>
                        </div>
                        <div className="flex-grow bg-white rounded-2xl overflow-hidden shadow-2xl">
                            <iframe 
                                title="AI Website Preview"
                                srcDoc={`
                                    <!DOCTYPE html>
                                    <html>
                                        <head>
                                            <meta charset="UTF-8">
                                            <meta name="viewport" content="width=device-width, initial-scale=1.0">
                                            <script src="https://unpkg.com/@tailwindcss/browser@4"></script>
                                            <style>
                                                body { margin: 0; padding: 0; }
                                                ::-webkit-scrollbar { width: 8px; }
                                                ::-webkit-scrollbar-track { background: #f1f1f1; }
                                                ::-webkit-scrollbar-thumb { background: #888; border-radius: 4px; }
                                                ::-webkit-scrollbar-thumb:hover { background: #555; }
                                            </style>
                                        </head>
                                        <body>
                                            ${websiteHtml}
                                        </body>
                                    </html>
                                `}
                                className="w-full h-full border-none"
                            />
                        </div>
                    </div>
                ) : markdownResult ? <div className="p-8 h-full w-full overflow-y-auto custom-scrollbar prose prose-invert max-w-none">
                    <ReactMarkdown>{markdownResult}</ReactMarkdown>
                    {activeTool === 'ai_website' && !websiteHtml && (
                        <div className="mt-8 pt-8 border-t border-slate-800">
                             <button onClick={() => {
                                 const htmlMatch = markdownResult.match(/```html\n([\s\S]*?)```/);
                                 if (htmlMatch) setWebsiteHtml(htmlMatch[1]);
                             }} className="w-full py-4 bg-cyan-600/20 border border-cyan-500/30 text-cyan-400 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-cyan-600/30 transition-all">
                                 Launch Live Preview
                             </button>
                        </div>
                    )}
                </div> : composition ? <div className="p-8 h-full w-full overflow-y-auto custom-scrollbar space-y-8">
                    <div className="text-center">
                        <h3 className="text-4xl font-black text-white uppercase tracking-tighter leading-none mb-3">{composition.title}</h3>
                        <div className="flex justify-center gap-4 items-center">
                            <span className="bg-pink-600 text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest">{composition.genre}</span>
                            <span className="text-slate-500 font-mono text-xs">{composition.bpm} BPM</span>
                        </div>
                    </div>
                    <div className="space-y-6">
                        <h5 className="text-[10px] font-black text-pink-500 uppercase tracking-[0.3em] border-l-2 border-pink-500 pl-4">Lyrics ({selectedLanguage})</h5>
                        <div className="bg-slate-800/50 p-8 rounded-3xl border border-slate-700 space-y-8 font-serif leading-relaxed">
                            {composition.lyrics.map((l: any, i: number) => (
                                <div key={i}>
                                    <span className="text-[9px] font-black text-slate-600 uppercase mb-3 block tracking-widest">[{l.part}]</span>
                                    <p className="text-lg text-slate-200 whitespace-pre-wrap">{l.text}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div> : <div className="opacity-10 text-[10rem] grayscale">📡</div>}
            </div>
        </div>
      )}
    </div>
  );
};

export default SuperAiPage;
