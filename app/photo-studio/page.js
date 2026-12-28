import PhotoStudioWorkspace from "../../components/PhotoStudioWorkspace";

export const metadata = {
  title: "Free Photo Studio & Document Tools",
  description: "Create passport photo sheets, ID card print layouts and image PDFs in your browser for free.",
  alternates: { canonical: "/photo-studio" },
};

const tools = [
  { icon: "📸", number: "01", title: "Passport photos", description: "Crop portraits and arrange print-ready photo sheets." },
  { icon: "🪪", number: "02", title: "ID card layout", description: "Set front and back card images on one A4 page." },
  { icon: "📄", number: "03", title: "Images to PDF", description: "Convert JPG and PNG files into a clean PDF." },
];

export default function PhotoStudioPage() {
  return (
    <main className="qt-studio-page">
      <section className="qt-studio-hero">
        <div className="qt-studio-hero-copy">
          <div className="qt-studio-eyebrow"><span /> THE CREATIVE DESK · QUICKTOOLBOX</div>
          <h1>Make every photo<br /><em>print-perfect.</em></h1>
          <p>A simple, beautiful workspace for passport photos, ID cards and document PDFs. Get it done in your browser—without subscriptions or complicated software.</p>
          <div className="qt-studio-hero-actions">
            <a className="qt-studio-start" href="#studio-workspace">Open photo studio <span>↗</span></a>
            <span className="qt-studio-no-cost">✦ Always free · No sign-up</span>
          </div>
          <div className="qt-studio-trust"><span>✓ Files stay on your device</span><span>✓ A4 print-ready PDFs</span></div>
        </div>
        <aside className="qt-studio-process" aria-label="How the photo studio works">
          <div className="qt-studio-process-head"><span>THE WORKFLOW</span><strong>From image to print</strong></div>
          <div className="qt-studio-process-row"><span>01</span><div><b>Prepare your image</b><small>Upload a JPG, PNG or WebP file</small></div></div>
          <div className="qt-studio-process-row"><span>02</span><div><b>Set the layout</b><small>Choose photo size, copies or card sides</small></div></div>
          <div className="qt-studio-process-row"><span>03</span><div><b>Export a PDF</b><small>Arrange the result on an A4 page</small></div></div>
          <p>Files are processed in your browser.</p>
        </aside>
      </section>

      <section className="qt-studio-tools" aria-label="Photo studio features">
        <div className="qt-studio-section-heading"><div><span>TOOLS FOR EVERYDAY</span><h2>Everything you need, in one place.</h2></div><p>Pick a tool. Add your files. Download your result.</p></div>
        <div className="qt-studio-tool-grid">{tools.map((tool) => <article className="qt-studio-tool-card" key={tool.title}><div className="qt-studio-tool-card-top"><span>{tool.icon}</span><small>{tool.number}</small></div><h3>{tool.title}</h3><p>{tool.description}</p></article>)}</div>
      </section>

      <section className="qt-studio-app-section" id="studio-workspace" aria-label="Photo studio editor">
        <div className="qt-studio-section-heading qt-studio-editor-heading"><div><span>LET'S CREATE</span><h2>Your workspace.</h2></div><p>Choose an editor below to get started.</p></div>
        <PhotoStudioWorkspace />
      </section>
      <section className="qt-studio-disclaimer"><strong>A quick note:</strong> Always check official photo specifications, crop, background and print dimensions before submitting photos to a passport, visa or government service. This tool does not certify compliance with official requirements.</section>
    </main>
  );
}
