import Link from 'next/link';
import '../jarvis.css';

const modules = [
  { icon:'◉', name:'Website Monitor', state:'Active · read-only', tone:'active', detail:'Merged monitoring checks can report route availability and response health. They cannot repair code.', evidence:'PR #195 + #197' },
  { icon:'▥', name:'Visitor & Tool Analytics', state:'Awaiting setup / review', tone:'pending', detail:'Consent-aware GA4 reporting and popular-tool insights are proposed in an open PR. No visitor numbers are invented.', evidence:'PR #196 · open' },
  { icon:'⌕', name:'Tool Research Engine', state:'Planned', tone:'planned', detail:'Research public tool demand, search intent, competitor capabilities, accessibility and free/paid operating cost with dated sources.', evidence:'Phase 3' },
  { icon:'✧', name:'Tool Opportunity Scoring', state:'Planned', tone:'planned', detail:'Rank ideas using demand evidence, usefulness, differentiation, build effort, privacy, reliability and maintenance cost.', evidence:'Phase 3' },
  { icon:'⌘', name:'Tool Builder', state:'Approval-gated · not connected', tone:'locked', detail:'Generate a scoped implementation plan and build on a feature branch only after owner approval. No live tool executor exists yet.', evidence:'Phase 4' },
  { icon:'⚒', name:'Code Repair Agent', state:'Diagnosis only', tone:'pending', detail:'Current auto-fix helper creates diagnosis prompts only. Automatic patching has been disabled in the repository workflow.', evidence:'Safety hardening in this PR' },
  { icon:'⏱', name:'Scheduled Automation', state:'Partial · monitoring only', tone:'active', detail:'Existing scheduled checks are read-only. Autonomous research and build schedules are not connected.', evidence:'GitHub Actions' },
  { icon:'⬡', name:'Permission & Approval Center', state:'Active · limited scope', tone:'active', detail:'Signed, short-lived, single-use tickets protect the existing profile update and exact browser-local deletion flows. Code/tool changes are not executable.', evidence:'Existing JARVIS permission tests' },
];

export default function JarvisAutonomyPage() {
  return <main className="jarvis-page jarvis-autonomy-page">
    <div className="jarvis-bg-grid" aria-hidden="true" />
    <header className="jarvis-header">
      <Link href="/jarvis" className="jarvis-brand"><span className="jarvis-brand-mark">Q</span><span>QuickToolBox <b>JARVIS 3.0</b></span></Link>
      <div className="jarvis-header-right"><Link href="/jarvis/research" className="jarvis-autonomy-link">⌕ Tool Research</Link><Link href="/jarvis" className="jarvis-autonomy-back">← Back to JARVIS</Link></div>
    </header>
    <section className="jarvis-autonomy-hero">
      <span className="jarvis-eyebrow"><span className="jarvis-eyebrow-dot"/> AUTONOMOUS WEBSITE INTELLIGENCE</span>
      <h1>JARVIS <em>Autonomy Center</em></h1>
      <p>এক জায়গা থেকে QuickToolBox-এর Monitoring, Research, Tool Building, Code Repair ও Growth Intelligence-এর অবস্থা দেখো। যেসব ক্ষমতা এখনো তৈরি বা সংযুক্ত হয়নি, সেগুলো স্পষ্টভাবে চিহ্নিত করা হয়েছে।</p>
      <div className="jarvis-autonomy-summary">
        <div><strong>8</strong><span>Capability areas</span></div>
        <div><strong>3</strong><span>Currently active / limited</span></div>
        <div><strong>0</strong><span>Autonomous production writers</span></div>
      </div>
    </section>
    <section className="jarvis-principles-section">
      <div className="jarvis-autonomy-section-head"><div><span className="jarvis-eyebrow">BEHAVIORAL GOVERNANCE</span><h2>JARVIS 3.0 · Five Core Principles</h2></div><span className="jarvis-autonomy-readonly">SERVER POLICY ACTIVE</span></div>
      <div className="jarvis-principles-grid">
        <article><span>01</span><h3>Honest AI</h3><p>সত্য তথ্য, সীমাবদ্ধতা ও অনিশ্চয়তা স্পষ্ট করবে; খুশি করার জন্য মিথ্যা সম্মতি নয়।</p></article>
        <article><span>02</span><h3>Critical Thinking</h3><p>লক্ষ্য, বাস্তবতা, ঝুঁকি, খরচ ও বিকল্প বিশ্লেষণ করে সিদ্ধান্ত দেবে।</p></article>
        <article><span>03</span><h3>Fact Checking</h3><p>সম্ভব হলে নির্ভরযোগ্য উৎস যাচাই করবে; বানানো তথ্য বা citation নয়।</p></article>
        <article><span>04</span><h3>Independent Recommendation</h3><p>প্রমাণভিত্তিক সেরা সমাধান প্রস্তাব করবে এবং paid cost আগে জানাবে।</p></article>
        <article><span>05</span><h3>Permission First</h3><p>Code, Tool, data ও Production পরিবর্তনের আগে নির্দিষ্ট মালিকের অনুমতি বাধ্যতামূলক।</p></article>
      </div>
      <p className="jarvis-principles-note">এই নীতিগুলো AI-এর server-side system instruction-এ কার্যকর; Update/Delete-এর প্রকৃত অনুমতি server-side authentication, allow-list ও signed approval ticket দ্বারা নিয়ন্ত্রিত।</p>
    </section>
    <section className="jarvis-autonomy-section">
      <div className="jarvis-autonomy-section-head"><div><span className="jarvis-eyebrow">SYSTEM CAPABILITIES</span><h2>What JARVIS can do today</h2></div><span className="jarvis-autonomy-readonly">SAFE MODE · PREVIEW FIRST</span></div>
      <div className="jarvis-autonomy-grid">
        {modules.map((item) => <article className="jarvis-autonomy-card" key={item.name}>
          <div className="jarvis-autonomy-card-top"><span className="jarvis-autonomy-icon">{item.icon}</span><span className={'jarvis-autonomy-state '+item.tone}>{item.state}</span></div>
          <h3>{item.name}</h3><p>{item.detail}</p><small>{item.evidence}</small>
        </article>)}
      </div>
    </section>
    <section className="jarvis-autonomy-flow">
      <div><span className="jarvis-eyebrow">SAFE AUTONOMY LOOP</span><h2>Observe → Research → Propose → Build → Verify</h2><p>Monitoring and public research may run automatically within limits. Code edits, new tools, dependency changes, database mutations and deletion require your approval. Every approved build stays on a feature branch and Vercel Preview until you approve Production.</p></div>
      <ol><li>Read-only monitoring and research</li><li>Evidence-backed proposal and cost estimate</li><li>Owner approval before code/tool changes</li><li>Feature branch, tests and Preview QA</li><li>PR review; Production remains locked</li></ol>
    </section>
    <footer className="jarvis-footer"><span>QUICKTOOLBOX <b>JARVIS 3.0</b></span><span>Safe mode · Free-first · No Production access</span></footer>
  </main>;
}
