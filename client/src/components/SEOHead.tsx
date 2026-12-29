import { useEffect } from 'react';

// Ordering pages are noindex and get their head tags from the server; only the tab title changes here.
export default function SEOHead({ title }: { title: string }) {
  useEffect(() => {
    document.title = title;
  }, [title]);
  return null;
}
