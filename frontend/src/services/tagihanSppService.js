import api from './api'

export async function getAllTagihanSpp({ page = 1, limit = 10 } = {}) {
  const { data } = await api.get('/tagihan-spp', { params: { page, limit } })
  return data.data
}

export async function getMyTagihanSpp() {
  const { data } = await api.get('/tagihan-spp/me')
  const bills = data.data?.data
  if (!Array.isArray(bills)) {
    throw new Error('Format data tagihan SPP dari server tidak valid.')
  }
  return bills
}

export async function markTagihanSppAsPaid(id, payload) {
  const { data } = await api.put(`/tagihan-spp/${id}/bayar`, payload)
  return data.data
}

export async function deleteTagihanSpp(id) {
  const { data } = await api.delete(`/tagihan-spp/${id}`)
  return data.data
}

export async function updateTagihanSppDetails(id, payload) {
  const { data } = await api.put(`/tagihan-spp/${id}/edit-tanggal`, payload)
  return data.data
}

export async function unblockTagihanSpp(id) {
  const { data } = await api.put(`/tagihan-spp/${id}/buka-blokir`)
  return data.data
}
