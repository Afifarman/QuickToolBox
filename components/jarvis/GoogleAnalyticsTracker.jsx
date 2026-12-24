'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

const CONSENT_KEY = 'qtb_analytics_consent_v1';
const NON_TOOL_PATHS = new Set([
  '/', '/jarvis', '/login', '/signup', '/register', '/reset-password',
  '/dashboard', '/profile', '/settings', '/history', '/favorites', '/saved',
]);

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
  const searchParams = useSearchParams();

  useEffect(() => {
    if (!measurementId) return undefined;
    let active = true;
    const init = () => {
      if (!active) return;
      try {
        if (window.localStorage.getItem(CONSENT_KEY) === 'granted') startAnalytics(measurementId);
      } catch {}
    };
    init();
    const onStorage = (event) => {
      if (event.key === CONSENT_KEY && event.newValue === 'granted') startAnalytics(measurementId);
    };
    window.addEventListener('storage', onStorage);
    return () => {
      active = false;
      window.removeEventListener('storage', onStorage);
    };
  }, [measurementId]);

  useEffect(() => {
    if (!measurementId || typeof window === 'undefined') return;
    let consent = false;
    try { consent = window.localStorage.getItem(CONSENT_KEY) === 'granted'; } catch {}
    if (!consent) return;
    startAnalytics(measurementId);
    if (typeof window.gtag !== 'function') return;
    const pagePath = pathname || '/';
    window.gtag('event', 'page_view', {
      page_title: document.title,
      page_location: window.location.origin + pagePath,
      page_path: pagePath,
    });
    if (!NON_TOOL_PATHS.has(pagePath) && !pagePath.startsWith('/admin/')) {
      window.gtag('event', 'tool_open', {
        tool_path: pagePath,
        page_path: pagePath,
        page_title: document.title,
      });
    }
  }, [measurementId, pathname, searchParams]);

  return null;
}
