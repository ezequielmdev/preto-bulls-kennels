import { useEffect } from 'react';
import { BRAND_CONSTANTS } from '@/config/env';

interface SeoOptions {
  title: string;
  description?: string;
  image?: string | null;
  type?: 'website' | 'article' | 'product';
  noIndex?: boolean;
  jsonLd?: Record<string, unknown> | null;
}

function setMetaTag(selector: string, attribute: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attribute, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function useSeo({ title, description, image, type = 'website', noIndex = false, jsonLd }: SeoOptions) {
  useEffect(() => {
    const fullTitle = title.includes(BRAND_CONSTANTS.brandName)
      ? title
      : `${title} | ${BRAND_CONSTANTS.brandName}`;
    document.title = fullTitle;

    const desc =
      description ??
      `${BRAND_CONSTANTS.brandName} — ${BRAND_CONSTANTS.subtitle} em ${BRAND_CONSTANTS.location}.`;

    setMetaTag('meta[name="description"]', 'name', 'description', desc);
    setMetaTag('meta[property="og:title"]', 'property', 'og:title', fullTitle);
    setMetaTag('meta[property="og:description"]', 'property', 'og:description', desc);
    setMetaTag('meta[property="og:type"]', 'property', 'og:type', type);
    setMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', fullTitle);
    setMetaTag('meta[name="twitter:description"]', 'name', 'twitter:description', desc);
    setMetaTag('meta[name="robots"]', 'name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow');

    if (image) {
      setMetaTag('meta[property="og:image"]', 'property', 'og:image', image);
      setMetaTag('meta[name="twitter:image"]', 'name', 'twitter:image', image);
    }

    const scriptId = 'pbk-jsonld-structured';
    const existingScript = document.getElementById(scriptId);
    if (jsonLd) {
      const script = existingScript ?? document.createElement('script');
      script.id = scriptId;
      script.setAttribute('type', 'application/ld+json');
      script.textContent = JSON.stringify(jsonLd);
      if (!existingScript) {
        document.head.appendChild(script);
      }
    } else if (existingScript) {
      existingScript.remove();
    }
  }, [title, description, image, type, noIndex, jsonLd]);
}
