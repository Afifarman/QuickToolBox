import Link from 'next/link';
import ToolResearchClient from './ToolResearchClient';
import '../jarvis.css';

export default function JarvisResearchPage() {
  return <main className="jarvis-page jarvis-autonomy-page jarvis-research-page">
    <div className="jarvis-bg-grid" aria-hidden="true" />
    <header className="jarvis-header"><Link href="/jarvis" className="jarvis-brand"><span className="jarvis-brand-mark">Q</span><span>QuickToolBox <b>JARVIS 3.0</b></span></Link><Link href="/jarvis/autonomy" className="jarvis-autonomy-back">← Autonomy Center</Link></header>
    <section className="jarvis-autonomy-hero"><span className="jarvis-eyebrow"><span className="jarvis-eyebrow-dot"/> TOOL DISCOVERY INTELLIGENCE</span><h1>Tool <em>Research Engine</em></h1><p>JARVIS public open-source ecosystem থেকে Tool খুঁজে জনপ্রিয়তার সংকেত, সক্রিয়তা, লাইসেন্স এবং QuickToolBox-এর সঙ্গে সম্ভাব্য মিল যাচাই করে। On-demand research এবং প্রতি সপ্তাহের automated report read-only; কোনো Tool স্বয়ংক্রিয়ভাবে Install বা Publish করে না।</p><div className="jarvis-autonomy-summary"><div><strong>5</strong><span>Research categories</span></div><div><strong>0</strong><span>Paid API dependencies</span></div><div><strong>Owner</strong><span>Approval before build</span></div></div></section>
    <section className="jarvis-research-workspace"><ToolResearchClient /></section>
    <footer className="jarvis-footer"><span>QUICKTOOLBOX <b>JARVIS 3.0</b></span><span>Evidence first · Free-first · Approval gated</span></footer>
  </main>;
}
