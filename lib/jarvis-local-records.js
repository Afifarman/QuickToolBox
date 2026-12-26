const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const JARVIS_LOCAL_STORAGE_KEYS = Object.freeze({
  favorite: 'qtb_favorites',
  saved_item: 'qtb_saved',
  history: 'qtb_history',
});

function assignUniqueIds(rows, createId) {
  const used = new Set();
  return rows.map((value) => {
    let id = UUID.test(value.id) && !used.has(value.id) ? value.id : null;
    for (let attempt = 0; !id && attempt < 20; attempt += 1) {
      const candidate = createId();
      if (UUID.test(candidate) && !used.has(candidate)) id = candidate;
    }
    if (!id) throw new Error('Could not create a unique JARVIS record ID.');
    used.add(id);
    return { ...value, id };
  });
}

export function ensureJarvisLocalRecordIds(resource, rows, createId = () => globalThis.crypto.randomUUID()) {
  if (!Array.isArray(rows)) return [];
  if (resource === 'favorite') return [...new Set(rows.filter(value => typeof value === 'string'))];
  if (resource === 'saved_item') {
    return assignUniqueIds(rows.filter(value => value && typeof value === 'object' && !Array.isArray(value)), createId);
  }
  if (resource === 'history') {
    return assignUniqueIds(rows.filter(value => value && typeof value === 'object' && !Array.isArray(value) && typeof value.slug === 'string' && value.slug), createId);
  }
  return [];
}

export function removeJarvisLocalRecord(resource, rows, recordId) {
  if (!Array.isArray(rows) || typeof recordId !== 'string' || !recordId) {
    return { removed: false, records: Array.isArray(rows) ? rows : [] };
  }
  if (!Object.hasOwn(JARVIS_LOCAL_STORAGE_KEYS, resource)) {
    return { removed: false, records: rows };
  }
  const matches = [];
  rows.forEach((value, index) => {
    if (resource === 'favorite' ? value === recordId : value?.id === recordId) matches.push(index);
  });
  // Fail closed if corrupt/legacy storage makes the target ambiguous.
  if (matches.length !== 1) return { removed: false, records: rows };
  const target = matches[0];
  return { removed: true, records: rows.filter((_, itemIndex) => itemIndex !== target) };
}
