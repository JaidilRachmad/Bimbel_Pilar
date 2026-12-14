import { FaWhatsapp } from 'react-icons/fa';

export default function WhatsAppButton({ periode, status }) {
  const whatsappNumber = import.meta.env.VITE_WHATSAPP_ADMIN;

  if (!whatsappNumber) return null;

  const message = `Halo Admin Bimbel Pilar, saya ingin bertanya mengenai tagihan SPP bulan ${periode}. Status tagihan: ${status}. Mohon informasinya. Terima kasih.`;
  const whatsappUrl = `https://api.whatsapp.com/send/?phone=${whatsappNumber}&text=${encodeURIComponent(message)}&type=phone_number&app_absent=0`;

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
