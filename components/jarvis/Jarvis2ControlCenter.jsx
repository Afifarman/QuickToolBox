'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  createJarvisReminder,
  getDueJarvisReminders,
  normalizeJarvisMemory,
} from '../../lib/jarvis2-local';
import './Jarvis2ControlCenter.css';

const MODULES = [
  { id:'growth', icon:'📈', title:'Website Growth', bn:'ওয়েবসাইট গ্রোথ', status:'planned', detail:'Visitor, popular tools, engagement ও growth trend বিশ্লেষণের ভিত্তি। Analytics source যুক্ত না হওয়া পর্যন্ত কোনো visitor সংখ্যা দেখানো হবে না।' },
  { id:'seo', icon:'🔎', title:'SEO Manager', bn:'SEO ম্যানেজার', status:'planned', detail:'Meta tags, sitemap, broken links ও content opportunities audit করার পরিকল্পনা। Search Console সংযোগ ছাড়া Google ranking দাবি করা হবে না।' },
  { id:'bugs', icon:'🧪', title:'Bug Hunter', bn:'বাগ হান্টার', status:'foundation', detail:'Read-only website health monitoring বর্তমানে আছে। পরবর্তী ধাপে tool input/output test suite ও evidence-based bug reports যুক্ত হবে।' },
  { id:'support', icon:'💬', title:'Visitor Support', bn:'ভিজিটর সাপোর্ট', status:'planned', detail:'FAQ, tool guidance এবং feedback workflow। বাস্তব visitor chat চালুর আগে privacy ও moderation controls লাগবে।' },
  { id:'research', icon:'🧭', title:'Tool Research', bn:'টুল রিসার্চ', status:'planned', detail:'নতুন free tools, competitor gaps ও feature ideas নিয়ে research brief তৈরি করবে; নিজে থেকে external service চালু করবে না।' },
  { id:'content', icon:'✍️', title:'Content Studio', bn:'কনটেন্ট স্টুডিও', status:'planned', detail:'SEO article outline, tool descriptions ও social post draft তৈরি করবে। Publish করার আগে অনুমোদন লাগবে।' },
  { id:'security', icon:'🛡️', title:'Security Guard', bn:'সিকিউরিটি গার্ড', status:'planned', detail:'Configuration ও dependency audit-এর জন্য read-only checklist। কোনো secret বা credential প্রকাশ করবে না।' },
  { id:'automation', icon:'⏱️', title:'Automation', bn:'অটোমেশন', status:'local', detail:'এই Preview tab খোলা থাকলে browser-local reminder দেখাবে। Server-side বা background automation এখনো সক্রিয় নয়।' },
  { id:'analytics', icon:'📊', title:'Business Analytics', bn:'বিজনেস অ্যানালিটিক্স', status:'planned', detail:'Source data সংযুক্ত হলে usage ও performance report তৈরি করবে। অনুমান করে data তৈরি করবে না।' },
  { id:'assistant', icon:'🎙️', title:'Personal Assistant', bn:'পার্সোনাল অ্যাসিস্ট্যান্ট', status:'foundation', detail:'বাংলা/ইংরেজি voice interface আগে থেকেই আছে। ঐচ্ছিক local memory এই সংস্করণে যোগ হচ্ছে।' },
];

