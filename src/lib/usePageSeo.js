import { useEffect } from 'react';
import { useContent } from './content';
import { pageSeo } from './seo';

/** Keeps the name and description of the page right while a visitor moves around the site. */
export default function usePageSeo(pathname) {
  const content = useContent();
  useEffect(() => {
    const { title, description, canonical } = pageSeo(content, pathname);
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', description);
    const link = document.querySelector('link[rel="canonical"]');
    if (link && canonical) link.href = new URL(encodeURI(canonical), link.href).href;
  }, [content, pathname]);
}
