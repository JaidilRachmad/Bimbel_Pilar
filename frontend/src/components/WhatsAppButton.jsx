import { FaWhatsapp } from 'react-icons/fa';
import { getWhatsAppUrl } from '../utils/helper';

export default function WhatsAppButton({ periode, status }) {
  const message = `Halo Admin Bimbel Pilar, saya ingin bertanya mengenai tagihan SPP bulan ${periode}. Status tagihan: ${status}. Mohon informasinya. Terima kasih.`;
  const whatsappUrl = getWhatsAppUrl(message);

  if (!whatsappUrl) return null;

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Tanya tagihan SPP ${periode} melalui WhatsApp`}
      className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#25D366] px-3 py-2 text-sm font-semibold text-white transition hover:bg-[#1fb95a]"
    >
      <FaWhatsapp className="h-4 w-4" />
      Tanya SPP
    </a>
  );
}
