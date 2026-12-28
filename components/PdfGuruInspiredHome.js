"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

const tools = [
  { name: "File Converter", description: "Open the file workspace and convert supported formats.", href: "/file-converter", category: "PDF & Files", icon: "⇄", tags: "convert files pdf document image" },
  { name: "Unit Converter", description: "Convert length, weight, temperature, volume and more.", href: "/unit-converter", category: "Utilities", icon: "↔", tags: "unit converter length weight temperature engineering" },
  { name: "Password Generator", description: "Generate strong, random passwords locally.", href: "/password-generator", category: "ICT & Computer", icon: "⌑", tags: "password generator secure random computer" },
  { name: "QR Code Generator", description: "Create QR codes for text, URLs and more.", href: "/qr-code", category: "Image Tools", icon: "▦", tags: "qr code generator barcode computer" },
  { name: "Meta Tag Generator", description: "Generate SEO title, description, canonical and Open Graph tags.", href: "/meta-tag-generator", category: "SEO Tools", icon: "⌕", tags: "seo meta title description open graph" },
  { name: "Robots.txt Generator", description: "Create a starter robots.txt file for search crawlers.", href: "/robots-txt-generator", category: "SEO Tools", icon: "⌘", tags: "seo robots txt crawler search" },
  { name: "Sitemap.xml Generator", description: "Build an XML sitemap from your website page paths.", href: "/sitemap-generator", category: "SEO Tools", icon: "⌗", tags: "seo sitemap xml search engine" },
  { name: "Schema Markup Generator", description: "Generate JSON-LD Organization structured data.", href: "/schema-markup-generator", category: "SEO Tools", icon: "{ }", tags: "seo schema markup json ld structured data" },
  { name: "Image Compressor", description: "Compress images locally and choose output quality.", href: "/image-compressor", category: "Image Tools", icon: "▧", tags: "image compress optimize jpg png webp" },
  { name: "Image Resizer", description: "Resize images to custom pixel dimensions.", href: "/image-resizer", category: "Image Tools", icon: "⤢", tags: "image resize dimensions width height" },
  { name: "Image Converter", description: "Convert images between JPEG, PNG and WebP.", href: "/image-converter", category: "Image Tools", icon: "◈", tags: "image convert jpeg jpg png webp" },
  { name: "JSON Formatter", description: "Format, validate and minify JSON.", href: "/json-formatter", category: "ICT & Computer", icon: "{ }", tags: "json formatter validator pretty print programming computer" },
  { name: "AI Platform", description: "Explore the available AI workspace and tools.", href: "/ai-platform", category: "AI & Writing", icon: "✧", tags: "ai platform models tools" },
  { name: "AI Photo Editor", description: "Open image editing workflows and supported actions.", href: "/ai-photo-editor", category: "Image Tools", icon: "◉", tags: "image photo edit ai" },
  { name: "Photo Studio", description: "Prepare passport photos and image layouts.", href: "/photo-studio", category: "Image Tools", icon: "▣", tags: "photo passport id image" },
  { name: "Government Job Result Checker", description: "Open the government job result portal to check recruitment results.", href: "https://students.bd/result-checker/gov-job", category: "Career & Age", icon: "▤", tags: "government job result recruitment result checker career" },
  { name: "CV Maker", description: "Build a clean, professional CV.", href: "/cv-maker", category: "Career & Age", icon: "▧", tags: "resume cv job career" },
  { name: "AI Prompt Generator", description: "Create clearer prompts for AI workflows.", href: "/ai-prompts", category: "AI & Writing", icon: "⌘", tags: "prompt generator ai" },
  { name: "AI Agent", description: "Open the AI agent workspace.", href: "/ai-agent", category: "AI & Writing", icon: "⌁", tags: "agent automate assistant" },
  { name: "Grade & Percentage Calculator", description: "Calculate marks, percentage and grade.", href: "/student-tools/grade-calculator", category: "Engineering & Diploma", icon: "▥", tags: "grade calculation marks percentage diploma engineering" },
  { name: "HSC Result Checker", description: "Open the HSC and equivalent result portal to check results and marksheets.", href: "https://students.bd/result-checker/hsc/", category: "Student Tools", icon: "▤", tags: "hsc result marksheet education board result checker" },
  { name: "Study Timetable Generator", description: "Build a simple weekly study plan.", href: "/student-tools/study-timetable", category: "Student Tools", icon: "▦", tags: "study planner schedule timetable" },
  { name: "Study Time Calculator", description: "Divide study hours into daily targets.", href: "/student-tools/study-time-calculator", category: "Student Tools", icon: "◷", tags: "study hours time" },
  { name: "Scientific Calculator", description: "Calculate supported arithmetic and scientific expressions.", href: "/student-tools/scientific-calculator", category: "ICT & Computer", icon: "∑", tags: "math calculator sin sqrt engineering computer" },
  { name: "Math Problem Solver", description: "Solve supported percentage and linear equation questions.", href: "/student-tools/math-problem-solver", category: "Engineering & Diploma", icon: "∫", tags: "math equation percentage engineering diploma" },
  { name: "Citation Generator", description: "Format basic APA, MLA and Chicago citations.", href: "/student-tools/citation-generator", category: "Student Tools", icon: "❞", tags: "citation reference bibliography" },
  { name: "Essay Outline Generator", description: "Create a structured essay outline.", href: "/student-tools/essay-outline-generator", category: "Student Tools", icon: "¶", tags: "essay writing outline" },
  { name: "Quiz Generator", description: "Turn study notes into practice questions.", href: "/student-tools/quiz-generator", category: "Student Tools", icon: "?", tags: "quiz questions revision" },
  { name: "Notes Summarizer", description: "Condense notes for faster revision.", href: "/student-tools/notes-summarizer", category: "Student Tools", icon: "≡", tags: "notes summary study" },
  { name: "Grammar Checker", description: "Review common punctuation and capitalization issues.", href: "/student-tools/grammar-checker", category: "Student Tools", icon: "Aa", tags: "grammar spelling punctuation" },
  { name: "Student Translator", description: "Translate text when the configured AI service is available.", href: "/student-tools/student-translator", category: "Student Tools", icon: "文", tags: "translate language" },
  { name: "PDF Study Notes Extractor", description: "Extract selectable text from PDF files.", href: "/student-tools/pdf-notes-extractor", category: "PDF & Files", icon: "▤", tags: "pdf extract notes" },
  { name: "Semester Result Calculator", description: "Calculate weighted semester GPA.", href: "/student-tools/semester-result-calculator", category: "Engineering & Diploma", icon: "◫", tags: "semester result gpa grade bteb diploma engineering" },
  { name: "Exam Countdown", description: "Track the time remaining until an exam.", href: "/student-tools/exam-countdown", category: "Career & Age", icon: "◷", tags: "exam date countdown career eligibility" },
  { name: "Student Budget Calculator", description: "Compare income, expenses and remaining budget.", href: "/student-tools/student-budget-calculator", category: "Career & Age", icon: "৳", tags: "student budget money expenses career planning" },
  { name: "Assignment Checklist", description: "Track assignment tasks and due dates in this browser.", href: "/student-tools/assignment-checklist", category: "Student Tools", icon: "☑", tags: "assignment checklist task" },
  { name: "Study Notes Organizer", description: "Save and organize notes by subject.", href: "/student-tools/study-notes-organizer", category: "Student Tools", icon: "▥", tags: "study notes organizer" },
];

