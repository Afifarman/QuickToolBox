"use client";

import { useState } from "react";

const field = { display:"grid", gap:7, margin:"16px 0", color:"var(--foreground, #e8eaf2)" };
const input = { boxSizing:"border-box", width:"100%", minWidth:0, padding:"12px 14px", borderRadius:12, border:"1px solid var(--border, #394150)", background:"var(--card, #111827)", color:"inherit", font:"inherit" };
const button = { border:0, borderRadius:12, padding:"12px 18px", background:"linear-gradient(110deg,#7257ff,#16b8d4)", color:"white", fontWeight:700, cursor:"pointer" };
const DEFAULT_SITE = "https://quicktoolbox-bd.vercel.app";

function saveText(value, filename, type="text/plain;charset=utf-8") {
  const url=URL.createObjectURL(new Blob([value],{type}));
  const a=document.createElement("a"); a.href=url; a.download=filename; a.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function parseHttpUrl(value,label) {
  let url;
  try { url = new URL(value.trim()); }
  catch { throw new Error("Enter a valid "+label+" URL, including https://."); }
  if (!["http:","https:"].includes(url.protocol) || !url.hostname || url.username || url.password) {
    throw new Error(label+" must be a valid HTTP or HTTPS URL.");
  }
  return url;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  })[char]);
}

