export const MAPEL_ORDER = ['bahasa indonesia', 'matematika', 'ipa', 'bahasa inggris'];

const MAPEL_COLORS = [
  'bg-blue-100 text-blue-800 ring-blue-200',
  'bg-emerald-100 text-emerald-800 ring-emerald-200',
  'bg-amber-100 text-amber-800 ring-amber-200',
  'bg-violet-100 text-violet-800 ring-violet-200',
  'bg-rose-100 text-rose-800 ring-rose-200',
  'bg-cyan-100 text-cyan-800 ring-cyan-200',
  'bg-orange-100 text-orange-800 ring-orange-200',
  'bg-indigo-100 text-indigo-800 ring-indigo-200',
];

export function getMapelColorClass(name) {
  const normalizedName = String(name ?? '').trim().toLocaleLowerCase('id-ID');
  const knownIndex = MAPEL_ORDER.indexOf(normalizedName);
  if (knownIndex >= 0) return MAPEL_COLORS[knownIndex];

  const additionalColorCount = MAPEL_COLORS.length - MAPEL_ORDER.length;
  const hash = [...normalizedName].reduce((value, character) => (
    (value * 31 + character.charCodeAt(0)) >>> 0
  ), 0);
  return MAPEL_COLORS[MAPEL_ORDER.length + (hash % additionalColorCount)];
}
