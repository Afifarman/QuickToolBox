import './globals.css';
import './premium.css';
import './site-polish.css';
import './human-editorial.css';
import './workspace-editorial.css';
import './wordpress-readability.css';
import './tool-workspaces-human.css';
import './ios-safari-compat.css';
import SiteProviders from './providers';
import QuickToolboxAssistant from '../components/QuickToolboxAssistant';
import SiteHeader from '../components/SiteHeader';
import ConsentAndAds from '../components/ConsentAndAds';
import GoogleAnalyticsTracker from '../components/jarvis/GoogleAnalyticsTracker';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';

// Currently working production Vercel domain.
import { SITE_URL } from '../lib/site-config';

const siteUrl = SITE_URL;
// Public GA4 Measurement ID supplied for QuickToolBox. An environment override may be used per deployment.
const ga4MeasurementId = process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID || 'G-W1GMQ4RGFW';
const googleVerification = 'cmHigTtC-Ea9xH7WZYPLXIUU_7WRBaov-wg5cT8Q8Do';

export const metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'QuickToolBox | Free Online Tools',
    template: '%s | QuickToolBox',
  },
  description:
    'Free online AI, file conversion and productivity tools. Fast, simple and mobile-friendly.',
  applicationName: 'QuickToolBox',
  icons: {
    icon: [{ url: '/quicktoolbox-mark.svg', type: 'image/svg+xml' }],
    shortcut: ['/quicktoolbox-mark.svg'],
    apple: [{ url: '/quicktoolbox-mark.svg', type: 'image/svg+xml' }],
  },
  verification: {
    google: googleVerification,
  },
  keywords: [
    'free online tools',
    'free file converter',
    'CV maker',
    'student tools',
    'AI tools',
    'image tools',
    'QuickToolBox',
  ],
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    url: siteUrl,
    siteName: 'QuickToolBox',
    title: 'QuickToolBox | Free Online Tools',
    description:
      'Free AI, file conversion and productivity tools in one toolbox.',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'QuickToolBox | Free Online Tools',
    description: 'Free AI, file conversion and productivity tools.',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        {/* Explicit Google verification tag for Search Console. */}
        <meta name="google-site-verification" content={googleVerification} />
      </head>
      <body>
        <SiteProviders><SiteHeader />{children}</SiteProviders>
        <QuickToolboxAssistant />
        <ConsentAndAds />
        <GoogleAnalyticsTracker measurementId={ga4MeasurementId} />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
