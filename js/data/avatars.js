// شخصيات المؤسس: SVG مرسومة داخل الصفحة، بلا صور مدفوعة ولا موارد خارجية.
// كل شخصية معرّف ثابت يُحفظ مع الحفظ، ولا يغيّر أي رقم في المحرك.

const HEAD = 'M12 5.6a4 4 0 1 0 0 8 4 4 0 0 0 0-8z';
const SHOULDERS = 'M4.6 21c0-3.4 3.3-5.6 7.4-5.6s7.4 2.2 7.4 5.6';

function bust(color, extra, hair) {
  return '<svg viewBox="0 0 24 24" role="img" aria-label="شخصية المؤسس" focusable="false">' +
    '<circle cx="12" cy="12" r="11.2" fill="' + color + '" fill-opacity="0.12"/>' +
    '<path d="' + SHOULDERS + '" fill="' + color + '" fill-opacity="0.28" stroke="' + color + '" stroke-width="1.2" stroke-linecap="round"/>' +
    '<path d="' + HEAD + '" fill="' + color + '" fill-opacity="0.22" stroke="' + color + '" stroke-width="1.2"/>' +
    (hair || '') + (extra || '') +
    '</svg>';
}

export const FOUNDER_AVATARS = [
  { id: 'a1', name: 'شعر قصير', color: '#3dffa0', svg: () => bust('#3dffa0', '', '<path d="M8 8.2c0-2.6 1.8-4 4-4s4 1.4 4 4c-1.2-1.1-2.5-1.6-4-1.6s-2.8.5-4 1.6z" fill="#3dffa0" fill-opacity="0.55"/>') },
  { id: 'a2', name: 'شعر طويل', color: '#4da3ff', svg: () => bust('#4da3ff', '', '<path d="M7.8 8.4c0-2.8 1.9-4.4 4.2-4.4s4.2 1.6 4.2 4.4c0 2.6-.5 4-1.1 5.2-.4-.9-.5-2.2-.5-3.4-1.2.8-3.6.9-5.3.2 0 1.2-.1 2.4-.5 3.2-.6-1.2-1-2.6-1-5.2z" fill="#4da3ff" fill-opacity="0.5"/>') },
  { id: 'a3', name: 'حجاب', color: '#b48bff', svg: () => bust('#b48bff', '', '<path d="M6.6 12.4c0-4 2.4-6.4 5.4-6.4s5.4 2.4 5.4 6.4c0 3-1.2 5.4-2.6 6.6-.6-1.4-.7-3.4-.7-5-1.4.9-4.8.9-6.2 0 0 1.6-.1 3.6-.7 5-1.4-1.2-2.6-3.6-2.6-6.6z" fill="#b48bff" fill-opacity="0.5"/>') },
  { id: 'a4', name: 'لحية', color: '#ffb03d', svg: () => bust('#ffb03d', '<path d="M8.6 12.2c0 2.6 1.4 4.4 3.4 4.4s3.4-1.8 3.4-4.4" fill="#ffb03d" fill-opacity="0.45" stroke="#ffb03d" stroke-width="1.1"/>', '<path d="M8 8.4c0-2.6 1.8-4 4-4s4 1.4 4 4c-1.2-1.2-2.5-1.8-4-1.8s-2.8.6-4 1.8z" fill="#ffb03d" fill-opacity="0.5"/>') },
  { id: 'a5', name: 'نظارة', color: '#e8f0ee', svg: () => bust('#e8f0ee', '<g stroke="#e8f0ee" stroke-width="1.1" fill="none"><circle cx="10" cy="9.6" r="1.7"/><circle cx="14" cy="9.6" r="1.7"/><path d="M11.7 9.6h.6"/></g>', '') },
  { id: 'a6', name: 'قبعة', color: '#ff5a5a', svg: () => bust('#ff5a5a', '', '<path d="M7.4 7.6c0-2.4 2-3.8 4.6-3.8s4.6 1.4 4.6 3.8v.9H7.4z" fill="#ff5a5a" fill-opacity="0.55"/><path d="M6.4 8.5h11.2" stroke="#ff5a5a" stroke-width="1.4" stroke-linecap="round"/>') },
  { id: 'a7', name: 'شعر مجعّد', color: '#7fd6ff', svg: () => bust('#7fd6ff', '', '<g fill="#7fd6ff" fill-opacity="0.5"><circle cx="8.4" cy="6.9" r="1.5"/><circle cx="10.6" cy="5.7" r="1.6"/><circle cx="13.4" cy="5.7" r="1.6"/><circle cx="15.6" cy="6.9" r="1.5"/></g>') },
  { id: 'a8', name: 'أصلع', color: '#c8d6d2', svg: () => bust('#c8d6d2', '<path d="M9.6 12.4c.6.6 1.4 1 2.4 1s1.8-.4 2.4-1" stroke="#c8d6d2" stroke-width="1.1" fill="none" stroke-linecap="round"/>', '') },
];

export const DEFAULT_AVATAR = 'a1';

export function normalizeAvatar(id) {
  for (let i = 0; i < FOUNDER_AVATARS.length; i++) if (FOUNDER_AVATARS[i].id === id) return id;
  return DEFAULT_AVATAR;
}

export function avatarSvg(id, size) {
  const a = FOUNDER_AVATARS.find((x) => x.id === normalizeAvatar(id)) || FOUNDER_AVATARS[0];
  const px = size || 40;
  return a.svg().replace('<svg ', '<svg width="' + px + '" height="' + px + '" ');
}
