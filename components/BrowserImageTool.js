"use client";

import { useEffect, useState } from "react";

const styles={wrap:{maxWidth:900,margin:"0 auto",padding:"clamp(22px,5vw,56px) 16px 80px",color:"var(--foreground,#eef2ff)",minWidth:0},field:{display:"grid",gap:8,margin:"16px 0",minWidth:0},input:{boxSizing:"border-box",width:"100%",minWidth:0,padding:12,borderRadius:12,border:"1px solid var(--border,#394150)",background:"var(--card,#111827)",color:"inherit"},button:{border:0,borderRadius:12,padding:"12px 18px",background:"linear-gradient(110deg,#7257ff,#16b8d4)",color:"white",fontWeight:700,cursor:"pointer"}};

export default function BrowserImageTool({mode}) {
 const [file,setFile]=useState(null),[width,setWidth]=useState("1200"),[height,setHeight]=useState("800"),[quality,setQuality]=useState(80),[format,setFormat]=useState(mode==="convert"?"image/webp":"image/jpeg"),[result,setResult]=useState(null),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 useEffect(()=>()=>{if(result?.url)URL.revokeObjectURL(result.url)},[result?.url]);
 const title={compress:"Image Compressor",resize:"Image Resizer",convert:"Image Converter"}[mode];

 function handleFileChange(event) {
  const selected=event.target.files?.[0]||null;
  setFile(selected);setResult(null);setError("");
  if(selected&&mode==="resize") {
   const objectUrl=URL.createObjectURL(selected),probe=new Image();
   probe.onload=()=>{setWidth(String(probe.naturalWidth));setHeight(String(probe.naturalHeight));URL.revokeObjectURL(objectUrl);};
   probe.onerror=()=>{URL.revokeObjectURL(objectUrl);setError("This image could not be opened. Try another file.");};
   probe.src=objectUrl;
  }
 }

 async function processImage(){
  setError("");setResult(null);
  if(!file)return setError("Choose an image first.");
  if(file.size>20*1024*1024)return setError("Maximum input size is 20 MB.");
  if(!/^image\/(jpeg|png|webp|gif|bmp)$/i.test(file.type))return setError("Choose a JPG, PNG, WebP, GIF or BMP image.");
  setBusy(true);
  try{
   const source=URL.createObjectURL(file),img=new Image();
   try{img.src=source;await img.decode();}finally{URL.revokeObjectURL(source);}
   if(!img.naturalWidth||!img.naturalHeight)throw new Error("The selected file does not contain a readable image.");
   const w=mode==="resize"?Number(width):Math.min(img.naturalWidth,Number(width)||img.naturalWidth);
   const h=mode==="resize"?Number(height):Math.round(img.naturalHeight*(w/img.naturalWidth));
   if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>8000||h>8000||w*h>16000000)throw new Error("Dimensions must be 1–8,000 px per side and no more than 16 megapixels for reliable mobile processing.");
   const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
   const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Your browser could not start image processing.");
   if(format==="image/jpeg"){ctx.fillStyle="#ffffff";ctx.fillRect(0,0,w,h);}
   ctx.drawImage(img,0,0,w,h);
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,format,quality/100));
   canvas.width=1;canvas.height=1;
   if(!blob)throw new Error("This browser could not create the selected output format.");
   const url=URL.createObjectURL(blob),ext=format==="image/jpeg"?"jpg":format==="image/png"?"png":"webp";
   setResult({url,name:file.name.replace(/\.[^.]+$/,"")+"."+ext,size:blob.size,originalSize:file.size,width:w,height:h});
  }catch(e){setError(e.message||"Image processing failed.");}finally{setBusy(false);}
 }

 const savings=result?Math.round((1-result.size/result.originalSize)*100):0;
 return <main className="qt-browser-image-tool" style={styles.wrap}>
  <p style={{letterSpacing:".14em",fontSize:12,fontWeight:800,color:"#8b7cff"}}>QUICKTOOLBOX · IMAGE WORKSPACE</p>
  <h1 style={{fontSize:"clamp(30px,5vw,48px)",margin:"10px 0"}}>{title}</h1>
  <p style={{color:"var(--muted-foreground,#aab2c5)"}}>Process images locally in your browser. Files are not uploaded to a server.</p>
  <label style={styles.field}>Choose image (JPG, PNG, WebP, GIF or BMP · up to 20 MB)<input style={styles.input} type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/bmp" onChange={handleFileChange}/></label>
  {file&&<p style={{fontSize:13,color:"#aab2c5",overflowWrap:"anywhere"}}>{file.name} · {(file.size/1024).toFixed(1)} KB</p>}
  {mode!=="compress"&&<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,150px),1fr))",gap:12,minWidth:0}}>
   <label style={styles.field}>Width (px)<input style={styles.input} type="number" min="1" max="8000" value={width} onChange={e=>setWidth(e.target.value)}/></label>
   <label style={styles.field}>Height (px)<input style={styles.input} type="number" min="1" max="8000" value={height} onChange={e=>setHeight(e.target.value)}/></label>
  </div>}
  {mode==="compress"&&<label style={styles.field}>Maximum output width (px)<input style={styles.input} type="number" min="1" max="8000" value={width} onChange={e=>setWidth(e.target.value)}/></label>}
  <label style={styles.field}>Output format<select style={styles.input} value={format} onChange={e=>setFormat(e.target.value)}><option value="image/jpeg">JPEG</option><option value="image/png">PNG</option><option value="image/webp">WebP</option></select></label>
  {format!=="image/png"&&<label style={styles.field}>Quality: {quality}%<input style={styles.input} type="range" min="10" max="100" value={quality} aria-label="Output quality" onChange={e=>setQuality(Number(e.target.value))}/></label>}
  <button type="button" style={{...styles.button,opacity:busy||!file?0.55:1}} onClick={processImage} disabled={busy||!file}>{busy?"Processing…":title}</button>
  {error&&<p role="alert" style={{color:"#ff8d8d"}}>{error}</p>}
  {result&&<section aria-live="polite" style={{marginTop:24,padding:18,borderRadius:16,border:"1px solid var(--border,#394150)",minWidth:0,overflow:"hidden"}}><h2 style={{fontSize:19}}>Ready to download</h2><p style={{color:"#aab2c5"}}>{result.width} × {result.height}px · {(result.size/1024).toFixed(1)} KB {savings>0?(`· ${savings}% smaller`):savings<0?(`· ${Math.abs(savings)}% larger`):"· same file size"}</p><img src={result.url} alt="Processed image preview" style={{display:"block",width:"auto",maxWidth:"100%",maxHeight:360,objectFit:"contain",margin:"16px auto",borderRadius:10}}/><a href={result.url} download={result.name} style={{...styles.button,display:"inline-block",textDecoration:"none",maxWidth:"100%",overflowWrap:"anywhere"}}>Download {result.name}</a></section>}
  <p style={{fontSize:12,color:"#aab2c5",marginTop:20}}>Note: JPEG does not support transparency. Resizing starts with the original image dimensions. Animated GIF files are converted from their first frame only. Maximum output size is 16 megapixels to help prevent memory issues on phones.</p>
 </main>;
}
