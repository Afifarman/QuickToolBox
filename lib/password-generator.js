const CHARACTER_SETS = {
  lower: 'abcdefghijklmnopqrstuvwxyz',
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  numbers: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{};:,.<>?',
};

function secureIndex(max) {
  if (!Number.isInteger(max) || max < 1 || max > 0xffffffff) {
    throw new RangeError('Invalid random selection range.');
  }
  const range = 0x100000000;
  const limit = Math.floor(range / max) * max;
  const sample = new Uint32Array(1);
  let value;
  do {
    globalThis.crypto.getRandomValues(sample);
    value = sample[0];
  } while (value >= limit);
  return value % max;
}

export function generatePassword(length, options) {
  const requestedLength = Math.trunc(Number(length) || 16);
  const size = Math.min(64, Math.max(4, requestedLength));
  const selected = Object.keys(CHARACTER_SETS)
    .filter((key) => options?.[key])
    .map((key) => CHARACTER_SETS[key]);

  if (!selected.length) {
    throw new Error('Select at least one character type.');
  }
  if (requestedLength < selected.length) {
    throw new Error('Password length is too short for the selected character types.');
  }

  const pool = selected.join('');
  const chars = Array.from({ length: size }, () => pool[secureIndex(pool.length)]);
  // Guarantee at least one character from every selected set.
  selected.forEach((set, index) => {
    chars[index] = set[secureIndex(set.length)];
  });

  // Shuffle the guaranteed characters so their positions are not predictable.
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = secureIndex(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}
