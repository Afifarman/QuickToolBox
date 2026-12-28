'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import JarvisPermissionGate from '../../components/jarvis/JarvisPermissionGate';
import { parseJarvisActionCommand, normalizeJarvisAction, ALLOWED_JARVIS_TOOLS } from '../../lib/jarvis-permissions';
import { ensureJarvisLocalRecordIds, removeJarvisLocalRecord, JARVIS_LOCAL_STORAGE_KEYS } from '../../lib/jarvis-local-records';
import JarvisMonitoringPanel from '../../components/jarvis/JarvisMonitoringPanel';
import JarvisAnalyticsPanel from '../../components/jarvis/JarvisAnalyticsPanel';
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
  const [listening,setListening] = useState(false);
  const [voiceSupported,setVoiceSupported] = useState(false);
  const [pending,setPending] = useState(null);
  const [error,setError] = useState('');
  const inputRef = useRef(null);
  const recognitionRef = useRef(null);
  const tools = useMemo(() => TOOLS, []);
  const copy = lang === 'bn';
  const status = listening ? (copy ? 'আপনার কথা শুনছি' : 'Listening to you') : busy ? (copy ? 'ভাবছি…' : 'Thinking…') : (copy ? 'সিস্টেম প্রস্তুত' : 'System ready');

  useEffect(() => {
    setVoiceSupported(Boolean(window.SpeechRecognition || window.webkitSpeechRecognition));
    return () => {
      recognitionRef.current?.stop?.();
      if (window.speechSynthesis) window.speechSynthesis.cancel();
    };
  }, []);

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
    if (!normalized.allowed) { setError(copy ? 'এই Action অনুমোদিত নয়।' : 'This action is not allowed.'); return; }
    if (action.type === 'tool') {
      if (!ALLOWED_JARVIS_TOOLS.has(action.target) || !TOOLS.some(tool => tool.href === action.target)) { setError(copy ? 'এই Tool route অনুমোদিত নয়।' : 'This tool route is not allowed.'); return; }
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
      if (action.type === 'update') {
        if (result.executed !== true || result.resource !== 'profile') throw new Error('Update executor did not confirm the profile change.');
      } else if (action.type === 'delete') {
        if (result.authorized !== true || result.executor !== 'browser_local_storage' || result.executed !== false) throw new Error('Delete authorization response was invalid.');
        const key = JARVIS_LOCAL_STORAGE_KEYS[action.resource];
        if (!key) throw new Error('Unsupported local collection.');
        let rows = [];
        try { rows = JSON.parse(localStorage.getItem(key) || '[]'); } catch { rows = []; }
        if (!Array.isArray(rows)) rows = [];
        const removal = removeJarvisLocalRecord(action.resource, rows, action.recordId);
        if (!removal.removed) throw new Error('এই ID-র কোনো browser-local record পাওয়া যায়নি। Ticket ইতিমধ্যে ব্যবহার হয়েছে; নতুন approval নিন।');
        localStorage.setItem(key, JSON.stringify(removal.records));
      }
      setPending(null);
      setMessages(current=>current.concat({id:makeId(),role:'assistant',content:action.type === 'update'
        ? (copy ? 'আপনার Profile নিরাপদে Update হয়েছে।' : 'Your profile was updated securely.')
        : (copy ? 'নির্দিষ্ট browser-local record সফলভাবে Delete হয়েছে।' : 'The selected browser-local record was deleted.')}));
    } catch (e) { setError(e && e.message ? e.message : 'Permission verification failed.'); }
  },[copy]);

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
        const identified = ensureJarvisLocalRecordIds('saved_item', items);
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
        const identified = ensureJarvisLocalRecordIds('history', items);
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
      if (!checked.allowed) { setError(copy ? 'এই Update/Delete অনুরোধটি অনুমোদিত নয়।' : 'This Update/Delete request is not allowed.'); return; }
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
      const response = await fetch('/api/ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt,assistant:'jarvis'})});
      const data = await response.json().catch(()=>({}));
      if (!response.ok || !data.text || !data.source || data.source === 'local') throw new Error(data.error || (copy ? 'AI service পাওয়া যাচ্ছে না।' : 'AI service unavailable.'));
      setMessages(current=>current.concat({id:makeId(),role:'assistant',content:data.text}));
      speak(data.text);
    } catch(e) { setError(e && e.message ? e.message : 'AI service unavailable.'); }
    finally { setBusy(false); }
  }

  function startVoice() {
    if (listening) { recognitionRef.current?.stop?.(); setListening(false); return; }
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) { setError(copy ? 'এই ব্রাউজারে Voice Input সমর্থিত নয়। Chrome বা Edge ব্যবহার করুন।' : 'Voice input is not supported in this browser. Try Chrome or Edge.'); return; }
    const recognition = new Recognition();
    recognitionRef.current = recognition;
    recognition.lang = copy ? 'bn-BD' : 'en-US';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.onstart = () => { setListening(true); setError(''); };
    recognition.onresult = event => {
      const spoken = Array.from(event.results || []).map(result => result[0]?.transcript || '').join(' ').trim();
      if (spoken && event.results[event.results.length - 1].isFinal) send(spoken);
    };
    recognition.onerror = event => { setListening(false); if (event.error !== 'aborted' && event.error !== 'no-speech') setError('Speech error: ' + event.error); };
    recognition.onend = () => setListening(false);
    try { recognition.start(); } catch { setListening(false); setError(copy ? 'মাইক্রোফোন চালু করা যায়নি।' : 'Could not start microphone.'); }
  }

  const suggestions = copy ? ['JSON Formatter খোলো','Student Tools দেখাও','তুমি কী করতে পারো?'] : ['Open JSON Formatter','Show Student Tools','What can you do?'];

  return <main className="jarvis-page">
    <div className="jarvis-bg-grid" aria-hidden="true" />
    <header className="jarvis-header">
      <Link href="/" className="jarvis-brand"><span className="jarvis-brand-mark">Q</span><span>QuickToolBox <b>JARVIS</b></span></Link>
      <div className="jarvis-header-right"><Link className="jarvis-autonomy-link" href="/jarvis/autonomy">JARVIS 3.0 Center ↗</Link><span className="jarvis-secure"><i /> {copy ? 'সুরক্ষিত সেশন' : 'Secure session'}</span><label className="jarvis-language"><span>◉</span><select aria-label="Interface language" value={lang} onChange={e=>setLang(e.target.value)}><option value="bn">বাংলা</option><option value="en">English</option></select></label></div>
    </header>

    <section className="jarvis-hero">
      <div className="jarvis-hero-copy"><span className="jarvis-eyebrow"><span className="jarvis-eyebrow-dot" /> QUICKTOOLBOX INTELLIGENCE</span><h1>{copy ? <>তোমার <em>AI Command</em><br/>Center</> : <>Your <em>AI Command</em><br/>Center</>}</h1><p>{copy ? 'কথা বলো, নির্দেশ দাও—QuickToolBox-এর টুল খুঁজে নাও আরও সহজে।' : 'Talk naturally, give a command, and navigate QuickToolBox with confidence.'}</p><div className="jarvis-hero-pills"><span>✦ {copy ? 'বাংলা ও English' : 'Bangla & English'}</span><span>⌁ {copy ? 'Voice Enabled' : 'Voice enabled'}</span><span>⬡ {copy ? 'Permission Protected' : 'Permission protected'}</span></div></div>
      <div className="jarvis-core-stage" aria-label="JARVIS AI core"><div className="jarvis-orbit orbit-one"/><div className="jarvis-orbit orbit-two"/><div className="jarvis-orbit orbit-three"/><div className="jarvis-core-glow"/><div className="jarvis-core"><div className="jarvis-core-inner"><span>J</span><small>AI CORE</small></div></div><span className="jarvis-core-caption">{status}</span></div>
    </section>

    <section className="jarvis-layout">
      <div className="jarvis-main-panel">
        <div className="jarvis-panel-top"><div><span className="jarvis-eyebrow">LIVE ASSISTANT</span><h2>{copy ? 'JARVIS-এর সাথে কথা বলো' : 'Talk to JARVIS'}</h2></div><span className={'jarvis-status '+(listening?'is-listening':'')}><i/>{status}</span></div>
        <div className={'jarvis-voice-visualizer '+(listening?'is-active':'')} aria-hidden="true">{Array.from({length:27},(_,i)=><span key={i} style={{'--bar':(i%7)+1}}/>)}</div>
        <div className="jarvis-chat-panel">
          <div className="jarvis-chat-title"><span><i/> {copy ? 'কথোপকথন' : 'Conversation'}</span><button type="button" onClick={()=>{setMessages([]);setError('');}}>{copy ? 'মুছুন' : 'Clear chat'}</button></div>
          <div className="jarvis-messages" aria-live="polite">{messages.length===0?<div className="jarvis-welcome"><span className="jarvis-welcome-star">✦</span><strong>{copy ? 'হ্যালো! আমি JARVIS।' : 'Hello! I am JARVIS.'}</strong><p>{copy ? 'আমি QuickToolBox-এর টুল খুঁজে দিতে এবং ব্যবহার করতে সাহায্য করব। শুরু করতে নিচের একটি কমান্ড বেছে নাও।' : 'I can help you find and navigate QuickToolBox tools. Choose a command to get started.'}</p><div className="jarvis-suggestions">{suggestions.map(item=><button type="button" key={item} onClick={()=>send(item)}>{item}<span>↗</span></button>)}</div></div>:messages.map(m=><article className={m.role==='user'?'jarvis-message user':'jarvis-message'} key={m.id}><span className="jarvis-message-avatar">{m.role==='user'?'You':'J'}</span><div><small>{m.role==='user'?'You':'JARVIS'}</small><p>{m.content}</p></div></article>)}{busy&&<div className="jarvis-busy"><span/> {copy ? 'উত্তর তৈরি হচ্ছে…' : 'Preparing response…'}</div>}</div>
          {error&&<div className="jarvis-error" role="alert">{error}<button type="button" onClick={()=>setError('')} aria-label="Dismiss error">×</button></div>}
          <form className="jarvis-composer" onSubmit={e=>{e.preventDefault();send();}}><textarea ref={inputRef} rows={2} value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send();}}} placeholder={copy ? 'এখানে লিখুন অথবা মাইক্রোফোনে কথা বলুন…' : 'Type a message or use your microphone…'}/><button type="submit" disabled={busy||!draft.trim()} aria-label="Send message">↑</button></form>
        </div>
        <div className="jarvis-controls"><button className={'jarvis-mic-button '+(listening?'is-listening':'')} type="button" onClick={startVoice} disabled={busy}><span>{listening?'■':'🎙'}</span>{listening ? (copy?'শোনা বন্ধ করুন':'Stop listening') : (copy?'কথা বলুন':'Speak to JARVIS')}</button><label className="jarvis-voice-toggle"><input type="checkbox" checked={voice} onChange={e=>setVoice(e.target.checked)}/><span className="jarvis-switch"/>{copy?'Voice উত্তর':'Voice replies'}</label><span className="jarvis-mic-hint">{voiceSupported ? (copy?'মাইক্রোফোন অনুমতি প্রয়োজন':'Microphone permission required') : (copy?'এই ব্রাউজারে Voice Input নেই':'Voice input unavailable')}</span></div>
        <p className="jarvis-privacy"><span>⬡</span> {copy ? 'Profile Update ও নির্দিষ্ট Local Delete-এর আগে Approval এবং Delete-এর জন্য DELETE confirmation বাধ্যতামূলক।' : 'Profile updates and exact local deletes require approval; deletes also require typing DELETE.'}</p>
      </div>

      <aside className="jarvis-tools-panel"><div className="jarvis-tools-heading"><span className="jarvis-eyebrow">QUICK ACCESS</span><h2>{copy?'তোমার Tools':'Your tools'}</h2><p>{copy?'নির্বাচন করো, JARVIS অনুমতি চাইবে।':'Choose a tool; JARVIS will ask before opening it.'}</p></div><div className="jarvis-tool-list">{tools.map((tool,index)=><button type="button" className="jarvis-tool-card" key={tool.href} onClick={()=>requestOpen(tool)}><span className="jarvis-tool-index">{String(index+1).padStart(2,'0')}</span><span className="jarvis-tool-icon">{tool.icon}</span><span className="jarvis-tool-copy"><b>{tool.title}</b><small>{tool.detail}</small></span><span className="jarvis-tool-arrow">↗</span></button>)}</div><div className="jarvis-tool-foot"><span>✦</span>{copy?'২০টি Quick Access পেজ':'20 quick-access destinations'}</div></aside>
    </section>
    <JarvisMonitoringPanel language={lang} />
    <JarvisAnalyticsPanel language={lang} />
    <footer className="jarvis-footer"><span>QUICKTOOLBOX <b>JARVIS</b></span><span>{copy?'তোমার কাজ, তোমার নিয়ন্ত্রণ।':'Your tools. Your control.'}</span></footer>
    {pending&&<JarvisPermissionGate action={pending} onApprove={approve} onCancel={()=>setPending(null)}/>}
  </main>;
}