const LABELS = {
  bn: { eyebrow:'JARVIS 2.0 • CONTROL CENTER', title:'নতুন ক্ষমতা ও অটোমেশন', intro:'নিচের মডিউলগুলো ধাপে ধাপে চালু হবে। প্রতিটি সংযোগ ও কাজের অবস্থা স্পষ্টভাবে দেখানো হবে।', planned:'পরিকল্পনায়', foundation:'ভিত্তি আছে', local:'Browser-local', memory:'Local Conversation Memory', memoryDesc:'চালু করলে কথোপকথনের সর্বশেষ ১২টি বার্তা শুধু এই ব্রাউজারের Local Storage-এ থাকবে। Server-এ পাঠানো হবে না।', enable:'Memory চালু', disable:'Memory বন্ধ', clear:'Saved memory মুছুন', saved:'এই ব্রাউজারে memory সংরক্ষিত', off:'Memory বন্ধ আছে', reminder:'ব্যক্তিগত Reminder', reminderDesc:'এই পেজ খোলা থাকলে নির্ধারিত সময়ে reminder দেখাবে। এটি background service নয়।', taskPlaceholder:'যে কাজটি মনে করিয়ে দিতে হবে', add:'Reminder যোগ', due:'সময়', empty:'এখনো কোনো reminder নেই।', remove:'মুছুন', dueNow:'Reminder', openMonitor:'Website Monitor দেখুন', selected:'নির্বাচিত মডিউল', privacy:'Privacy: local memory ও reminder এই browser-এ থাকে। Browser data clear করলে এগুলো মুছে যেতে পারে।' },
  en: { eyebrow:'JARVIS 2.0 • CONTROL CENTER', title:'New capabilities & automation', intro:'Modules will be enabled in stages. Integration and execution status will be shown honestly.', planned:'Planned', foundation:'Foundation ready', local:'Browser-local', memory:'Local Conversation Memory', memoryDesc:'When enabled, the latest 12 conversation messages stay only in this browser Local Storage. They are not sent to a server.', enable:'Enable memory', disable:'Disable memory', clear:'Clear saved memory', saved:'Memory saved in this browser', off:'Memory is off', reminder:'Personal reminders', reminderDesc:'Reminders appear while this page is open. This is not a background service.', taskPlaceholder:'What should JARVIS remind you about?', add:'Add reminder', due:'Due time', empty:'No reminders yet.', remove:'Remove', dueNow:'Reminder', openMonitor:'View Website Monitor', selected:'Selected module', privacy:'Privacy: local memory and reminders stay in this browser. Clearing browser data may remove them.' },
};

