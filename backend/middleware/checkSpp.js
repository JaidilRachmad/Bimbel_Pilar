const supabase = require('../config/supabaseClient');
const ROLES = require('../utils/roles');
const { getIndonesiaTime } = require('../utils/time');

const checkSpp = async (req, res, next) => {
  try {
    if (req.user.role !== ROLES.SISWA) return next();

    const siswaId = req.user.siswa_id || req.user.id;
    const { day, month, year } = getIndonesiaTime();

    if (day < 10) return next();
    const { data: tagihanNunggak, error } = await supabase
      .from('tagihan_spp')
      .select('id')
      .eq('siswa_id', siswaId)
      .eq('bulan', month)
      .eq('tahun', year)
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