export default function SeoTool({ type }) {
  const [title,setTitle]=useState("QuickToolBox | Free Online Tools");
  const [description,setDescription]=useState("Discover free online tools for images, files, SEO and productivity.");
  const [canonical,setCanonical]=useState(DEFAULT_SITE+"/meta-tag-generator");
  const [site,setSite]=useState(DEFAULT_SITE);
  const [paths,setPaths]=useState("/\n/student-tools\n/file-converter\n/photo-studio\n/meta-tag-generator\n/robots-txt-generator\n/sitemap-generator\n/schema-markup-generator\n/image-compressor\n/image-resizer\n/image-converter\n/qr-code");
  const [name,setName]=useState("QuickToolBox");
  const [schemaUrl,setSchemaUrl]=useState(DEFAULT_SITE);
  const [schemaDescription,setSchemaDescription]=useState("Free online tools for everyday work.");
  const [output,setOutput]=useState("");
  const [error,setError]=useState("");

  function generate() {
    setError("");
    try {
      let result="";
      if(type==="meta") {
        if(!title.trim()||!description.trim()) throw new Error("Enter both a page title and description.");
        if(title.length>70||description.length>320) throw new Error("Keep title under 70 characters and description under 320 characters.");
        const url=parseHttpUrl(canonical,"Canonical");
        url.hash="";
        result=[
          `<title>${escapeHtml(title)}</title>`,
          `<meta name="description" content="${escapeHtml(description)}">`,
          `<link rel="canonical" href="${escapeHtml(url.href)}">`,
          `<meta property="og:title" content="${escapeHtml(title)}">`,
          `<meta property="og:description" content="${escapeHtml(description)}">`,
          `<meta property="og:url" content="${escapeHtml(url.href)}">`,
          `<meta name="twitter:card" content="summary_large_image">`,
          `<meta name="twitter:title" content="${escapeHtml(title)}">`,
          `<meta name="twitter:description" content="${escapeHtml(description)}">`
        ].join("\n");
      } else if(type==="robots") {
        const origin=parseHttpUrl(site,"Website").origin;
        result=`User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: ${origin}/sitemap.xml\n`;
      } else if(type==="sitemap") {
        const origin=parseHttpUrl(site,"Website").origin;
        const list=[...new Set(paths.split(/\r?\n/).map(p=>p.trim()).filter(Boolean))];
        if(!list.length) throw new Error("Add at least one page path.");
        if(list.length>50000) throw new Error("A sitemap can contain at most 50,000 URLs.");
        const urls=list.map(path=>{
          let url;
          try { url=new URL(path,origin); }
          catch { throw new Error("Check this page path: "+path); }
          if(url.origin!==origin || !["http:","https:"].includes(url.protocol)) throw new Error("Only paths on your website's own domain are allowed.");
          url.hash="";
          return `  <url><loc>${escapeHtml(url.href)}</loc></url>`;
        });
        result=`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`;
      } else {
        const url=parseHttpUrl(schemaUrl,"Website");
        if(!name.trim()) throw new Error("Enter a site or organization name.");
        result=JSON.stringify({"@context":"https://schema.org","@type":"Organization",name:name.trim(),url:url.href,description:schemaDescription.trim()},null,2);
      }
      setOutput(result);
      setError("");
    } catch(e) { setOutput(""); setError(e.message||"Could not generate output."); }
  }

  const labels={meta:["Meta Tag Generator","Create title, description, canonical, Open Graph and Twitter tags."],robots:["Robots.txt Generator","Create a starter robots.txt file for your website."],sitemap:["Sitemap.xml Generator","Build an XML sitemap from your website page paths."],schema:["Schema Markup Generator","Generate JSON-LD Organization structured data."]};
  const [heading,subheading]=labels[type]||labels.meta;
  const filename=type==="meta"?"meta-tags.html":type==="robots"?"robots.txt":type==="sitemap"?"sitemap.xml":"schema-markup.json";
  const mime=type==="sitemap"?"application/xml;charset=utf-8":type==="schema"?"application/ld+json;charset=utf-8":type==="meta"?"text/html;charset=utf-8":"text/plain;charset=utf-8";
  return <main className="qt-seo-tool" style={{maxWidth:900,margin:"0 auto",padding:"clamp(22px,5vw,56px) 16px 80px",color:"var(--foreground, #eef2ff)",minWidth:0}}>
    <p style={{letterSpacing:".14em",fontSize:12,fontWeight:800,color:"#8b7cff"}}>QUICKTOOLBOX · SEO WORKSPACE</p>
    <h1 style={{fontSize:"clamp(30px,5vw,48px)",margin:"10px 0"}}>{heading}</h1><p style={{color:"var(--muted-foreground,#aab2c5)"}}>{subheading} Runs locally in your browser.</p>
    {type==="meta"&&<><label style={field}>Page title<input style={input} value={title} onChange={e=>setTitle(e.target.value)} maxLength={70}/></label><label style={field}>Meta description<textarea style={input} rows={3} value={description} onChange={e=>setDescription(e.target.value)} maxLength={320}/></label><label style={field}>Canonical URL<input style={input} type="url" value={canonical} onChange={e=>setCanonical(e.target.value)}/></label></>}
    {type==="robots"&&<><label style={field}>Website URL<input style={input} type="url" value={site} onChange={e=>setSite(e.target.value)}/></label><p style={{color:"#aab2c5",fontSize:13}}>This starter file allows public pages and disallows /admin/ and /api/. Review these rules before publishing.</p></>}
    {type==="sitemap"&&<><label style={field}>Website URL<input style={input} type="url" value={site} onChange={e=>setSite(e.target.value)}/></label><label style={field}>Page paths (one per line)<textarea style={input} rows={8} value={paths} onChange={e=>setPaths(e.target.value)}/></label></>}
    {type==="schema"&&<><label style={field}>Organization / website name<input style={input} value={name} onChange={e=>setName(e.target.value)}/></label><label style={field}>Website URL<input style={input} type="url" value={schemaUrl} onChange={e=>setSchemaUrl(e.target.value)}/></label><label style={field}>Description<textarea style={input} rows={3} value={schemaDescription} onChange={e=>setSchemaDescription(e.target.value)}/></label></>}
    <button type="button" style={button} onClick={generate}>Generate {type==="robots"?"robots.txt":type==="sitemap"?"sitemap.xml":type==="schema"?"Schema Markup":"Meta Tags"}</button>
    {error&&<p role="alert" style={{color:"#ff8d8d",marginTop:14}}>{error}</p>}
    {output&&<section style={{marginTop:24,minWidth:0}}><div style={{display:"flex",justifyContent:"space-between",gap:12,alignItems:"center",flexWrap:"wrap"}}><h2 style={{fontSize:18}}>Generated output</h2><button type="button" style={button} onClick={()=>saveText(output,filename,mime)}>Download file</button></div><pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",maxWidth:"100%",boxSizing:"border-box",padding:18,borderRadius:14,background:"#0b1220",border:"1px solid #344054",color:"#c7e4ff",fontSize:13,lineHeight:1.6}}>{output}</pre></section>}
  </main>;
}
