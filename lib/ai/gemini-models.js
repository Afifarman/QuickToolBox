const CURRENT_FLASH_DEFAULTS = ['gemini-3.5-flash-lite', 'gemini-3.8-flash'];

function normalizeModelName(value) {
  return String(value || '').replace(/^models\//, '').trim();
}

function isCurrentFlashModel(name) {
  // Gemini 2.x Flash IDs are retired or access-restricted. Do not retry them:
  // use the current Flash family instead.
  return /^gemini-(?:[3-9]|[1-9]\d)\.[\w.-]*flash[\w.-]*$/i.test(name) &&
    !/(audio|image|tts|embedding|robotics|computer-use|live)/i.test(name);
}

export function getGeminiFallbackModels(preferredModel, limit = 5) {
  const preferred = normalizeModelName(preferredModel);
  const candidates = [
    ...(isCurrentFlashModel(preferred) ? [preferred] : []),
    ...CURRENT_FLASH_DEFAULTS,
  ];
  return [...new Set(candidates)].slice(0, Math.max(1, Math.min(Number(limit) || 5, 5)));
}

export function selectGeminiModels(modelRecords, preferredModel, limit = 5) {
  if (!Array.isArray(modelRecords)) return [];

  const candidates = modelRecords
    .filter(item =>
      Array.isArray(item?.supportedGenerationMethods) &&
      item.supportedGenerationMethods.includes('generateContent')
    )
    .map(item => normalizeModelName(item.name))
    .filter(isCurrentFlashModel);

  const stable = candidates.filter(name => !/(preview|experimental|latest|exp)/i.test(name));
  const preferred = normalizeModelName(preferredModel);
  const ordered = [
    ...(preferred && stable.includes(preferred) ? [preferred] : []),
    ...CURRENT_FLASH_DEFAULTS.filter(name => stable.includes(name)),
    ...stable,
    ...candidates,
  ].filter((name, index, all) => name && all.indexOf(name) === index);

  return ordered.slice(0, Math.max(1, Math.min(Number(limit) || 5, 5)));
}
