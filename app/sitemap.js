import { SITE_URL } from '../lib/site-config';
import { LISTED_STUDENT_TOOLS } from '../lib/student-tools';

// Only indexable routes belong here. /ai-platform and /ai/local are
// intentionally noindex and must stay out of the sitemap.
const corePages = [
  { path: '/', changeFrequency: 'daily', priority: 1 },
  { path: '/file-converter', changeFrequency: 'weekly', priority: 0.9 },
  { path: '/photo-studio', changeFrequency: 'weekly', priority: 0.9 },
  { path: '/cv-maker', changeFrequency: 'weekly', priority: 0.9 },
  { path: '/student-tools', changeFrequency: 'weekly', priority: 0.9 },
  { path: '/ai-photo-editor', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/ai-prompts', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/unit-converter', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/password-generator', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/qr-code', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/json-formatter', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/meta-tag-generator', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/robots-txt-generator', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/sitemap-generator', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/schema-markup-generator', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/image-compressor', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/image-resizer', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/image-converter', changeFrequency: 'monthly', priority: 0.7 },
];

export default function sitemap() {
  const pages = [
    ...corePages,
    ...LISTED_STUDENT_TOOLS.map(({ slug }) => ({
      path: `/student-tools/${slug}`,
      changeFrequency: 'monthly',
      priority: 0.7,
    })),
  ];

  return pages.map(({ path, changeFrequency, priority }) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency,
    priority,
  }));
}