const categoryMeta = [
  { name: "Engineering & Diploma", icon: "⚙", note: "Engineering calculations, diploma grades and semester results" },
  { name: "ICT & Computer", icon: "⌘", note: "Computer utilities, scientific calculations and digital tools" },
  { name: "Career & Age", icon: "↗", note: "CV building, exam planning and career resources" },
  { name: "PDF & Files", icon: "▤", note: "Convert, extract and manage supported files" },
  { name: "Image Tools", icon: "▧", note: "Compress, resize, convert and prepare images" },
  { name: "SEO Tools", icon: "⌕", note: "Meta tags, robots.txt, sitemaps and structured data" },
  { name: "AI & Writing", icon: "✧", note: "AI assistance, prompts and writing workflows" },
  { name: "Student Tools", icon: "▣", note: "Study planning, revision and student utilities" },
  { name: "Utilities", icon: "↔", note: "Everyday conversion and helper tools" },
];

const benefits = [
  ["⚡", "Fast workflows", "Get to the tool you need without unnecessary steps."],
  ["◈", "Privacy-minded", "Use browser-first tools where supported; check each tool for its processing method."],
  ["▣", "Works across screens", "A responsive workspace for desktop, tablet and mobile."],
  ["৳", "Free-first approach", "QuickToolBox prioritizes free tools and transparent limitations."],
];

