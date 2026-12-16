const SKY_CLASS_STYLE = {
  card: 'border-t-sky-600 bg-gradient-to-br from-sky-50 to-white',
  icon: 'bg-sky-50 text-sky-600',
};
const INDIGO_CLASS_STYLE = {
  card: 'border-t-indigo-600 bg-gradient-to-br from-indigo-50 to-white',
  icon: 'bg-indigo-50 text-indigo-600',
};
const VIOLET_CLASS_STYLE = {
  card: 'border-t-violet-600 bg-gradient-to-br from-violet-50 to-white',
  icon: 'bg-violet-50 text-violet-600',
};
const CLASS_LEVEL_STYLES = {
  4: SKY_CLASS_STYLE,
  5: INDIGO_CLASS_STYLE,
  6: VIOLET_CLASS_STYLE,
  7: SKY_CLASS_STYLE,
  8: INDIGO_CLASS_STYLE,
  9: VIOLET_CLASS_STYLE,
};
const DEFAULT_CLASS_LEVEL_STYLE = {
  card: 'border-t-gray-300 bg-gradient-to-br from-gray-50 to-white',
  icon: 'bg-gray-100 text-gray-600',
};

export function getClassLevel(kelas) {
  const match = /\b(?:kelas\s*)?(1|2|3|4|5|6|7|8|9|ix|viii|vii|vi|iv|v|iii|ii|i)(?:\s*[a-z])?\b/i.exec(kelas.nama_kelas || '');
  if (!match) return null;

  const level = /^\d$/.test(match[1])
    ? Number(match[1])
    : { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9 }[match[1].toUpperCase()];

  return kelas.jenjang === 'SMP' && level <= 3 ? level + 6 : level;
}

export function getClassCardStyle(kelas) {
  return CLASS_LEVEL_STYLES[getClassLevel(kelas)] || DEFAULT_CLASS_LEVEL_STYLE;
}
