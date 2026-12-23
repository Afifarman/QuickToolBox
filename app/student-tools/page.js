import Link from 'next/link';
import { LISTED_STUDENT_TOOLS } from '../../lib/student-tools';
import { buildMetadata } from '../../lib/metadata';

export const metadata = buildMetadata({
  title: 'Free Student Tools, AI Study Assistant & Bangla Tools',
  description:
    'Use 17 free browser-based student tools plus Bangla Unicode, Bijoy, Avro conversion and typing tools. Open the AI Study Assistant for study help.',
  path: '/student-tools',
  keywords: [
    'student tools',
    'AI study assistant',
    'grade calculator',
    'gpa calculator',
    'study planner',
    'Unicode Bijoy converter',
    'Avro Bijoy converter',
    'Bangla typing test',
    'Bangla typing tools',
    'free study tools',
  ],
});

const BANGLA_TOOLS = [
  {
    icon: '🔤',
    title: 'Unicode ⇄ Bijoy Converter',
    card: 'Convert Bengali text between Unicode (Avro/Web) and Bijoy (SutonnyMJ/ANSI).',
    href: 'https://students.bd/unicode-bijoy-converter',
  },
  {
    icon: '🔁',
    title: 'Bijoy to Avro Converter',
    card: 'Convert Bijoy / SutonnyMJ text into readable Unicode Bengali.',
    href: 'https://students.bd/bijoy-to-avro-converter',
  },
  {
    icon: '⌨️',
    title: 'Avro to Bijoy Converter',
    card: 'Convert Unicode Bengali text into Bijoy / SutonnyMJ format.',
    href: 'https://students.bd/avro-to-bijoy-converter',
  },
  {
    icon: '⏱️',
    title: 'Bangla Typing Speed Test',
    card: 'Measure Bangla typing speed (WPM) and accuracy.',
    href: 'https://students.bd/bangla-typing-test',
  },
  {
    icon: '📝',
    title: 'Bangla Typing & Spell Checker',
    card: 'Type Bangla with Avro / Unijoy and check spelling.',
    href: 'https://students.bd/bangla-typing-and-spell-checker',
  },
  {
    icon: '🎓',
    title: 'Student Result Checker',
    card: 'Open the students.bd result checker to find student examination results.',
    href: 'https://students.bd/result-checker',
  },
  {
    icon: '🌾',
    title: 'Acre to Bigha Converter',
    card: 'Convert land area from acres to bigha using the students.bd land converter.',
    href: 'https://students.bd/bn/calculator/land-converter/acre-to-bigha',
  },
];

export default function StudentToolsPage() {
  return (
    <>
      <main className="qt-student-directory" style={{ maxWidth: 1120, margin: '0 auto', padding: '48px 20px 80px' }}>
        <small className="qt-student-eyebrow">STUDENT TOOLKIT</small>
        <h1>Study smarter with the right tools.</h1>
        <p>Plan your study time, solve calculations, organize notes and prepare for exams—all in one place.</p>
        <div className="qt-student-directory-grid" style={{ marginTop: 28 }}>
          {LISTED_STUDENT_TOOLS.map(({ slug, icon, title, card }) => (
            <Link className="qt-student-directory-card" href={`/student-tools/${slug}`} key={slug}>
              <i>{icon}</i>
              <div>
                <h3>{title}</h3>
                <p>{card}</p>
              </div>
              <strong aria-hidden="true">→</strong>
            </Link>
          ))}
          <a
            className="qt-student-directory-card"
            href="https://ai.students.bd/en?utm_source=students.bd&utm_medium=homepage_section&utm_campaign=ai_promo"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open AI Study Assistant on students.bd in a new tab"
          >
            <i aria-hidden="true">🤖</i>
            <div>
              <h3>AI Study Assistant</h3>
              <p>Get AI-powered help with study questions, explanations and learning tasks on students.bd.</p>
            </div>
            <strong aria-hidden="true">↗</strong>
          </a>
          {BANGLA_TOOLS.map(({ icon, title, card, href }) => (
            <a
              className="qt-student-directory-card"
              href={href}
              key={href}
              target="_blank"
              rel="noopener noreferrer"
            >
              <i aria-hidden="true">{icon}</i>
              <div>
                <h3>{title}</h3>
                <p>{card}</p>
              </div>
              <strong aria-hidden="true">↗</strong>
            </a>
          ))}
        </div>
      </main>
      <footer>
        © {new Date().getFullYear()} QuickToolBox <span>Utility + AI/CV + Student tools.</span>
      </footer>
    </>
  );
}
