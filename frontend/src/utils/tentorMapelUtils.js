const MAPEL_ORDER = ['bahasa indonesia', 'matematika', 'ipa', 'bahasa inggris'];

function getRelation(value) {
  return Array.isArray(value) ? value[0] : value;
}

function compareMapel(a, b) {
  const indexA = MAPEL_ORDER.indexOf(a.nama.trim().toLocaleLowerCase('id'));
  const indexB = MAPEL_ORDER.indexOf(b.nama.trim().toLocaleLowerCase('id'));
  const orderA = indexA < 0 ? MAPEL_ORDER.length : indexA;
  const orderB = indexB < 0 ? MAPEL_ORDER.length : indexB;
  return orderA - orderB || a.nama.localeCompare(b.nama, 'id');
}

export function getAssignmentMapel(assignment = {}) {
  const mapel = getRelation(assignment.mapel);
  const id = mapel?.id ?? assignment.mapel_id ?? assignment.mapelId;
  const nama = mapel?.nama ?? assignment.mapel_nama ?? assignment.mapelNama;
  return id && typeof nama === 'string' && nama.trim()
    ? { id, nama: nama.trim() }
    : null;
}

export function getAssignmentKelas(assignment = {}) {
  const kelas = getRelation(assignment.kelas);
  const id = assignment.kelas_id ?? assignment.kelasId ?? kelas?.id;
  return kelas && id ? { ...kelas, id } : null;
}

export function sameMapelName(left, right) {
  const normalize = (value) => String(value ?? '').trim().toLocaleLowerCase('id');
  return Boolean(normalize(left)) && normalize(left) === normalize(right);
}

export function getAssignedMapelCounts(assignments = []) {
  const mapelById = new Map();
  assignments.forEach((assignment) => {
    const mapel = getAssignmentMapel(assignment);
    if (!mapel) return;
    let item = mapelById.get(mapel.id);
    if (!item) {
      item = { ...mapel, kelasIds: new Set() };
      mapelById.set(mapel.id, item);
    }
    const kelasId = assignment.kelas_id
      ?? assignment.kelasId
      ?? getAssignmentKelas(assignment)?.id;
    if (kelasId) item.kelasIds.add(kelasId);
  });

  return [...mapelById.values()]
    .map(({ kelasIds, ...mapel }) => ({ ...mapel, jumlah: kelasIds.size }))
    .sort(compareMapel);
}

export function getAssignedMapels(assignments = []) {
  return getAssignedMapelCounts(assignments)
    .map(({ id, nama }) => ({ id, nama }));
}

export function groupKelasTentorAssignments(assignments = []) {
  const groups = new Map();

  assignments.forEach((assignment) => {
    const kelas = getAssignmentKelas(assignment);
    const kelasId = assignment.kelas_id ?? assignment.kelasId ?? kelas?.id;
    if (!kelas || !kelasId) return;

    let group = groups.get(kelasId);
    if (!group) {
      group = { ...assignment, kelas, kelas_id: kelasId, id: kelasId, assignmentRows: [] };
      groups.set(kelasId, group);
    }
    group.assignmentRows.push(assignment);
  });

  return [...groups.values()].map(({ assignmentRows, ...group }) => ({
    ...group,
    mapelTabs: getAssignedMapels(assignmentRows),
  }));
}
