// مولد أرقام شبه عشوائية مزروع (mulberry32) — نفس البذرة تعطي نفس العالم.

export function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function seedToCode(seed) {
  let n = seed >>> 0;
  let code = '';
  for (let i = 0; i < 6; i++) {
    code = CODE_ALPHABET[n % CODE_ALPHABET.length] + code;
    n = Math.floor(n / CODE_ALPHABET.length);
  }
  return code;
}

export function codeToSeed(code) {
  let n = 0;
  const clean = String(code).toUpperCase().trim();
  for (const ch of clean) {
    const idx = CODE_ALPHABET.indexOf(ch);
    if (idx === -1) return null;
    n = n * CODE_ALPHABET.length + idx;
  }
  return (n >>> 0) || null;
}

// كود العالم: ستة أحرف من الأبجدية أعلاه. ما ليس كذلك يُرفض بدل أن يُحوَّل
// إلى بذرة مخبوزة بالهاش فيظن اللاعب أن الكود الذي كتبه هو الذي حكم العالم.
export function normalizeSeedCode(code) {
  return String(code == null ? '' : code).toUpperCase().replace(/\s+/g, '');
}

export function isValidSeedCode(code) {
  const clean = normalizeSeedCode(code);
  if (clean.length !== 6) return false;
  for (const ch of clean) if (CODE_ALPHABET.indexOf(ch) === -1) return false;
  return true;
}

export function randomSeed() {
  return (Math.random() * 0xffffffff) >>> 0;
}

export function createRng(seedInt) {
  let s = seedInt >>> 0;
  const rng = {
    next() {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    int(min, max) { return min + Math.floor(rng.next() * (max - min + 1)); },
    pick(arr) { return arr[Math.floor(rng.next() * arr.length)]; },
    chance(p) { return rng.next() < p; },
    state() { return s; },
    restore(st) { s = st >>> 0; },
  };
  return rng;
}
