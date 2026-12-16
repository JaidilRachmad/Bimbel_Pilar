export const MONTHS = Object.freeze([
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]);

export function getMonthName(month) {
  return MONTHS[Number(month) - 1] || '-';
}

export function getMonthNumber(monthName) {
  const normalizedMonthName = String(monthName ?? '').trim().toLocaleLowerCase('id-ID');
  const monthIndex = MONTHS.findIndex(
    (month) => month.toLocaleLowerCase('id-ID') === normalizedMonthName,
  );
  return monthIndex >= 0 ? monthIndex + 1 : null;
}

const WHATSAPP_ADMIN_NUMBER = import.meta.env.VITE_WHATSAPP_ADMIN;

export function getWhatsAppUrl(message) {
  if (!WHATSAPP_ADMIN_NUMBER) return null;

  return `https://api.whatsapp.com/send/?phone=${WHATSAPP_ADMIN_NUMBER}&text=${encodeURIComponent(message)}&type=phone_number&app_absent=0`;
}
