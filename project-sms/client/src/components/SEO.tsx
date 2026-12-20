import { useEffect } from 'react';
import { renderHead, type Seo } from '../seo/instituteSeo';

/** Replaces the page's search tags with this institute's. The server sends the same ones first. */
const SEO = ({ seo }: { seo: Seo }) => {
  const head = renderHead(seo);
  useEffect(() => {
    document.head.querySelectorAll('[data-seo], link[rel~="icon"], link[rel="apple-touch-icon"]').forEach((el) => {
      // Keep the default icons unless the institute has its own.
      if (el.hasAttribute('data-seo') || head.includes('rel="icon"')) el.remove();
    });
    document.head.insertAdjacentHTML('beforeend', head);
  }, [head]);
  return null;
};

export default SEO;