export default function PdfGuruInspiredHome() {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState("All tools");
  const visibleTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tools.filter((tool) =>
      (active === "All tools" || tool.category === active) &&
      (!q || [tool.name, tool.description, tool.category, tool.tags].join(" ").toLowerCase().includes(q))
    );
  }, [query, active]);

  const visibleCategories = useMemo(() => {
    const used = new Set(tools.map((tool) => tool.category));
    return categoryMeta.filter((category) => used.has(category.name));
  }, []);

  const groupedTools = useMemo(() => {
    if (active !== "All tools") return [{ ...categoryMeta.find((item) => item.name === active), tools: visibleTools }];
    return visibleCategories
      .map((category) => ({ ...category, tools: visibleTools.filter((tool) => tool.category === category.name) }))
      .filter((category) => category.tools.length > 0);
  }, [active, visibleTools, visibleCategories]);

  return (
    <main className="pg-home">
      <section className="pg-hero">
        <div className="pg-hero-copy">
          <div className="pg-eyebrow"><span className="pg-live-dot" /> YOUR EVERYDAY DIGITAL WORKSPACE</div>
          <h1>Every tool you need.<br /><span>One quick workspace.</span></h1>
          <p>Discover AI, file, image and productivity tools in one place. Search the directory, choose a workflow and get started.</p>
          <div className="pg-hero-actions">
            <a className="pg-primary" href="#tool-directory">Explore all tools <span>→</span></a>
            <Link className="pg-secondary" href="/file-converter">Open file workspace <span>→</span></Link>
          </div>
          <div className="pg-trust"><span>✓ Free-first tools</span><span>✓ No installation</span><span>✓ Mobile friendly</span></div>
        </div>
        <aside className="pg-workflow-panel" aria-label="Popular workflows">
          <div className="pg-workflow-panel-head">
            <span className="pg-kicker">START WITH A TASK</span>
            <span className="pg-workflow-note">Popular workflows</span>
          </div>
          <Link className="pg-workflow-row" href="/file-converter">
            <span className="pg-workflow-icon pg-workflow-file">PDF</span>
            <span className="pg-workflow-copy"><strong>Convert a file</strong><small>PDF, documents and images</small></span>
            <span className="pg-workflow-arrow" aria-hidden="true">↗</span>
          </Link>
          <Link className="pg-workflow-row" href="/image-compressor">
            <span className="pg-workflow-icon pg-workflow-image">IMG</span>
            <span className="pg-workflow-copy"><strong>Prepare an image</strong><small>Compress, resize or convert</small></span>
            <span className="pg-workflow-arrow" aria-hidden="true">↗</span>
          </Link>
          <Link className="pg-workflow-row" href="/student-tools/grade-calculator">
            <span className="pg-workflow-icon pg-workflow-study">123</span>
            <span className="pg-workflow-copy"><strong>Check a result</strong><small>Grades and study calculators</small></span>
            <span className="pg-workflow-arrow" aria-hidden="true">↗</span>
          </Link>
          <div className="pg-workflow-foot"><span className="pg-workflow-foot-dot" /> 37 practical tools, one place</div>
        </aside>
      </section>

      <section className="pg-directory" id="tool-directory">
        <div className="pg-heading">
          <div><span className="pg-kicker">THE TOOL DIRECTORY</span><h2>What would you like to do?</h2><p>Browse tools in clearly separated categories, or search the entire directory.</p></div>
          <span className="pg-count">{visibleTools.length} of {tools.length} tools</span>
        </div>
        <label className="pg-search">
          <span aria-hidden="true">⌕</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tools, e.g. PDF, photo, AI..." aria-label="Search tools" />
          {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search">×</button>}
          <kbd>SEARCH</kbd>
        </label>
        <div className="pg-categories" aria-label="Filter tools by category">
          <button type="button" className={active === "All tools" ? "is-active" : ""} onClick={() => setActive("All tools")}><span>✣</span>All tools <small>{tools.length}</small></button>
          {visibleCategories.map((category) => {
            const count = tools.filter((tool) => tool.category === category.name).length;
            return <button key={category.name} type="button" className={active === category.name ? "is-active" : ""} onClick={() => setActive(category.name)}><span>{category.icon}</span>{category.name}<small>{count}</small></button>;
          })}
        </div>
        <div className="pg-category-groups">
          {groupedTools.length ? groupedTools.map((group) => (
            <section className="pg-category-section" key={group.name || "search-results"}>
              <div className="pg-category-heading">
                <div className="pg-category-heading-icon">{group.icon || "⌕"}</div>
                <div><h3>{group.name || "Search results"}</h3><p>{group.note || "Tools matching your search"}</p></div>
                <span>{group.tools.length} {group.tools.length === 1 ? "tool" : "tools"}</span>
              </div>
              <div className="pg-tool-grid">
                {group.tools.map((tool) => <Link href={tool.href} className="pg-tool-card" key={tool.href}>
                  <div className="pg-tool-top"><span className="pg-tool-icon" aria-hidden="true">{tool.icon}</span><span className="pg-tool-category">{tool.category}</span></div>
                  <div className="pg-tool-copy"><h3>{tool.name}</h3><p>{tool.description}</p></div>
                  <span className="pg-tool-arrow" aria-hidden="true">↗</span>
                </Link>)}
              </div>
            </section>
          )) : <div className="pg-empty"><b>No matching tools found</b><p>Try another keyword or clear the category filter.</p><button type="button" onClick={() => { setQuery(""); setActive("All tools"); }}>Clear filters</button></div>}
        </div>
      </section>

      <section className="pg-benefits">
        <div className="pg-benefit-intro"><span className="pg-kicker">MADE FOR EVERYDAY WORK</span><h2>Less friction.<br /><span>More focus.</span></h2><p>A clear, practical home for your digital workflows.</p></div>
        <div className="pg-benefit-grid">{benefits.map(([icon, title, copy]) => <article className="pg-benefit" key={title}><span>{icon}</span><div><h3>{title}</h3><p>{copy}</p></div></article>)}</div>
      </section>
      <section className="pg-bottom-cta"><div><span className="pg-kicker">READY WHEN YOU ARE</span><h2>Pick a tool. Make progress.</h2><p>Open a workspace and see its supported features and limitations clearly.</p></div><Link href="/file-converter">Start with files <span>→</span></Link></section>
      <footer className="pg-footer"><Link href="/" className="pg-brand"><span>Q</span> QuickToolBox</Link><p>Useful tools. Clear workflows. One place.</p><span>© {new Date().getFullYear()} QuickToolBox</span></footer>
    </main>
  );
}
