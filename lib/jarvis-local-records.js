const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const JARVIS_LOCAL_STORAGE_KEYS = Object.freeze({
  favorite: 'qtb_favorites',
  saved_item: 'qtb_saved',
  history: 'qtb_history',
});

export function ensureJarvisLocalRecordIds(resource, rows, createId = () => globalThis.crypto.randomUUID()) {
  if (!Array.isArray(rows)) return [];
  if (resource === 'favorite') return rows.filter(value => typeof value === 'string');
  if (resource === 'saved_item') {
    return rows.filter(value => value && typeof value === 'object' && !Array.isArray(value))
      .map(value => ({ ...value, id: UUID.test(value.id) ? value.id : createId() }));
  }
  if (resource === 'history') {
    return rows.filter(value => value && typeof value === 'object' && !Array.isArray(value) && typeof value.slug === 'string' && value.slug)
      .map(value => ({ ...value, id: UUID.test(value.id) ? value.id : createId() }));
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
  const index = rows.findIndex(value => resource === 'favorite' ? value === recordId : value?.id === recordId);
  if (index < 0) return { removed: false, records: rows };
  return { removed: true, records: rows.filter((_, itemIndex) => itemIndex !== index) };
}
