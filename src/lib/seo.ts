import { useEffect } from 'react';

const ORIGIN = 'https://dotsafari.oussamafnh.com';

type Meta = {
  title: string;
  description: string;
  path: string;
};

const setContent = (selector: string, value: string) => {
  document.head.querySelector(selector)?.setAttribute('content', value);
};

export function useSeo({ title, description, path }: Meta) {
  useEffect(() => {
    const url = `${ORIGIN}${path}`;
    document.title = title;
    setContent('meta[name="description"]', description);
    setContent('meta[property="og:title"]', title);
    setContent('meta[property="og:description"]', description);
    setContent('meta[property="og:url"]', url);
    setContent('meta[name="twitter:title"]', title);
    setContent('meta[name="twitter:description"]', description);
    document.head.querySelector('link[rel="canonical"]')?.setAttribute('href', url);
  }, [title, description, path]);
}
