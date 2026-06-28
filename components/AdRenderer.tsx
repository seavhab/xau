
import React, { useEffect, useRef } from 'react';
import { AdConfig } from '../types';

interface AdRendererProps {
  ad: AdConfig;
  className?: string;
}

const AdRenderer: React.FC<AdRendererProps> = ({ ad, className = "" }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current || !ad.active) return;

    // Clear and re-render ad content
    containerRef.current.innerHTML = ad.code;

    // Manually execute scripts because innerHTML doesn't trigger them
    const scripts = containerRef.current.querySelectorAll('script');
    scripts.forEach((oldScript) => {
      const newScript = document.createElement('script');
      // Added Attr type annotation to 'attr' to fix Property 'name'/'value' does not exist on type 'unknown' error
      Array.from(oldScript.attributes).forEach((attr: Attr) => 
        newScript.setAttribute(attr.name, attr.value)
      );
      newScript.textContent = oldScript.textContent;
      oldScript.parentNode?.replaceChild(newScript, oldScript);
    });
  }, [ad.code, ad.active]);

  if (!ad.active) return null;

  return (
    <div 
        ref={containerRef} 
        className={`ad-container overflow-hidden rounded-xl bg-slate-900/40 border border-slate-700/50 flex items-center justify-center ${className}`}
        style={{ minHeight: '60px' }}
    />
  );
};

export default AdRenderer;
