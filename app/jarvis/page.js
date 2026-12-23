'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import './jarvis.css';

const TOOLS = [
  { icon: '🎓', title: 'Student Tools', detail: 'Study, grades and exams', href: '/student-tools', words: ['student', 'study', 'ছাত্র', 'স্টুডেন্ট', 'পড়াশোনা'] },
  { icon: '🧮', title: 'Scientific Calculator', detail: 'Calculate and solve', href: '/student-tools/scientific-calculator', words: ['calculator', 'calculate', 'ক্যালকুলেটর', 'হিসাব'] },
  { icon: '📊', title: 'Grade Calculator', detail: 'Marks and percentage', href: '/student-tools/grade-calculator', words: ['grade', 'percentage', 'নম্বর', 'শতকরা'] },
  { icon: '🧠', title: 'Free Local AI', detail: 'Run AI in your browser', href: '/ai/local', words: ['local ai', 'offline ai', 'লোকাল এআই'] },
  { icon: '🤖', title: 'AI Assistant', detail: 'Chat with QuickToolBox AI', href: '/ai', words: ['ai assistant', 'chat', 'এআই', 'চ্যাট'] },
];

const COPY = {
  en: {
    eyebrow: 'PERSONAL AI CONTROL CENTER', title: 'Meet JARVIS.', subtitle: 'Your voice-first assistant for QuickToolBox. Speak naturally in Bangla or English.',
    listen: 'Start listening', stop: 'Stop listening', speak: 'Voice replies', ready: 'Ready when you are',
    placeholder: 'Ask JARVIS anything, or say “open student tools”…', send: 'Send', tools: 'Quick tool access',
    history: 'Conversation', welcome: 'Hello! I’m JARVIS. I can answer questions, speak with you, and open supported QuickToolBox tools.',
    unsupported: 'Voice recognition is not supported in this browser. You can still type messages and use voice replies where available.',
    thinking: 'Thinking…', listening: 'Listening…', micDenied: 'Microphone access was blocked. Allow microphone permission in your browser.',
    toolOpened: 'Opening', error: 'I could not reach an AI provider. Check the AI provider configuration and try again.',
    language: 'Language', privacy: 'Voice is processed by your browser speech service. Microphone access starts only when you press Listen.',
  },
  bn: {
    eyebrow: 'আপনার ব্যক্তিগত AI কন্ট্রোল সেন্টার', title: 'পরিচিত হও JARVIS-এর সাথে।', subtitle: 'QuickToolBox-এর ভয়েস সহকারী। বাংলায় বা ইংরেজিতে স্বাভাবিকভাবে কথা বলুন।',
    listen: 'শোনা শুরু করো', stop: 'শোনা বন্ধ করো', speak: 'ভয়েসে উত্তর', ready: 'আপনার নির্দেশের অপেক্ষায়',
    placeholder: 'JARVIS-কে কিছু জিজ্ঞেস করুন, অথবা বলুন “স্টুডেন্ট টুলস খোলো”…', send: 'পাঠান', tools: 'দ্রুত Tools চালু করুন',
    history: 'কথোপকথন', welcome: 'আসসালামু আলাইকুম! আমি JARVIS। প্রশ্নের উত্তর দিতে, কথা বলতে এবং QuickToolBox-এর সমর্থিত Tools খুলতে পারি।',
    unsupported: 'এই ব্রাউজারে ভয়েস রিকগনিশন নেই। তবে লিখে কথা বলতে পারবেন এবং সমর্থিত হলে ভয়েস উত্তর শুনতে পারবেন।',
    thinking: 'ভাবছি…', listening: 'শুনছি…', micDenied: 'মাইক্রোফোন অনুমতি পাওয়া যায়নি। ব্রাউজারের সেটিংসে Microphone Allow করুন।',
    toolOpened: 'খুলছি', error: 'AI Provider-এর সাথে সংযোগ করা যায়নি। AI কনফিগারেশন পরীক্ষা করে আবার চেষ্টা করুন।',
    language: 'ভাষা', privacy: 'ভয়েস আপনার ব্রাউজারের Speech Service দিয়ে প্রসেস হয়। Listen চাপলেই শুধু মাইক্রোফোন চালু হবে।',
  },
};

