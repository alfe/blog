import type { AnchorHTMLAttributes } from 'react';

export default function Link({
  href,
  children,
  ...attributes
}: AnchorHTMLAttributes<HTMLAnchorElement>) {
  const url = href?.startsWith('/') ? new URL(href, 'https://blog.alfebelow.com') : undefined;
  return (
    <a {...attributes} href={url ? url.pathname + url.search + url.hash : href}>
      {children}
    </a>
  );
}