export default function Jarvis2ControlCenter({ language='bn', messages=[], onRestoreMessages }) {
  const isBn = language === 'bn';
  const t = isBn ? LABELS.bn : LABELS.en;
  const [selected, setSelected] = useState('bugs');
  const [memoryEnabled, setMemoryEnabled] = useState(false);
  const [memoryReady, setMemoryReady] = useState(false);
  const [memorySaved, setMemorySaved] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [tasksReady, setTasksReady] = useState(false);
  const [taskText, setTaskText] = useState('');
  const [taskTime, setTaskTime] = useState('');
  const [alertText, setAlertText] = useState('');

  const selectedModule = useMemo(() => MODULES.find(item => item.id === selected) || MODULES[0], [selected]);

  useEffect(() => {
    try {
      const enabled = window.localStorage.getItem('qtx-jarvis-memory-enabled') === 'true';
      setMemoryEnabled(enabled);
      if (enabled) {
        const raw = window.localStorage.getItem('qtx-jarvis-memory');
        if (raw) onRestoreMessages?.(normalizeJarvisMemory(JSON.parse(raw)));
      }
    } catch {
      setMemorySaved(false);
    } finally {
      setMemoryReady(true);
    }
  }, [onRestoreMessages]);

  useEffect(() => {
    if (!memoryReady) return;
    try {
      window.localStorage.setItem('qtx-jarvis-memory-enabled', memoryEnabled ? 'true' : 'false');
      if (memoryEnabled) {
        window.localStorage.setItem('qtx-jarvis-memory', JSON.stringify(normalizeJarvisMemory(messages)));
        setMemorySaved(true);
      } else {
        setMemorySaved(window.localStorage.getItem('qtx-jarvis-memory') !== null);
      }
    } catch {
      setMemorySaved(false);
    }
  }, [memoryEnabled, memoryReady, messages]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem('qtx-jarvis-reminders');
      if (raw) setTasks(JSON.parse(raw).filter(item => item && typeof item.id === 'string' && typeof item.title === 'string' && Number.isFinite(item.dueAt) && !item.done));
    } catch {
      setTasks([]);
    } finally {
      setTasksReady(true);
    }
  }, []);

  useEffect(() => {
    if (!tasksReady) return;
    try { window.localStorage.setItem('qtx-jarvis-reminders', JSON.stringify(tasks)); } catch { /* Storage may be unavailable. */ }
  }, [tasks, tasksReady]);

  useEffect(() => {
    if (!tasksReady) return undefined;
    const timer = window.setInterval(() => {
      const due = getDueJarvisReminders(tasks, Date.now());
      if (!due.length) return;
      const dueIds = new Set(due.map(item => item.id));
      setTasks(current => current.filter(item => !dueIds.has(item.id)));
      setAlertText(due[0].title);
      if ('Notification' in window && Notification.permission === 'granted') {
        try { new Notification('QuickToolBox JARVIS', { body: due[0].title }); } catch { /* In-page alert remains available. */ }
      }
    }, 15000);
    return () => window.clearInterval(timer);
  }, [tasks, tasksReady]);

  function addReminder(event) {
    event.preventDefault();
    const reminder = createJarvisReminder(taskText, taskTime);
    if (!reminder) return;
    setTasks(current => [...current, reminder].sort((a,b) => a.dueAt - b.dueAt));
    setTaskText('');
    setTaskTime('');
  }

  function toggleMemory(enabled) {
    setMemoryEnabled(enabled);
  }

  function clearMemory() {
    try {
      window.localStorage.removeItem('qtx-jarvis-memory');
      window.localStorage.setItem('qtx-jarvis-memory-enabled', 'false');
      setMemoryEnabled(false);
      setMemorySaved(false);
      onRestoreMessages?.([]);
    } catch { setMemorySaved(false); }
  }

  return (
    <section className="jarvis2-control" aria-labelledby="jarvis2-title">
      <header className="jarvis2-heading">
        <div><span className="jarvis-eyebrow">{t.eyebrow}</span><h2 id="jarvis2-title">{t.title}</h2><p>{t.intro}</p></div>
        <a href="#jarvis-monitor-title">{t.openMonitor} ↗</a>
      </header>

      <div className="jarvis2-module-grid">
        {MODULES.map(module => (
          <button type="button" key={module.id} className={'jarvis2-module' + (selected === module.id ? ' is-selected' : '')} onClick={() => setSelected(module.id)} aria-pressed={selected === module.id}>
            <span className="jarvis2-module-icon">{module.icon}</span>
            <span className="jarvis2-module-title">{isBn ? module.bn : module.title}</span>
            <span className={'jarvis2-module-status status-' + module.status}>{module.status === 'foundation' ? t.foundation : module.status === 'local' ? t.local : t.planned}</span>
          </button>
        ))}
      </div>

      <div className="jarvis2-detail" aria-live="polite">
        <span className="jarvis-eyebrow">{t.selected}</span>
        <strong>{selectedModule.icon} {isBn ? selectedModule.bn : selectedModule.title}</strong>
        <p>{selectedModule.detail}</p>
      </div>

      <div className="jarvis2-tools-grid">
        <section className="jarvis2-card">
          <div className="jarvis2-card-heading"><span>🧠</span><div><h3>{t.memory}</h3><p>{t.memoryDesc}</p></div></div>
          <label className="jarvis2-toggle"><input type="checkbox" checked={memoryEnabled} disabled={!memoryReady} onChange={event => toggleMemory(event.target.checked)} /><span className="jarvis2-toggle-track" />{memoryEnabled ? t.disable : t.enable}</label>
          <div className="jarvis2-card-foot"><span>{memoryEnabled ? t.saved : t.off}</span><button type="button" onClick={clearMemory} disabled={!memorySaved}>{t.clear}</button></div>
        </section>

        <section className="jarvis2-card">
          <div className="jarvis2-card-heading"><span>⏰</span><div><h3>{t.reminder}</h3><p>{t.reminderDesc}</p></div></div>
          <form className="jarvis2-reminder-form" onSubmit={addReminder}>
            <input aria-label={t.reminder} value={taskText} onChange={event => setTaskText(event.target.value)} placeholder={t.taskPlaceholder} maxLength={120} required />
            <label>{t.due}<input aria-label={t.due} type="datetime-local" value={taskTime} onChange={event => setTaskTime(event.target.value)} required /></label>
            <button type="submit" disabled={!taskText.trim() || !taskTime}>{t.add}</button>
          </form>
          <div className="jarvis2-task-list">
            {tasks.length === 0 ? <span className="jarvis2-muted">{t.empty}</span> : tasks.map(task => <div className="jarvis2-task" key={task.id}><span><b>{task.title}</b><small>{new Date(task.dueAt).toLocaleString(isBn ? 'bn-BD' : 'en-US')}</small></span><button type="button" onClick={() => setTasks(current => current.filter(item => item.id !== task.id))}>{t.remove}</button></div>)}
          </div>
          {alertText && <div className="jarvis2-alert" role="status"><b>{t.dueNow}:</b> {alertText}<button type="button" onClick={() => setAlertText('')} aria-label="Dismiss reminder">×</button></div>}
        </section>
      </div>
      <p className="jarvis2-privacy">🔒 {t.privacy}</p>
    </section>
  );
}
