'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

const CONSENT_KEY = 'qtb_analytics_consent_v1';
const NON_TOOL_PATHS = new Set([
  '/', '/jarvis', '/login', '/signup', '/register', '/reset-password',
  '/dashboard', '/profile', '/settings', '/history', '/favorites', '/saved',
  '/about', '/contact', '/privacy', '/terms', '/cookies', '/blog',
]);
const NON_TOOL_PREFIXES = ['/about', '/contact', '/privacy', '/terms', '/cookies', '/blog', '/category', '/categories', '/search', '/pricing', '/faq', '/help'];

function isToolPath(pathname) {
  if (!pathname || NON_TOOL_PATHS.has(pathname)) return false;
  if ([...NON_TOOL_PATHS, ...NON_TOOL_PREFIXES].some((prefix) => pathname === prefix || pathname.startsWith(prefix + '/'))) return false;
  return !['/admin', '/api', '/auth'].some((prefix) => pathname === prefix || pathname.startsWith(prefix + '/'));
}

function startAnalytics(measurementId) {
  if (typeof window === 'undefined' || window.__qtbGaStarted) return;
  window.__qtbGaStarted = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag(){ window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', measurementId, {
    send_page_view: false,
    anonymize_ip: true,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(measurementId);
  document.head.appendChild(script);
}

export default function GoogleAnalyticsTracker({ measurementId = '' }) {
  const pathname = usePathname();
  const [consent, setConsent] = useState('pending');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CONSENT_KEY);
      if (saved === 'granted' || saved === 'denied') setConsent(saved);
    } catch { setConsent('denied'); }
  }, []);

  useEffect(() => {
    if (!measurementId || consent !== 'granted') return;
    startAnalytics(measurementId);
  }, [measurementId, consent]);

  useEffect(() => {
    if (!measurementId || consent !== 'granted' || typeof window === 'undefined') return;
    startAnalytics(measurementId);
    if (typeof window.gtag !== 'function') return;

    const pagePath = pathname || '/';
    // React Strict Mode may replay effects on mount; emit one event per path transition.
    if (window.__qtbGaLastTrackedPath === pagePath) return;
    window.__qtbGaLastTrackedPath = pagePath;
    const pageLocation = window.location.origin + pagePath;

    window.gtag('event', 'page_view', {
      page_title: document.title,
      page_location: pageLocation,
      page_path: pagePath,
    });
    if (isToolPath(pagePath)) {
      window.gtag('event', 'tool_open', {
        tool_path: pagePath,
        page_path: pagePath,
        page_location: pageLocation,
        page_title: document.title,
      });
    }
  }, [measurementId, pathname, consent]);

  function choose(value) {
    try { window.localStorage.setItem(CONSENT_KEY, value); } catch {}
    setConsent(value);
  }

  if (!measurementId || consent !== 'pending') return null;
  return (
    <aside className="qt-analytics-consent" role="region" aria-label="Analytics consent">
      <p><strong>Help improve QuickToolBox.</strong> Allow anonymous Google Analytics measurement of page visits and tool-page opens. No analytics cookies are used unless you opt in.</p>
      <div>
        <button type="button" onClick={() => choose('denied')}>Decline</button>
        <button type="button" onClick={() => choose('granted')}>Allow analytics</button>
      </div>
    </aside>
  );
}
