export function normalizeJarvisMemory(value) {
  if (!Array.isArray(value)) return [];
  return value
    .filter(item => item && (item.role === 'user' || item.role === 'assistant') && typeof item.content === 'string')
    .slice(-12)
    .map((item, index) => ({
      id: typeof item.id === 'string' ? item.id : 'memory-' + index,
      role: item.role,
      content: item.content.slice(0, 4000),
    }));
}

export function createJarvisReminder(title, localDateTime) {
  const cleanTitle = String(title || '').trim().slice(0, 120);
  const dueAt = new Date(localDateTime).getTime();
  if (!cleanTitle || !Number.isFinite(dueAt) || dueAt <= Date.now()) return null;
  return {
    id: 'reminder-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8),
    title: cleanTitle,
    dueAt,
    done: false,
  };
}

export function getDueJarvisReminders(reminders, now = Date.now()) {
  if (!Array.isArray(reminders)) return [];
  return reminders.filter(item => item && item.done !== true && Number.isFinite(item.dueAt) && item.dueAt <= now);
}
