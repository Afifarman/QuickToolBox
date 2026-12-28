'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const links = [
  { href: '/', label: 'Home' },
  { href: '/#all-tools', label: 'All Tools' },
  { href: '/student-tools', label: 'Student Tools' },
  { href: '/file-converter', label: 'PDF & Files' },
  { href: '/photo-studio', label: 'Photo Studio' },
  { href: '/ai-platform', label: 'AI Tools' },
  { href: '/jarvis', label: 'JARVIS' },
];

export default function SiteHeader() {
  const pathname = usePathname() || '/';
  return (
    <header className="qt-site-header">
      <Link className="qt-site-brand" href="/" aria-label="QuickToolBox home">
        <span className="qt-site-mark"><img src="/quicktoolbox-mark.svg" alt="" width="42" height="42" /></span>
        <span>QuickToolBox</span><span className="qt-brand-dot" />
      </Link>
      <nav className="qt-site-nav" aria-label="Main navigation">
        {links.map(({ href, label }) => {
          const path = href.split('#')[0] || '/';
          const active = href === '/' ? pathname === '/' : pathname === path || pathname.startsWith(`${path}/`);
          return <Link key={href} href={href} aria-current={active ? 'page' : undefined} className={active ? 'is-active' : ''}>{label}</Link>;
        })}
      </nav>
    </header>
  );
}
