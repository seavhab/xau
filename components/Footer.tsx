import React from 'react';
import { Link } from 'react-router-dom';

const Footer: React.FC = () => {
  return (
    <footer className="bg-slate-900 border-t border-slate-800 py-12 mt-auto relative z-10">
      <div className="max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-yellow-500 overflow-hidden">
                <img src="https://xau.news/assets/img/xau%20news.png" alt="XAU.NEWS" className="w-full h-full object-contain p-0" />
              </div>
              <span className="text-lg font-black text-white tracking-tighter">XAU.NEWS</span>
            </div>
            <p className="text-slate-500 text-xs leading-relaxed">
              The world's first AI-powered gold intelligence terminal. Real-time scanning, institutional-grade analysis, and predictive signals for XAU/USD.
            </p>
          </div>
          
          <div>
            <h4 className="text-white text-[10px] font-black uppercase tracking-[0.2em] mb-6">Intelligence</h4>
            <ul className="space-y-3">
              <li><Link to="/" className="text-slate-500 hover:text-amber-500 text-xs transition-colors">Market Scanner</Link></li>
              <li><Link to="/news" className="text-slate-500 hover:text-amber-500 text-xs transition-colors">AI News Desk</Link></li>
              <li><Link to="/intelligence" className="text-slate-500 hover:text-amber-500 text-xs transition-colors">XAU Intelligence</Link></li>
              <li><Link to="/super_ai" className="text-slate-500 hover:text-amber-500 text-xs transition-colors">Super AI Analysis</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-white text-[10px] font-black uppercase tracking-[0.2em] mb-6">Tools</h4>
            <ul className="space-y-3">
              <li><Link to="/economic_calendar" className="text-slate-500 hover:text-amber-500 text-xs transition-colors">Economic Calendar</Link></li>
              <li><Link to="/live_map" className="text-slate-500 hover:text-amber-500 text-xs transition-colors">Live Market Map</Link></li>
              <li><Link to="/rss" className="text-slate-500 hover:text-amber-500 text-xs transition-colors">RSS Feed</Link></li>
              <li><Link to="/premium" className="text-slate-500 hover:text-amber-500 text-xs transition-colors">Premium Store</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-white text-[10px] font-black uppercase tracking-[0.2em] mb-6">Legal</h4>
            <ul className="space-y-3">
              <li><a href="#" className="text-slate-500 hover:text-amber-500 text-xs transition-colors">Privacy Policy</a></li>
              <li><a href="#" className="text-slate-500 hover:text-amber-500 text-xs transition-colors">Terms of Service</a></li>
              <li><a href="#" className="text-slate-500 hover:text-amber-500 text-xs transition-colors">Risk Disclosure</a></li>
              <li><Link to="/admin" className="text-slate-500 hover:text-amber-500 text-xs transition-colors">Admin Panel</Link></li>
            </ul>
          </div>
        </div>
        
        <div className="mt-12 pt-8 border-t border-slate-800 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-slate-600 text-[10px] font-medium uppercase tracking-widest">
            &copy; 2026 XAU.NEWS - ALL RIGHTS RESERVED
          </p>
          <div className="flex items-center gap-6">
            <a href="https://twitter.com/xaunews" target="_blank" rel="noopener noreferrer" className="text-slate-600 hover:text-white transition-colors">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.84 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/></svg>
            </a>
            <a href="https://telegram.me/xaunews" target="_blank" rel="noopener noreferrer" className="text-slate-600 hover:text-white transition-colors">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.894 8.221l-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.446 1.394c-.14.14-.26.26-.53.26l.215-3.048 5.548-5.013c.24-.213-.054-.334-.373-.121l-6.86 4.319-2.96-.924c-.64-.203-.658-.64.135-.954l11.566-4.458c.538-.196 1.006.128.832.941z"/></svg>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
