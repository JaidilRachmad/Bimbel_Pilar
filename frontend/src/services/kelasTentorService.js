import api from './api'

export async function getKelasTentor({ page = 1, limit = 100, kelas_id, tentor_id, mapel_id } = {}) {
  const params = { page, limit }
  if (kelas_id) params.kelas_id = kelas_id
  if (tentor_id) params.tentor_id = tentor_id
  if (mapel_id) params.mapel_id = mapel_id

  const { data } = await api.get('/kelas-tentor', { params })
  return data.data // { data: assignment[], meta }
}

export async function getAllKelasTentor(filters = {}) {
  const rows = []
  let page = 1

  while (true) {
    const result = await getKelasTentor({ ...filters, page, limit: 100 })
    if (!Array.isArray(result?.data) || !result.meta) {
      throw new Error('Format data kelas tentor dari server tidak valid.')
    }
    rows.push(...result.data)
    if (page >= result.meta.total_pages) break
    page += 1
  }

  return rows
}

// Khusus tentor: kelas dan mata pelajaran yang diampu tentor yang sedang login
export async function getKelasMy() {
  const { data } = await api.get('/kelas-tentor/my')
  return data.data.data
}

export async function createKelasTentor({ kelas_id, tentor_id, mapel_id = null }) {
  const { data } = await api.post('/kelas-tentor', { kelas_id, tentor_id, mapel_id })
  return data.data.data
}

export async function updateKelasTentor(id, { kelas_id, tentor_id, mapel_id }) {
  const payload = { kelas_id, tentor_id }
  if (mapel_id !== undefined) payload.mapel_id = mapel_id
  const { data } = await api.put(`/kelas-tentor/${id}`, payload)
  return data.data.data
}

export async function deleteKelasTentor(id) {
  const { data } = await api.delete(`/kelas-tentor/${id}`)
  return data.data
}

export async function syncTentorKelas(tentorId, assignmentsToSync = []) {
  if (!Array.isArray(assignmentsToSync)) {
    throw new Error('Daftar penugasan tentor harus berupa array.')
  }

  const assignments = []
  const firstPage = await getKelasTentor({ page: 1, limit: 100, tentor_id: tentorId })

  if (!Array.isArray(firstPage?.data) || !firstPage.meta) {
    throw new Error('Format data penugasan tentor dari server tidak valid.')
  }

  assignments.push(...firstPage.data)
  for (let page = 2; page <= firstPage.meta.total_pages; page += 1) {
    const result = await getKelasTentor({ page, limit: 100, tentor_id: tentorId })
    if (!Array.isArray(result?.data) || !result.meta) {
      throw new Error('Format data penugasan tentor dari server tidak valid.')
    }
    assignments.push(...result.data)
  }

  const isClassIdList = assignmentsToSync.every((item) => typeof item === 'string')

  if (isClassIdList) {
    const selectedIds = [...new Set(assignmentsToSync)]
    const selectedSet = new Set(selectedIds)
    const currentByKelas = new Map(assignments.map((assignment) => [assignment.kelas_id, assignment]))

    await Promise.all(
      selectedIds
        .filter((kelasId) => !currentByKelas.has(kelasId))
        .map((kelasId) => createKelasTentor({ kelas_id: kelasId, tentor_id: tentorId })),
    )

    await Promise.all(
      assignments
        .filter((assignment) => !selectedSet.has(assignment.kelas_id))
        .map((assignment) => deleteKelasTentor(assignment.id)),
    )
    return
  }

  const selectedAssignments = [...new Map(assignmentsToSync.map((assignment) => {
    if (!assignment || typeof assignment !== 'object') {
      throw new Error('Format penugasan kelas dan mata pelajaran tidak valid.')
    }
    const kelas_id = assignment.kelas_id ?? assignment.kelasId
    if (!kelas_id) throw new Error('Setiap penugasan harus memiliki kelas_id.')
    const mapel_id = assignment.mapel_id ?? assignment.mapelId ?? null
    return [`${kelas_id}|${mapel_id || ''}`, { kelas_id, mapel_id }]
  })).values()]
  const assignmentKey = ({ kelas_id, mapel_id }) => `${kelas_id}|${mapel_id || ''}`
  const selectedKeys = new Set(selectedAssignments.map(assignmentKey))
  const currentByKey = new Map(assignments.map((assignment) => [
    assignmentKey(assignment),
    assignment,
  ]))

  await Promise.all(
    selectedAssignments
      .filter((assignment) => !currentByKey.has(assignmentKey(assignment)))
      .map((assignment) => createKelasTentor({ ...assignment, tentor_id: tentorId })),
  )

  await Promise.all(
    assignments
      .filter((assignment) => !selectedKeys.has(assignmentKey(assignment)))
      .map((assignment) => deleteKelasTentor(assignment.id)),
  )
}