const makeId = () => `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export default function JarvisPage() {
  const [lang, setLang] = useState('bn');
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceReplies, setVoiceReplies] = useState(true);
  const [error, setError] = useState('');
  const recognitionRef = useRef(null);
  const inputRef = useRef(null);
  const bottomRef = useRef(null);
  const t = COPY[lang];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, busy]);

  useEffect(() => () => {
    try { recognitionRef.current?.stop(); } catch {}
    if (typeof window !== 'undefined') window.speechSynthesis?.cancel();
  }, []);

  const speak = useCallback((text) => {
    if (!voiceReplies || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(String(text).slice(0, 1800));
    utterance.lang = /[\u0980-\u09FF]/.test(text) ? 'bn-BD' : 'en-US';
    utterance.rate = 1;
    window.speechSynthesis.speak(utterance);
  }, [voiceReplies]);

  const openTool = useCallback((text) => {
    const normalized = String(text).toLowerCase();
    const isOpenCommand = /(open|launch|go to|খোলো|চালু কর|যাও|ওপেন)/i.test(normalized);
    if (!isOpenCommand) return null;
    const tool = TOOLS.find(item => item.words.some(word => normalized.includes(word)));
    if (!tool) return null;
    const response = lang === 'bn' ? `${tool.title} খুলছি।` : `Opening ${tool.title}.`;
    setMessages(current => [...current, { id: makeId(), role: 'assistant', content: response }]);
    speak(response);
    window.location.assign(tool.href);
    return tool;
  }, [lang, speak]);

  async function send(value = draft) {
    const text = String(value || '').trim();
    if (!text || busy) return;
    setDraft('');
    setError('');
    const userMessage = { id: makeId(), role: 'user', content: text };
    const history = [...messages, userMessage].slice(-12);
    setMessages(history);
    if (openTool(text)) return;
    setBusy(true);
    try {
      const transcript = history.map(item => `${item.role === 'user' ? 'User' : 'Assistant'}: ${item.content}`).join('\n\n');
      const prompt = `You are JARVIS, the bilingual voice assistant inside QuickToolBox. Reply naturally in the same language as the latest user message (Bangla or English). Be concise, accurate, friendly and useful. You can explain QuickToolBox tools, but never claim to operate a tool unless the user explicitly asked to open one and the browser navigation was actually triggered. Never claim to control the user's computer, files, microphone, accounts, or external services.\n\nConversation:\n${transcript}\n\nJARVIS:`;
      const response = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.text || !data.source || data.source === 'local') throw new Error(data.error || t.error);
      const answer = { id: makeId(), role: 'assistant', content: data.text, source: data.source };
      setMessages(current => [...current, answer]);
      speak(data.text);
    } catch (err) {
      setError(err?.message || t.error);
    } finally {
      setBusy(false);
    }
  }

  function startListening() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) { setError(t.unsupported); return; }
    setError('');
    const recognition = new SpeechRecognition();
    recognition.lang = lang === 'bn' ? 'bn-BD' : 'en-US';
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = event => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) send(transcript);
    };
    recognition.onerror = event => {
      setListening(false);
      setError(event.error === 'not-allowed' ? t.micDenied : `Speech recognition: ${event.error}`);
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    try { recognition.start(); setListening(true); } catch { setListening(false); setError(t.unsupported); }
  }

  function stopListening() {
    try { recognitionRef.current?.stop(); } catch {}
    setListening(false);
  }

  return (
    <main className="jarvis-page">
      <div className="jarvis-grid-glow" aria-hidden="true" />
      <header className="jarvis-header">
        <Link href="/" className="jarvis-brand"><span className="jarvis-brand-mark">Q</span><span>QuickToolBox <b>JARVIS</b></span></Link>
        <div className="jarvis-header-actions">
          <label className="jarvis-language">{t.language}
            <select value={lang} onChange={event => setLang(event.target.value)} aria-label="Assistant language">
              <option value="bn">বাংলা</option><option value="en">English</option>
            </select>
          </label>
          <Link href="/ai" className="jarvis-text-link">Classic AI ↗</Link>
        </div>
      </header>

      <section className="jarvis-layout">
        <div className="jarvis-main-panel">
          <div className="jarvis-heading">
            <span className="jarvis-eyebrow"><i /> {t.eyebrow}</span>
            <h1>{t.title}</h1>
            <p>{t.subtitle}</p>
          </div>

          <div className="jarvis-core-wrap">
            <div className={listening ? 'jarvis-orbit listening' : 'jarvis-orbit'}><span /><span /><span /></div>
            <div className={listening ? 'jarvis-core listening' : 'jarvis-core'}><div className="jarvis-core-inner"><span>J</span><i>✦</i></div></div>
            <div className="jarvis-core-status"><i className={listening ? 'active' : ''} />{listening ? t.listening : busy ? t.thinking : t.ready}</div>
          </div>

          <div className="jarvis-controls">
            <button className={listening ? 'jarvis-mic-button active' : 'jarvis-mic-button'} onClick={listening ? stopListening : startListening} type="button">
              <span>{listening ? '■' : '🎙️'}</span>{listening ? t.stop : t.listen}
            </button>
            <label className="jarvis-voice-toggle"><input type="checkbox" checked={voiceReplies} onChange={event => setVoiceReplies(event.target.checked)} /><span className="jarvis-switch" />{t.speak}</label>
          </div>
          <p className="jarvis-privacy">{t.privacy}</p>

          <div className="jarvis-chat-panel">
            <div className="jarvis-chat-title"><span>{t.history}</span><button type="button" onClick={() => { setMessages([]); setError(''); window.speechSynthesis?.cancel(); }}>Clear</button></div>
            <div className="jarvis-messages">
              {messages.length === 0 && <div className="jarvis-welcome"><span>✦</span><p>{t.welcome}</p></div>}
              {messages.map(message => <article className={message.role === 'user' ? 'jarvis-message user' : 'jarvis-message assistant'} key={message.id}>
                <span className="jarvis-message-avatar">{message.role === 'user' ? 'You' : 'J'}</span>
                <div><small>{message.role === 'user' ? 'You' : 'JARVIS'}</small><p>{message.content}</p></div>
                {message.role === 'assistant' && <button type="button" aria-label="Speak this answer" onClick={() => speak(message.content)}>🔊</button>}
              </article>)}
              {busy && <div className="jarvis-busy"><i /><i /><i /> {t.thinking}</div>}
              <div ref={bottomRef} />
            </div>
            {error && <div className="jarvis-error" role="alert">{error}<button type="button" onClick={() => setError('')}>×</button></div>}
            <form className="jarvis-composer" onSubmit={event => { event.preventDefault(); send(); }}>
              <textarea ref={inputRef} rows={2} value={draft} onChange={event => setDraft(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); send(); } }} placeholder={t.placeholder} aria-label={t.placeholder} />
              <button type="submit" disabled={busy || !draft.trim()}>{t.send} ↑</button>
            </form>
          </div>
        </div>

        <aside className="jarvis-tools-panel">
          <div className="jarvis-tools-heading"><span className="jarvis-eyebrow">CONTROL DECK</span><h2>{t.tools}</h2><p>Open supported tools with one tap or a voice command.</p></div>
          <div className="jarvis-tool-list">
            {TOOLS.map(tool => <Link href={tool.href} className="jarvis-tool-card" key={tool.href}>
              <span className="jarvis-tool-icon">{tool.icon}</span><span className="jarvis-tool-copy"><b>{tool.title}</b><small>{tool.detail}</small></span><span className="jarvis-tool-arrow">↗</span>
            </Link>)}
          </div>
          <div className="jarvis-command-tip"><b>Try saying</b><p>“Open student tools”</p><p>“স্টুডেন্ট টুলস খোলো”</p><p>“Open calculator”</p></div>
        </aside>
      </section>
      <footer className="jarvis-footer"><span>© {new Date().getFullYear()} QuickToolBox · JARVIS</span><span>Voice features depend on browser and device support.</span></footer>
    </main>
  );
}
