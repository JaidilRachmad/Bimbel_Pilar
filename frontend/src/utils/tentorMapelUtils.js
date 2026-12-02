const MAPEL_ORDER = ['bahasa indonesia', 'matematika', 'ipa', 'bahasa inggris'];

function compareMapel(a, b) {
  const indexA = MAPEL_ORDER.indexOf(a.nama.trim().toLocaleLowerCase('id'));
  const indexB = MAPEL_ORDER.indexOf(b.nama.trim().toLocaleLowerCase('id'));
  const orderA = indexA < 0 ? MAPEL_ORDER.length : indexA;
  const orderB = indexB < 0 ? MAPEL_ORDER.length : indexB;
  return orderA - orderB || a.nama.localeCompare(b.nama, 'id');
}

export function getAssignedMapels(assignments = []) {
  const mapelById = new Map();
  assignments.forEach((assignment) => {
    const mapel = Array.isArray(assignment.mapel) ? assignment.mapel[0] : assignment.mapel;
    const id = mapel?.id ?? assignment.mapel_id;
    if (id && mapel?.nama) mapelById.set(id, { id, nama: mapel.nama });
  });
  return [...mapelById.values()].sort(compareMapel);
}

export function groupKelasTentorAssignments(assignments = []) {
  const groups = new Map();

  assignments.filter((assignment) => assignment.kelas).forEach((assignment) => {
    let group = groups.get(assignment.kelas_id);
    if (!group) {
      group = { ...assignment, id: assignment.kelas_id, assignmentRows: [] };
      groups.set(assignment.kelas_id, group);
    }
    group.assignmentRows.push(assignment);
  });

  return [...groups.values()].map(({ assignmentRows, ...group }) => ({
    ...group,
    mapelTabs: getAssignedMapels(assignmentRows),
  }));
}
