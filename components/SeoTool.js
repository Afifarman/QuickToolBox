"use client";

import { useState } from "react";

const field = { display:"grid", gap:7, margin:"16px 0", color:"var(--foreground, #e8eaf2)" };
const input = { width:"100%", padding:"12px 14px", borderRadius:12, border:"1px solid var(--border, #394150)", background:"var(--card, #111827)", color:"inherit", font:"inherit" };
const button = { border:0, borderRadius:12, padding:"12px 18px", background:"linear-gradient(110deg,#7257ff,#16b8d4)", color:"white", fontWeight:700, cursor:"pointer" };

function saveText(text, filename, type="text/plain") {
  const url=URL.createObjectURL(new Blob([text],{type}));
  const a=document.createElement("a"); a.href=url; a.download=filename; a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export default function SeoTool({ type }) {
  const [title,setTitle]=useState("QuickToolBox | Free Online Tools");
  const [description,setDescription]=useState("Discover free online tools for images, files, SEO and productivity.");
  const [canonical,setCanonical]=useState("https://example.com/page");
  const [site,setSite]=useState("https://example.com");
  const [paths,setPaths]=useState("/\n/about\n/contact");
  const [name,setName]=useState("QuickToolBox");
  const [schemaUrl,setSchemaUrl]=useState("https://example.com");
  const [schemaDescription,setSchemaDescription]=useState("Free online tools for everyday work.");
  const [output,setOutput]=useState("");
  const [error,setError]=useState("");

  function generate() {
    setError("");
    try {
      let result="", filename="";
      if(type==="meta") {
        if(!title.trim()||!description.trim()) throw new Error("Enter both a page title and description.");
        if(title.length>70||description.length>320) throw new Error("Keep title under 70 characters and description under 320 characters.");
        const url=new URL(canonical);
        result=[`<title>${title.replace(/[<>]/g,"")}</title>`,`<meta name="description" content="${description.replace(/&/g,"&amp;").replace(/"/g,"&quot;")}">`,`<link rel="canonical" href="${url.href}">`,`<meta property="og:title" content="${title.replace(/"/g,"&quot;")}">`,`<meta property="og:description" content="${description.replace(/"/g,"&quot;")}">`,`<meta property="og:url" content="${url.href}">`].join("\n");
        filename="meta-tags.html";
      } else if(type==="robots") {
        const origin=new URL(site).origin;
        result=`User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: ${origin}/sitemap.xml\n`;
        filename="robots.txt";
      } else if(type==="sitemap") {
        const origin=new URL(site).origin;
        const list=[...new Set(paths.split(/\r?\n/).map(p=>p.trim()).filter(Boolean))];
        if(!list.length) throw new Error("Add at least one page path.");
        const urls=list.map(p=>{const u=new URL(p,origin); if(u.origin!==origin) throw new Error("Only paths on your own domain are allowed."); return `  <url><loc>${u.href.replace(/&/g,"&amp;")}</loc></url>`;});
        result=[`<?xml version="1.0" encoding="UTF-8"?>`,`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`].join("\n");
        filename="sitemap.xml";
      } else {
        const url=new URL(schemaUrl);
        if(!name.trim()) throw new Error("Enter a site or organization name.");
        result=JSON.stringify({"@context":"https://schema.org","@type":"Organization",name:name.trim(),url:url.href,description:schemaDescription.trim()},null,2);
        filename="schema-markup.json";
      }
      setOutput(result);
      setTimeout(()=>{},0);
      // Keep the generated file available in the page; download is a separate explicit action.
      setError("");
    } catch(e) { setOutput(""); setError(e.message||"Could not generate output."); }
  }
  const labels={meta:["Meta Tag Generator","Create title, description, canonical and Open Graph tags."],robots:["Robots.txt Generator","Create a starter robots.txt file for your website."],sitemap:["Sitemap.xml Generator","Build an XML sitemap from your website page paths."],schema:["Schema Markup Generator","Generate valid JSON-LD Organization structured data."]};
  const [heading,subheading]=labels[type]||labels.meta;
  return <main style={{maxWidth:900,margin:"0 auto",padding:"clamp(22px,5vw,56px) 16px 80px",color:"var(--foreground, #eef2ff)"}}>
    <p style={{letterSpacing:".14em",fontSize:12,fontWeight:800,color:"#8b7cff"}}>QUICKTOOLBOX · SEO WORKSPACE</p>
    <h1 style={{fontSize:"clamp(30px,5vw,48px)",margin:"10px 0"}}>{heading}</h1><p style={{color:"var(--muted-foreground,#aab2c5)"}}>{subheading} Runs locally in your browser.</p>
    {type==="meta"&&<><label style={field}>Page title<input style={input} value={title} onChange={e=>setTitle(e.target.value)} maxLength={70}/></label><label style={field}>Meta description<textarea style={input} rows={3} value={description} onChange={e=>setDescription(e.target.value)} maxLength={320}/></label><label style={field}>Canonical URL<input style={input} value={canonical} onChange={e=>setCanonical(e.target.value)}/></label></>}
    {type==="robots"&&<><label style={field}>Website URL<input style={input} value={site} onChange={e=>setSite(e.target.value)}/></label><p style={{color:"#aab2c5",fontSize:13}}>The generated starter file allows public pages and disallows /admin/ and /api/. Review it before publishing.</p></>}
    {type==="sitemap"&&<><label style={field}>Website URL<input style={input} value={site} onChange={e=>setSite(e.target.value)}/></label><label style={field}>Page paths (one per line)<textarea style={input} rows={7} value={paths} onChange={e=>setPaths(e.target.value)}/></label></>}
    {type==="schema"&&<><label style={field}>Organization / website name<input style={input} value={name} onChange={e=>setName(e.target.value)}/></label><label style={field}>Website URL<input style={input} value={schemaUrl} onChange={e=>setSchemaUrl(e.target.value)}/></label><label style={field}>Description<textarea style={input} rows={3} value={schemaDescription} onChange={e=>setSchemaDescription(e.target.value)}/></label></>}
    <button type="button" style={button} onClick={generate}>Generate {type==="robots"?"robots.txt":type==="sitemap"?"sitemap.xml":type==="schema"?"Schema Markup":"Meta Tags"}</button>
    {error&&<p role="alert" style={{color:"#ff8d8d",marginTop:14}}>{error}</p>}
    {output&&<section style={{marginTop:24}}><div style={{display:"flex",justifyContent:"space-between",gap:12,alignItems:"center",flexWrap:"wrap"}}><h2 style={{fontSize:18}}>Generated output</h2><button type="button" style={button} onClick={()=>saveText(output,type==="meta"?"meta-tags.html":type==="robots"?"robots.txt":type==="sitemap"?"sitemap.xml":"schema-markup.json",type==="sitemap"?"application/xml":"text/plain")}>Download file</button></div><pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",padding:18,borderRadius:14,background:"#0b1220",border:"1px solid #344054",color:"#c7e4ff",fontSize:13,lineHeight:1.6}}>{output}</pre></section>}
  </main>;
}
