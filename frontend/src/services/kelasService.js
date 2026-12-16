import api from './api'

export async function getAllKelas({ page = 1, limit = 10, jenjang, sort = 'asc' } = {}) {
  const params = { page, limit, sort }
  if (jenjang) params.jenjang = jenjang

  const { data } = await api.get('/kelas', { params })
  return data.data // { data: kelas[], meta }
}

export async function getKelasOptions() {
  const kelasList = []
  let page = 1

  while (true) {
    const result = await getAllKelas({ page, limit: 100 })
    if (!Array.isArray(result?.data) || !result.meta) {
      throw new Error('Format data kelas dari server tidak valid.')
    }
    kelasList.push(...result.data)
    if (page >= result.meta.total_pages) break
    page += 1
  }

  return kelasList
}

export async function getMapelOptions() {
  const { data } = await api.get('/kelas-tentor/mapel-options')
  return data.data.data
}

export async function getKelasById(id) {
  const { data } = await api.get(`/kelas/${id}`)
  return data.data.data
}

export async function createKelas({ nama_kelas, jenjang, harga, periode_mulai, periode_selesai }) {
  const { data } = await api.post('/kelas', { nama_kelas, jenjang, harga, periode_mulai, periode_selesai })
  return data.data.data
}

export async function updateKelas(id, { nama_kelas, jenjang, harga, periode_mulai, periode_selesai }) {
  const { data } = await api.put(`/kelas/${id}`, { nama_kelas, jenjang, harga, periode_mulai, periode_selesai })
  return data.data.data
}

export async function deleteKelas(id) {
  const { data } = await api.delete(`/kelas/${id}`)
  return data.data
}
