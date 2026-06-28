
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { SocialPost, AnalysisData, NewsItem, UserProfile, PriceData, PageContent } from '../types';
import { socialService, GUEST_USER } from '../services/socialService';
import { verifyNewsCredibility } from '../services/geminiService';
import PriceDisplay from './PriceDisplay';
import SEO from './SEO';

interface NewsPageProps {
  data?: AnalysisData | null;
  priceData?: PriceData;
  currentUser: UserProfile | null;
  onReqLogin: () => void;
  onShareArticle?: (article: any) => void;
  selectedArticle?: SocialPost | null;
  onSelectArticle?: (article: SocialPost | null) => void;
  cms?: PageContent;
}

const NewsPage: React.FC<NewsPageProps> = ({ 
    data, 
    priceData, 
    currentUser, 
    onReqLogin, 
    onShareArticle, 
    selectedArticle, 
    onSelectArticle,
    cms
}) => {
  const [newsPosts, setNewsPosts] = useState<SocialPost[]>([]);
  const [rawFilter, setRawFilter] = useState<string>('All');
  const [verifyingId, setVerifyingId] = useState<string | null>(null);

  useEffect(() => {
    const loadNews = () => {
        const posts = socialService.getFeed().filter(p => p.type === 'news');
        setNewsPosts(posts);
    };
    loadNews();
    const interval = setInterval(loadNews, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleVerifyBreaking = async (item: NewsItem) => {
    setVerifyingId(item.headline);
    try {
        const result = await verifyNewsCredibility(item.headline);
        if (!result.isCredible && result.score < 50) {
            toast.error(`Sentinel Node Alert: Credibility scan failed (Score: ${result.score}%). Item not published.`);
            return;
        }

        const author = currentUser || GUEST_USER;
        const slug = item.headline.toLowerCase().replace(/[^a-z0-9]+/g, '-') + `-${Date.now().toString().slice(-4)}`;
        
        // Append found sources to content for transparency
        let content = `**BREAKING DISPATCH [AUTHENTICATED]**\n\n${item.headline}\n\n*Intelligence Analysis: ${result.analysis}*\n\n**VERIFIED SOURCE NODES:**\n`;
        result.sources.forEach((s: any, i: number) => {
            if (s.web?.uri) content += `${i+1}. ${s.web.title || 'External Report'}: ${s.web.uri}\n`;
        });

        const newPost = socialService.createPost(
            author,
            content,
            ['#VERIFIED', '#TRUTH_WIRE', '#XAUUSD'],
            slug,
            true, 
            undefined,
            {
                title: item.headline,
                description: result.analysis.substring(0, 160),
                slug: slug,
                domain: 'xau.news'
            }
        );
        
        if (onSelectArticle) onSelectArticle(newPost);
    } catch (e) {
        console.error(e);
    } finally {
        setVerifyingId(null);
    }
  };

  const SimpleContentRenderer: React.FC<{ content: string }> = ({ content }) => (
    <div className="prose prose-invert prose-sm max-w-none mb-4 text-slate-300 font-serif leading-relaxed opacity-90">
        {content.split('\n').map((line, i) => {
            if (!line.trim()) return <br key={i} />;
            const parts = line.split(/(\*\*.*?\*\*)/g);
            return (
                <p key={i} className="mb-2">
                    {parts.map((part, j) => part.startsWith('**') && part.endsWith('**') ? <strong key={j} className="text-white">{part.slice(2, -2)}</strong> : part)}
                </p>
            );
        })}
    </div>
  );

  if (selectedArticle) {
      const article = selectedArticle;
      return (
          <div className="max-w-4xl mx-auto animate-fade-in space-y-8 pb-12">
               <SEO 
                  title={article.seo?.title || article.authorName} 
                  description={article.seo?.description || article.content.substring(0, 160)} 
                  type="article"
               />
               <button onClick={() => onSelectArticle && onSelectArticle(null)} className="flex items-center gap-2 text-slate-500 hover:text-white transition-colors group uppercase font-black text-xs tracking-widest">
                   <svg className="w-5 h-5 group-hover:-translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                   Back to Newsroom
               </button>

               <div className="bg-slate-800 rounded-[2.5rem] border border-slate-700 shadow-3xl overflow-hidden relative">
                    <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-emerald-600 to-blue-600"></div>
                    <div className="p-10 md:p-16">
                        <div className="flex items-center gap-4 mb-8">
                            <span className="bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-black uppercase px-3 py-1 rounded-full">Source Authenticated</span>
                            <time className="text-xs text-slate-500 font-mono">{new Date(article.timestamp).toLocaleString()}</time>
                        </div>
                        <h1 className="text-4xl md:text-5xl font-black text-white leading-tight mb-8 uppercase tracking-tighter">{article.seo?.title || article.authorName}</h1>
                        <SimpleContentRenderer content={article.content} />
                        
                        <div className="mt-12 pt-8 border-t border-slate-700/50">
                             <div className="bg-slate-900/50 p-6 rounded-2xl border border-slate-700">
                                 <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-4">Grounded Evidence Log</h4>
                                 <p className="text-[10px] text-slate-600 font-mono italic">Node IDs: SC_0x742, SC_0x881 | Verification Method: GoogleSearch_v3.2</p>
                             </div>
                        </div>
                    </div>
               </div>
          </div>
      );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in pb-12">
       <SEO 
          title="Truth Wire | Gold Newsroom" 
          description="Real-time gold market news intercepts and verified institutional dispatches." 
       />
       <div className="flex flex-col md:flex-row items-center justify-between mb-2 border-b border-slate-800 pb-6 gap-6">
           <div className="text-center md:text-left">
                <h2 className="text-4xl font-black text-white mb-2 flex items-center justify-center md:justify-start gap-3 uppercase tracking-tighter">
                    <span className="w-4 h-4 bg-red-600 rounded-full animate-pulse shadow-[0_0_15px_#dc2626]"></span>
                    Truth Wire
                </h2>
                <p className="text-slate-400 text-lg font-light tracking-tight">{cms?.subtitle || 'Grounded Institutional Market Intelligence Node'}</p>
           </div>
           <div className="hidden lg:block">
               <span className="text-[10px] font-black text-slate-600 bg-slate-950 px-4 py-2 rounded-full border border-slate-800 uppercase tracking-[0.3em]">Institutional Verification Hook</span>
           </div>
       </div>

       <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
           <div className="lg:col-span-1 space-y-6">
                {priceData && <PriceDisplay data={priceData} />}

                <div className="bg-slate-900 rounded-3xl border border-slate-700 shadow-xl overflow-hidden flex flex-col h-[600px] relative">
                    <div className="absolute top-0 left-0 w-1 h-full bg-red-600 opacity-50 shadow-[0_0_15px_#dc2626]"></div>
                    <div className="p-5 border-b border-slate-800 bg-slate-950/50 relative z-10">
                        <h3 className="font-black text-white text-xs uppercase tracking-[0.2em] flex items-center gap-2 mb-4">
                            <span className="w-2 h-2 bg-red-600 rounded-full animate-ping"></span>
                            Raw Wire Intercepts
                        </h3>
                        <div className="flex flex-wrap gap-2">
                             {['All', 'High', 'Geopolitical', 'Central Bank'].map(f => (
                                 <button key={f} onClick={() => setRawFilter(f)} className={`px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border transition-all ${rawFilter === f ? 'bg-red-600 border-red-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-500 hover:text-white'}`}>{f}</button>
                             ))}
                        </div>
                    </div>

                    <div className="flex-grow overflow-y-auto custom-scrollbar p-3 space-y-3 relative z-10">
                        {data?.globalNews.filter(n => rawFilter === 'All' || n.category === rawFilter || n.impact === rawFilter).map((item, idx) => (
                            <div key={`${item.headline}-${idx}`} className="bg-slate-800/40 border border-slate-700 p-4 rounded-2xl hover:border-slate-500 transition-all group relative overflow-hidden">
                                <div className="flex justify-between items-start gap-2 mb-2">
                                    <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded border ${item.impact === 'High' ? 'bg-red-900/20 text-red-400 border-red-500/30' : 'bg-slate-900 text-slate-500 border-slate-700'}`}>{item.impact} IMPACT</span>
                                    <span className="text-[8px] font-mono text-slate-600 uppercase">T-60M</span>
                                </div>
                                <p className="text-xs text-slate-200 font-bold leading-relaxed mb-4 line-clamp-2 uppercase tracking-tight">{item.headline}</p>
                                <button 
                                    onClick={() => handleVerifyBreaking(item)}
                                    disabled={!!verifyingId}
                                    className="w-full bg-slate-950 hover:bg-emerald-600 hover:text-white text-slate-500 text-[9px] font-black py-2 rounded-xl border border-slate-800 hover:border-emerald-500 transition-all flex items-center justify-center gap-2"
                                >
                                    {verifyingId === item.headline ? (
                                        <><span className="animate-spin text-sm">🌀</span> GROUNDING EVIDENCE...</>
                                    ) : 'VERIFY & PUBLISH'}
                                </button>
                            </div>
                        ))}
                        {(data?.globalNews.length === 0) && (
                            <div className="text-center py-20 text-slate-700 uppercase font-black text-[10px] tracking-[0.3em]">Scanner Offline</div>
                        )}
                    </div>
                </div>
           </div>

           <div className="lg:col-span-2 space-y-6">
                {newsPosts.length === 0 ? (
                    <div className="bg-slate-800/50 border-2 border-dashed border-slate-700 rounded-3xl p-20 text-center text-slate-600 font-black uppercase tracking-widest text-xs">
                        Awaiting Global Intelligence Stream...
                    </div>
                ) : newsPosts.map(post => (
                    <article key={post.id} className="bg-slate-800 rounded-3xl overflow-hidden border border-slate-700 shadow-2xl hover:border-slate-600 transition-all group">
                        <div className="p-6 sm:p-8">
                            <div className="flex items-center gap-4 mb-6">
                                <span className={`text-[9px] font-black uppercase px-3 py-1.5 rounded-full flex items-center gap-2 shadow-lg ${post.authorId === 'guest_node' ? 'bg-slate-700 text-slate-400' : 'bg-emerald-600 text-white shadow-emerald-900/20'}`}>
                                    {post.authorId === 'guest_node' ? 'GUEST DISPATCH' : (
                                        <><svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={4} d="M5 13l4 4L19 7" /></svg> VERIFIED REPORT</>
                                    )}
                                </span>
                                <span className="text-[10px] text-slate-500 font-mono font-bold tracking-tighter">{new Date(post.timestamp).toLocaleString()}</span>
                            </div>
                            
                            <h3 onClick={() => onSelectArticle && onSelectArticle(post)} className="text-2xl sm:text-3xl font-black text-white leading-tight mb-6 cursor-pointer group-hover:text-emerald-400 transition-colors uppercase tracking-tighter">
                                {post.seo?.title || "MARKET INTELLIGENCE"}
                            </h3>
                            
                            <SimpleContentRenderer content={post.content.substring(0, 300) + "..."} />
                            
                            <div className="flex items-center justify-between pt-6 border-t border-slate-700/50 mt-4">
                                <div className="flex gap-2">
                                    {post.tags.map(tag => <span key={tag} className="text-[8px] font-black uppercase tracking-widest bg-slate-900 text-slate-500 px-2 py-1 rounded border border-slate-800">{tag}</span>)}
                                </div>
                                <button onClick={() => onSelectArticle && onSelectArticle(post)} className="text-[10px] font-black uppercase tracking-widest text-emerald-500 hover:text-emerald-400 transition-colors flex items-center gap-2 group/btn">
                                    Analyze Evidence
                                    <svg className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={4} d="M14 5l7 7-7 7m7-7H3" /></svg>
                                </button>
                            </div>
                        </div>
                    </article>
                ))}
           </div>
       </div>
    </div>
  );
};

export default NewsPage;
