'use client';

import Link from 'next/link';
import { useCallback, useMemo, useRef, useState } from 'react';
import JarvisPermissionGate from '../../components/jarvis/JarvisPermissionGate';
import { parseJarvisActionCommand, normalizeJarvisAction, ALLOWED_JARVIS_TOOLS } from '../../lib/jarvis-permissions';
import './jarvis.css';

const TOOLS = [
  { title:'Student Tools', detail:'Study, diploma, ICT, career and results', href:'/student-tools', icon:'🎓', words:['student','study','স্টুডেন্ট','শিক্ষার্থী','পড়াশোনা','ডিপ্লোমা','engineering','ict','career','result checker'] },
  { title:'AI Agent', detail:'AI task assistance', href:'/ai-agent', icon:'🤖', words:['ai agent','agent','এআই এজেন্ট'] },
  { title:'AI Photo Editor', detail:'AI image editing', href:'/ai-photo-editor', icon:'🖼️', words:['ai photo editor','photo editor','ছবি এডিট'] },
  { title:'AI Platform', detail:'AI capabilities', href:'/ai-platform', icon:'✨', words:['ai platform','এআই প্ল্যাটফর্ম'] },
  { title:'AI Prompts', detail:'Prompt library', href:'/ai-prompts', icon:'💡', words:['ai prompts','prompts','প্রম্পট'] },
  { title:'CV Maker', detail:'Create a CV', href:'/cv-maker', icon:'📄', words:['cv maker','resume','সিভি'] },
  { title:'Dashboard', detail:'Toolbox overview', href:'/dashboard', icon:'📊', words:['dashboard','ড্যাশবোর্ড'] },
  { title:'Favorites', detail:'Favorite tools', href:'/favorites', icon:'⭐', words:['favorites','প্রিয়'] },
  { title:'File Converter', detail:'Convert file formats', href:'/file-converter', icon:'🔄', words:['file converter','convert file','কনভার্টার'] },
  { title:'History', detail:'Recent activity', href:'/history', icon:'🕘', words:['history','হিস্ট্রি'] },
  { title:'JSON Formatter', detail:'Format and validate JSON', href:'/json-formatter', icon:'🧩', words:['json formatter','json','জেসন'] },
  { title:'Password Generator', detail:'Generate secure passwords', href:'/password-generator', icon:'🔐', words:['password generator','password','পাসওয়ার্ড'] },
  { title:'Photo Studio', detail:'Visual content tools', href:'/photo-studio', icon:'📸', words:['photo studio','স্টুডিও'] },
  { title:'QR Code', detail:'Create QR codes', href:'/qr-code', icon:'▦', words:['qr code','qr','কিউআর'] },
  { title:'Unit Converter', detail:'Convert units', href:'/unit-converter', icon:'📐', words:['unit converter','units','একক'] },
  { title:'Profile', detail:'Your profile', href:'/profile', icon:'🪪', words:['profile','প্রোফাইল'] },
  { title:'Settings', detail:'Preferences', href:'/settings', icon:'⚙️', words:['settings','সেটিংস'] },
  { title:'Saved Items', detail:'Saved content', href:'/saved', icon:'📌', words:['saved items','saved','সেভ'] },
  { title:'Login', detail:'Sign in to your account', href:'/login', icon:'🔑', words:['login','sign in','লগইন'] },
  { title:'Reset Password', detail:'Recover account access', href:'/reset-password', icon:'🔓', words:['reset password','forgot password','পাসওয়ার্ড রিসেট'] },
];
const makeId = () => 'j-' + Date.now() + '-' + Math.random().toString(36).slice(2,7);

