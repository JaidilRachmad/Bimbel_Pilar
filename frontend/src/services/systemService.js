import api from './api'

export async function getServerTime() {
  const { data } = await api.get('/time')
  const serverTime = data?.data
  if (
    typeof serverTime?.timestamp !== 'string'
    || Number.isNaN(Date.parse(serverTime.timestamp))
    || !/^\d{4}-\d{2}-\d{2}$/.test(serverTime.date)
    || serverTime.timeZone !== 'Asia/Jakarta'
    || !Number.isInteger(serverTime.year)
    || !Number.isInteger(serverTime.month)
    || !Number.isInteger(serverTime.day)
  ) {
    throw new Error('Format waktu server tidak valid.')
  }
  return serverTime
}
