// Import client Supabase yang sudah dikonfigurasi oleh teman Anda
const supabase = require('../config/supabaseClient');

const checkSpp = async (req, res, next) => {
  try {
    const siswaId = req.user.siswa_id || req.user.id;
    const today = new Date();

    if (today.getDate() < 10) return next();
    const { data: tagihanNunggak, error } = await supabase
      .from('tagihan_spp')
      .select('id')
      .eq('siswa_id', siswaId)
      .eq('status', 'Belum Bayar')
      .eq('bulan', today.getMonth() + 1)
      .eq('tahun', today.getFullYear())
      .eq('is_blocked', true);

    if (error) throw error;

    if (tagihanNunggak && tagihanNunggak.length > 0) {
      return res.status(403).json({ 
        message: "Akses Terkunci, lunasi SPP" 
      });
    }

    next();
  } catch (error) {
    console.error("Error di checkSpp:", error.message);
    res.status(500).json({ message: "Terjadi kesalahan pada server" });
  }
};

module.exports = checkSpp;