
import React from 'react';
import { Helmet } from 'react-helmet-async';
import { socialService } from '../services/socialService';

interface SEOProps {
  title: string;
  description: string;
  keywords?: string;
  canonical?: string;
  image?: string;
  type?: 'website' | 'article';
}

const SEO: React.FC<SEOProps> = ({ 
  title, 
  description, 
  keywords, 
  canonical, 
  image = 'https://xau.news/og-image.jpg', 
  type = 'website' 
}) => {
  const settings = socialService.getSystemSettings();
  
  // Determine the exact title to display. 
  // If it already includes the brand, use it as is.
  const finalTitle = title.toLowerCase().includes('xau.news') 
      ? title 
      : `${title} | XAU.NEWS`;

  const finalCanonical = canonical || window.location.href;

  return (
    <Helmet>
      {/* Basic Meta Tags */}
      <title>{finalTitle}</title>
      <meta name="description" content={description} />
      {keywords && <meta name="keywords" content={keywords} />}
      <link rel="canonical" href={finalCanonical} />
      {settings.faviconUrl && <link rel="shortcut icon" href={settings.faviconUrl} />}

      {/* Open Graph Meta Tags */}
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content={type} />
      <meta property="og:image" content={image} />
      <meta property="og:url" content={window.location.href} />
      <meta property="og:site_name" content="xau.news" />

      {/* Twitter Meta Tags */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />
    </Helmet>
  );
};

export default SEO;