export default function JarvisPage() {
  const [lang,setLang] = useState('bn');
  const [draft,setDraft] = useState('');
  const [messages,setMessages] = useState([]);
  const [busy,setBusy] = useState(false);
  const [voice,setVoice] = useState(true);
  const [pending,setPending] = useState(null);
  const [error,setError] = useState('');
  const inputRef = useRef(null);
  const tools = useMemo(() => TOOLS, []);
  const speak = useCallback((value) => {
    if (!voice || typeof window === 'undefined' || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(String(value).slice(0,1600));
    utterance.lang = /[\u0980-\u09FF]/.test(value) ? 'bn-BD' : 'en-US';
    window.speechSynthesis.speak(utterance);
  },[voice]);
  const requestOpen = useCallback((tool) => setPending({type:'tool',target:tool.href,summary:'Open ' + tool.title,details:tool.detail}),[]);
  const approve = useCallback(async (action) => {
    const normalized = normalizeJarvisAction(action);
    if (!normalized.allowed) { setError('এই Action অনুমোদিত নয়।'); return; }
    if (action.type === 'tool') {
      if (!ALLOWED_JARVIS_TOOLS.has(action.target) || !TOOLS.some(tool => tool.href === action.target)) { setError('এই Tool route অনুমোদিত নয়।'); return; }
      setPending(null);
      window.location.assign(action.target);
      return;
    }
    try {
      const issue = await fetch('/api/jarvis/approval', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({operation:'issue',action:normalized.action}) });
      const issued = await issue.json().catch(()=>({}));
      if (!issue.ok || !issued.ticket) throw new Error(issued.error || 'Approval Ticket তৈরি করা যায়নি।');
      const execute = await fetch('/api/jarvis/execute', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({action:normalized.action,ticket:issued.ticket}) });
      const result = await execute.json().catch(()=>({}));
      if (!execute.ok || !result.ok) throw new Error(result.error || 'অনুমোদিত কাজটি সম্পন্ন হয়নি।');
      if (action.type === 'delete' && result.executor === 'browser_local_storage') {
        const keys = { favorite:'qtb_favorites', saved_item:'qtb_saved', history:'qtb_history' };
        const key = keys[action.resource];
        let rows = [];
        try { rows = JSON.parse(localStorage.getItem(key) || '[]'); } catch { rows = []; }
        if (!Array.isArray(rows)) rows = [];
        const next = action.resource === 'favorite'
          ? rows.filter(value => value !== action.recordId)
          : action.resource === 'history'
            ? rows.filter(value => value?.id !== action.recordId)
            : rows.filter(value => value?.id !== action.recordId);
        if (next.length === rows.length) throw new Error('এই ID-র কোনো browser-local record পাওয়া যায়নি। Ticket নিরাপত্তার জন্য ইতিমধ্যে ব্যবহার হয়ে গেছে; নতুন approval নিন।');
        localStorage.setItem(key, JSON.stringify(next));
      }
      setPending(null);
      setMessages(current=>current.concat({id:makeId(),role:'assistant',content:action.type === 'update' ? 'আপনার Profile নিরাপদে Update হয়েছে।' : 'নির্দিষ্ট browser-local record সফলভাবে Delete হয়েছে।'}));
    } catch (e) { setError(e && e.message ? e.message : 'Permission verification failed.'); }
  },[]);

  async function send(value) {
    const text = String(value === undefined ? draft : value).trim();
    if (!text || busy) return;
    setDraft('');
    setError('');
    const userMessage = {id:makeId(),role:'user',content:text};
    const history = messages.concat(userMessage).slice(-10);
    setMessages(history);
    if (/^(list|show) saved items$/i.test(text)) {
      try {
        const rows = JSON.parse(localStorage.getItem('qtb_saved') || '[]');
        const items = Array.isArray(rows) ? rows : [];
        const identified = items.map(item => ({...item, id:item?.id || crypto.randomUUID()}));
        localStorage.setItem('qtb_saved', JSON.stringify(identified));
        const listing = identified.length ? identified.map(item => `• ${item.title || 'Saved result'} — ID: ${item.id}`).join('\\n') : 'কোনো Saved Item নেই।';
        setMessages(current=>current.concat({id:makeId(),role:'assistant',content:listing}));
      } catch { setError('Saved Items পড়া যায়নি।'); }
      return;
    }
    if (/^(list|show) favorites$/i.test(text)) {
      try {
        const rows = JSON.parse(localStorage.getItem('qtb_favorites') || '[]');
        const listing = Array.isArray(rows) && rows.length ? rows.map(slug=>`• ${slug}`).join('\\n') : 'কোনো Favorite নেই।';
        setMessages(current=>current.concat({id:makeId(),role:'assistant',content:listing}));
      } catch { setError('Favorites পড়া যায়নি।'); }
      return;
    }
    if (/^(list|show) history$/i.test(text)) {
      try {
        const rows = JSON.parse(localStorage.getItem('qtb_history') || '[]');
        const items = Array.isArray(rows) ? rows : [];
        const identified = items.filter(item=>item?.slug).map(item=>({...item, id:item.id || crypto.randomUUID()}));
        localStorage.setItem('qtb_history', JSON.stringify(identified));
        const listing = identified.length ? identified.map(item=>`• ${item.title || item.slug} — ID: ${item.id}`).join('\\n') : 'কোনো History নেই।';
        setMessages(current=>current.concat({id:makeId(),role:'assistant',content:listing}));
      } catch { setError('History পড়া যায়নি।'); }
      return;
    }
    const requestedAction = parseJarvisActionCommand(text);
    if (requestedAction && requestedAction.error) { setError(requestedAction.error); return; }
    if (requestedAction) {
      const checked = normalizeJarvisAction(requestedAction);
      if (!checked.allowed) { setError('এই Update/Delete অনুরোধটি অনুমোদিত নয়।'); return; }
      setPending(checked.action);
      return;
    }
    const command = text.toLowerCase();
    if (/(open|launch|go to|খোলো|চালু কর|যাও|ওপেন)/i.test(command)) {
      const match = tools.find(tool => tool.words.some(word => command.includes(word)));
      if (match) { requestOpen(match); return; }
    }
    setBusy(true);
    try {
      const prompt = 'You are JARVIS inside QuickToolBox. Reply in the same language, Bangla or English. You may explain these site pages: ' + tools.map(x=>x.title).join(', ') + '. You may only navigate after the user explicitly asks and approves the permission dialog. Never claim to change, delete, upload, convert or submit data. Never control the PC, external browser, files, accounts or external services. Conversation: ' + history.map(x=>x.role+': '+x.content).join('\n') + '\nJARVIS:';
      const response = await fetch('/api/ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt})});
      const data = await response.json().catch(()=>({}));
      if (!response.ok || !data.text || !data.source || data.source === 'local') throw new Error(data.error || 'AI service unavailable.');
      setMessages(current=>current.concat({id:makeId(),role:'assistant',content:data.text}));
      speak(data.text);
    } catch(e) { setError(e && e.message ? e.message : 'AI service unavailable.'); }
    finally { setBusy(false); }
  }

  function startVoice() {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) { setError('এই ব্রাউজারে Speech Recognition সমর্থিত নয়।'); return; }
    const recognition = new Recognition();
    recognition.lang = lang === 'bn' ? 'bn-BD' : 'en-US';
    recognition.interimResults = false;
    recognition.onresult = event => { const spoken = event.results && event.results[0] && event.results[0][0].transcript; if (spoken) send(spoken); };
    recognition.onerror = event => setError('Speech error: ' + event.error);
    recognition.start();
  }

  return <main className="jarvis-page">
    <header className="jarvis-header"><Link href="/" className="jarvis-brand"><span className="jarvis-brand-mark">Q</span><span>QuickToolBox <b>JARVIS</b></span></Link><label className="jarvis-language">ভাষা <select value={lang} onChange={e=>setLang(e.target.value)}><option value="bn">বাংলা</option><option value="en">English</option></select></label></header>
    <section className="jarvis-layout"><div className="jarvis-main-panel">
      <div className="jarvis-heading"><span className="jarvis-eyebrow">QUICKTOOLBOX CONTROL CENTER</span><h1>JARVIS Site Control</h1><p>{lang==='bn'?'QuickToolBox-এর Tool ও Feature খুঁজে খুলতে বাংলায় বা ইংরেজিতে বলুন।':'Find and open QuickToolBox tools and features in Bangla or English.'}</p></div>
      <div className="jarvis-chat-panel"><div className="jarvis-chat-title"><span>Conversation</span><button type="button" onClick={()=>{setMessages([]);setError('');}}>Clear</button></div>
        <div className="jarvis-messages">{messages.length===0?<div className="jarvis-welcome">✦<p>{lang==='bn'?'আমি প্রশ্নের উত্তর দিতে এবং তালিকার QuickToolBox পেজ খুলতে পারি। প্রতিটি পেজ খোলার আগে অনুমতি চাইব।':'I can answer questions and open listed QuickToolBox pages after asking permission.'}</p></div>:messages.map(m=><article className={m.role==='user'?'jarvis-message user':'jarvis-message'} key={m.id}><span className="jarvis-message-avatar">{m.role==='user'?'You':'J'}</span><div><small>{m.role==='user'?'You':'JARVIS'}</small><p>{m.content}</p></div></article>)}{busy&&<div className="jarvis-busy">Thinking…</div>}</div>
        {error&&<div className="jarvis-error" role="alert">{error}<button type="button" onClick={()=>setError('')}>×</button></div>}
        <form className="jarvis-composer" onSubmit={e=>{e.preventDefault();send();}}><textarea ref={inputRef} rows={2} value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send();}}} placeholder={lang==='bn'?'যেমন: JSON Formatter খোলো':'Try: open JSON formatter'}/><button type="submit" disabled={busy||!draft.trim()}>{lang==='bn'?'পাঠান':'Send'} ↑</button></form>
      </div>
      <div className="jarvis-controls"><button className="jarvis-mic-button" type="button" onClick={startVoice}>🎙️ {lang==='bn'?'শোনা শুরু':'Listen'}</button><label className="jarvis-voice-toggle"><input type="checkbox" checked={voice} onChange={e=>setVoice(e.target.checked)}/>{lang==='bn'?'ভয়েস উত্তর':'Voice replies'}</label></div>
      <p className="jarvis-privacy">Tool, Update ও Delete-এর আগে আলাদা অনুমতি লাগবে। Update/Delete ticket যাচাই হয়; এই সংস্করণে ডেটা পরিবর্তনের executor নেই।</p>
    </div><aside className="jarvis-tools-panel"><div className="jarvis-tools-heading"><span className="jarvis-eyebrow">SITE DIRECTORY</span><h2>QuickToolBox Tools & Features</h2><p>নির্বাচিত Tool খুলতে JARVIS-এর অনুমতি দিন।</p></div><div className="jarvis-tool-list">{tools.map(tool=><button type="button" className="jarvis-tool-card" key={tool.href} onClick={()=>requestOpen(tool)}><span className="jarvis-tool-icon">{tool.icon}</span><span className="jarvis-tool-copy"><b>{tool.title}</b><small>{tool.detail}</small></span><span className="jarvis-tool-arrow">→</span></button>)}</div></aside></section>
    {pending&&<JarvisPermissionGate action={pending} onApprove={approve} onCancel={()=>setPending(null)}/>}
  </main>;
}
