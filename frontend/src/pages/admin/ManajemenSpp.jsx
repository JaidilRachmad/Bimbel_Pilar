import React, { useState, useEffect } from 'react';
import DashboardLayout from '../../layouts/DashboardLayout';
import {
  deleteTagihanSpp,
  getAllTagihanSpp,
  markTagihanSppAsPaid,
  unblockTagihanSpp,
  updateTagihanSppDetails,
} from '../../services/tagihanSppService';
import { getServerTime } from '../../services/systemService';
import { getMonthName } from '../../utils/helper';
import { 
  CheckCircle2, XCircle, Loader2, 
  Trash2, Edit, Search, Filter, ChevronDown, ChevronRight, User, X, Unlock
} from 'lucide-react';

const PAGE_SIZE = 10;

const getCurrentMonthBill = (tagihan, serverTime) => {
  if (!serverTime) return undefined;
  return tagihan.find((item) =>
    Number(item.bulan) === serverTime.month &&
    Number(item.tahun) === serverTime.year
  );
};

export default function ManajemenSpp() {
  const [dataSpp, setDataSpp] = useState([]);
  const [serverTime, setServerTime] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // State Pencarian & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [filterKelas, setFilterKelas] = useState('Semua Kelas');
  const [filterStatus, setFilterStatus] = useState('Semua Status');
  const [page, setPage] = useState(1);
  const [expandedStudents, setExpandedStudents] = useState({});

  // State untuk Edit Modal
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingSppData, setEditingSppData] = useState(null);
  const [editDate, setEditDate] = useState('');
  const [editNominal, setEditNominal] = useState(''); 
  const [isSaving, setIsSaving] = useState(false);

  const fetchTagihan = async () => {
    setIsLoading(true);
    try {
      const currentServerTime = await getServerTime();
      const fetchedItems = [];
      let currentPage = 1;
      let totalPages = 1;
      do {
        const result = await getAllTagihanSpp({ page: currentPage, limit: 100 });
        if (!Array.isArray(result?.data) || !Number.isInteger(result.meta?.total_pages)) {
          throw new Error('Format data tagihan SPP dari server tidak valid.');
        }
        fetchedItems.push(...result.data);
        totalPages = result.meta.total_pages;
        currentPage += 1;
      } while (currentPage <= totalPages);

      const mappedData = fetchedItems.map((item, index) => {
        let metodeTersimpan = 'Transfer';
        let tanggalTersimpan = '-';

        if (item.invoice_pembayaran) {
          const invoice = Array.isArray(item.invoice_pembayaran) 
            ? item.invoice_pembayaran[0] 
            : item.invoice_pembayaran;

          if (invoice) {
            metodeTersimpan = invoice.metode_pembayaran || 'Transfer';
            tanggalTersimpan = invoice.tanggal_pembayaran || '-';
          }
        }

        return {
          ...item,
          metode_pembayaran: metodeTersimpan,
          tanggal_pembayaran: tanggalTersimpan,
          kelas_name: item.siswa_profile?.kelas_siswa?.[0]?.kelas?.nama_kelas || '-'
        };
      });

      setDataSpp(Array.isArray(mappedData) ? mappedData : []);
      setServerTime(currentServerTime);
    } catch (error) {
      console.error("Gagal mengambil data SPP:", error);
      alert("Gagal memuat data SPP");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTagihan();
  }, []);

  const toggleStudent = (siswaId) => {
    setExpandedStudents(prev => ({
      ...prev,
      [siswaId]: !prev[siswaId]
    }));
  };

  const handleMetodeChange = (id, metode) => {
    setDataSpp(dataSpp.map(spp => 
      spp.id === id ? { ...spp, metode_pembayaran: metode } : spp
    ));
  };

  const handleTandaiLunas = async (spp) => {
    if(!window.confirm(`Yakin ingin melunasi SPP ${spp.siswa_profile?.nama}?`)) return;

    try {
      await markTagihanSppAsPaid(spp.id, {
        metode_pembayaran: spp.metode_pembayaran
      });
      alert(`Berhasil melunasi SPP ${spp.siswa_profile?.nama}`);
      fetchTagihan();
    } catch (error) {
      alert(error.response?.data?.message || "Gagal melunasi tagihan");
    }
  };

  const handleHapus = async (id) => {
    if (!window.confirm("Yakin ingin menghapus tagihan ini?")) return;
    try {
      await deleteTagihanSpp(id);
      fetchTagihan();
    } catch (error) {
      alert(error.response?.data?.message || "Gagal menghapus tagihan");
    }
  };

  // --- LOGIKA POIN 2: EDIT NOMINAL & TANGGAL ---
  const handleOpenEdit = (spp) => {
    setEditingSppData(spp);
    
    setEditDate(spp.tanggal_pembayaran !== '-' ? spp.tanggal_pembayaran : serverTime.date);
    
    let nominalAwal = spp.nominal || 0;
    if (spp.bulan === 6) { 
      nominalAwal = nominalAwal / 2; 
    }
    
    setEditNominal(nominalAwal);
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!editDate) return alert("Pilih tanggal terlebih dahulu");
    if (!editNominal || editNominal < 0) return alert("Nominal tidak valid");
    
    setIsSaving(true);
    try {
      await updateTagihanSppDetails(editingSppData.id, {
        tanggal_pembayaran: editDate,
        nominal: parseInt(editNominal) 
      });
      alert("Data tagihan berhasil diperbarui!");
      setIsEditModalOpen(false);
      fetchTagihan(); 
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || "Gagal menyimpan data.");
    } finally {
      setIsSaving(false);
    }
  };

  // Tombol tetap per siswa, tetapi hanya membuka tagihan bulan berjalan.
  const handleBukaBlokir = async (siswa) => {
    const tagihanBulanIni = getCurrentMonthBill(siswa.tagihan, serverTime);
    if (!tagihanBulanIni || !tagihanBulanIni.is_blocked) return;

    const konfirmasi = window.confirm(
      `Buka blokir SPP bulan ini untuk ${siswa.nama}?\n\nPastikan pembayaran sudah diverifikasi.`
    );
    if (!konfirmasi) return;

    try {
      await unblockTagihanSpp(tagihanBulanIni.id);
      
      alert(`Blokir akses untuk ${siswa.nama} berhasil dibuka!`);
      fetchTagihan(); 
    } catch (error) {
      alert(error.response?.data?.message || "Gagal membuka blokir.");
    }
  };

  const filteredData = dataSpp.filter((spp) => {
    const matchSearch = spp.siswa_profile?.nama?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchKelas = filterKelas === 'Semua Kelas' || spp.kelas_name === filterKelas;
    const matchStatus = filterStatus === 'Semua Status' || spp.status === filterStatus;
    return matchSearch && matchKelas && matchStatus;
  });

  const groupedByStudent = filteredData.reduce((acc, current) => {
    const id = current.siswa_id;
    if (!acc[id]) {
      acc[id] = {
        siswa_id: id,
        nama: current.siswa_profile?.nama || "Nama Tidak Ditemukan",
        kelas: current.kelas_name,
        tagihan: []
      };
    }
    acc[id].tagihan.push(current);
    return acc;
  }, {});

  const studentsList = Object.values(groupedByStudent).sort((first, second) => (
    first.nama.localeCompare(second.nama, 'id', { sensitivity: 'base' })
  ));
  const totalPages = Math.ceil(studentsList.length / PAGE_SIZE);
  const currentPage = Math.min(page, Math.max(totalPages, 1));
  const visibleStudents = studentsList.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );
  const uniqueKelas = ['Semua Kelas', ...new Set(dataSpp.map(item => item.kelas_name))];

  return (
    <DashboardLayout>
      <div className="mb-5 sm:mb-6">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Manajemen SPP</h1>
        <p className="text-gray-500 mt-1">Kelola tagihan bulanan. Klik pada nama siswa untuk melihat rincian.</p>
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
        
        {/* TOOLBAR SEARCH & FILTER */}
        <div className="p-4 border-b border-gray-100 flex flex-col md:flex-row justify-between items-center gap-4 bg-gray-50">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input 
              type="text" 
              placeholder="Cari nama siswa..." 
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div className="flex gap-3 w-full md:w-auto">
            <div className="relative w-1/2 md:w-auto">
              <select 
                value={filterKelas}
                onChange={(e) => {
                  setFilterKelas(e.target.value);
                  setPage(1);
                }}
                className="w-full appearance-none pl-4 pr-10 py-2.5 bg-white border border-gray-300 rounded-xl text-sm font-medium text-gray-700 focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer"
              >
                {uniqueKelas.map((kelas, idx) => (
                  <option key={idx} value={kelas}>{kelas}</option>
                ))}
              </select>
              <Filter className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            </div>

            <div className="relative w-1/2 md:w-auto">
              <select 
                value={filterStatus}
                onChange={(e) => {
                  setFilterStatus(e.target.value);
                  setPage(1);
                }}
                className="w-full appearance-none pl-4 pr-10 py-2.5 bg-white border border-gray-300 rounded-xl text-sm font-medium text-gray-700 focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer"
              >
                <option value="Semua Status">Semua Status</option>
                <option value="Lunas">Lunas</option>
                <option value="Belum Bayar">Belum Bayar</option>
              </select>
              <Filter className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* TAMPILAN KARTU MOBILE */}
        <div className="space-y-3 p-3 md:hidden">
          {isLoading ? (
            <div className="flex h-40 items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            </div>
          ) : studentsList.length > 0 ? studentsList.map((siswa) => {
            const isAllLunas = siswa.tagihan.every((tagihan) => tagihan.status === 'Lunas');
            const tagihanBulanIni = getCurrentMonthBill(siswa.tagihan, serverTime);
            const hasBlockedBill = tagihanBulanIni?.is_blocked === true;
            const isExpanded = expandedStudents[siswa.siswa_id];
            return (
              <article key={siswa.siswa_id} className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                <button
                  type="button"
                  onClick={() => toggleStudent(siswa.siswa_id)}
                  className="flex w-full items-center gap-3 p-4 text-left"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-600">
                    <User className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-gray-900">{siswa.nama}</p>
                    <p className="mt-0.5 text-xs text-gray-500">{siswa.kelas} · {siswa.tagihan.length} bulan</p>
                  </div>
                  {isExpanded ? <ChevronDown className="h-5 w-5 text-gray-400" /> : <ChevronRight className="h-5 w-5 text-gray-400" />}
                </button>
                <div className="flex items-center justify-between border-t border-gray-100 px-4 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${isAllLunas ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {isAllLunas ? 'Semua Lunas' : 'Ada Tunggakan'}
                  </span>
                  {hasBlockedBill && (
                    <button type="button" onClick={() => handleBukaBlokir(siswa)} className="flex items-center gap-1 rounded-lg bg-orange-100 px-2.5 py-1.5 text-xs font-bold text-orange-700">
                      <Unlock className="h-3.5 w-3.5" /> Buka Blokir
                    </button>
                  )}
                </div>
                {isExpanded && (
                  <div className="space-y-2 border-t border-gray-100 bg-gray-50 p-3">
                    {siswa.tagihan.map((tagihan) => (
                      <div key={tagihan.id} className="rounded-lg border border-gray-200 bg-white p-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-sm font-bold text-gray-900">{getMonthName(tagihan.bulan)} {tagihan.tahun}</p>
                            <p className="mt-1 text-sm font-semibold text-gray-700">Rp {(tagihan.nominal || 0).toLocaleString('id-ID')}</p>
                          </div>
                          <span className={`rounded-full px-2 py-1 text-[10px] font-bold ${tagihan.status === 'Lunas' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                            {tagihan.status}
                          </span>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {tagihan.status !== 'Lunas' && (
                            <>
                              <select value={tagihan.metode_pembayaran} onChange={(event) => handleMetodeChange(tagihan.id, event.target.value)} className="flex-1 rounded-lg border border-gray-200 px-2 py-2 text-xs">
                                <option value="Transfer">Transfer</option>
                                <option value="Tunai">Tunai</option>
                                <option value="QRIS">QRIS</option>
                              </select>
                              <button type="button" onClick={() => handleTandaiLunas(tagihan)} className="rounded-lg bg-green-600 px-3 py-2 text-xs font-bold text-white">Lunas</button>
                            </>
                          )}
                          <button type="button" onClick={() => handleOpenEdit(tagihan)} className="rounded-lg border border-gray-200 p-2 text-blue-600" aria-label="Edit tagihan"><Edit className="h-4 w-4" /></button>
                          <button type="button" onClick={() => handleHapus(tagihan.id)} className="rounded-lg border border-gray-200 p-2 text-red-600" aria-label="Hapus tagihan"><Trash2 className="h-4 w-4" /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            );
          }) : (
            <p className="p-8 text-center text-sm text-gray-500">Tidak ada data SPP ditemukan.</p>
          )}
        </div>

        {/* TABEL UTAMA DESKTOP */}
        <div className="hidden overflow-x-auto md:block">
          {isLoading ? (
            <div className="flex justify-center items-center h-40">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-white text-gray-500 text-xs uppercase tracking-wider border-b border-gray-200">
                  <th className="p-4 font-semibold">Nama Siswa</th>
                  <th className="p-4 font-semibold">Kelas</th>
                  <th className="p-4 font-semibold">Status Keseluruhan</th>
                  <th className="p-4 font-semibold text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {studentsList.length > 0 ? (
                  visibleStudents.map((siswa) => {
                    const isExpanded = expandedStudents[siswa.siswa_id];
                    const isAllLunas = siswa.tagihan.every(t => t.status === 'Lunas');
                    const tagihanBulanIni = getCurrentMonthBill(siswa.tagihan, serverTime);
                    const hasBlockedBill = tagihanBulanIni?.is_blocked === true;

                    return (
                      <React.Fragment key={siswa.siswa_id}>
                        {/* BARIS UTAMA */}
                        <tr 
                          className="hover:bg-blue-50/50 cursor-pointer transition-colors"
                          onClick={() => toggleStudent(siswa.siswa_id)}
                        >
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <div className="text-gray-400">
                                {isExpanded ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                              </div>
                              <div className="w-10 h-10 bg-gray-100 text-gray-600 rounded-full flex items-center justify-center">
                                <User className="w-5 h-5" />
                              </div>
                              <div>
                                <p className="text-sm font-bold text-gray-800">{siswa.nama}</p>
                                <p className="text-xs text-gray-500">{siswa.tagihan.length} Bulan Tagihan</p>
                              </div>
                            </div>
                          </td>
                          <td className="p-4 text-sm font-medium text-gray-600">{siswa.kelas}</td>
                          <td className="p-4">
                            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                              isAllLunas ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                            }`}>
                              {isAllLunas ? 'Semua Lunas' : 'Ada Tunggakan'}
                            </span>
                          </td>
                          
                          {/* KOLOM AKSI UTAMA (SISWA) */}
                          <td className="p-4 text-center">
                            <div className="flex items-center justify-center gap-3">
                              {/* Tombol Buka Blokir (Poin 8) di card siswa */}
                              {hasBlockedBill && (
                                <button 
                                  onClick={(e) => { 
                                    e.stopPropagation(); // Mencegah accordion buka/tutup
                                    handleBukaBlokir(siswa); 
                                  }}
                                  className="px-3 py-1.5 bg-orange-100 text-orange-700 hover:bg-orange-200 rounded-lg text-xs font-bold flex items-center gap-1 transition"
                                  title="Buka blokir tagihan bulan ini"
                                >
                                  <Unlock className="w-3.5 h-3.5" />
                                  Buka Blokir
                                </button>
                              )}
                              
                              <span className="text-sm text-blue-600 font-semibold hover:underline">
                                {isExpanded ? 'Tutup Detail' : 'Lihat Detail'}
                              </span>
                            </div>
                          </td>
                        </tr>

                        {/* BARIS DETAIL (EXPANDED) */}
                        {isExpanded && (
                          <tr>
                            <td colSpan="4" className="p-0 border-b border-gray-200 bg-gray-50">
                              <div className="p-4 pl-16">
                                <table className="w-full text-left bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                                  <thead className="bg-gray-100 text-gray-600 text-xs uppercase">
                                    <tr>
                                      <th className="p-3 font-semibold">Bulan Tagihan</th>
                                      <th className="p-3 font-semibold">Nominal</th>
                                      <th className="p-3 font-semibold">Status</th>
                                      <th className="p-3 font-semibold">Tgl Pembayaran</th> 
                                      <th className="p-3 font-semibold">Metode</th>
                                      <th className="p-3 font-semibold text-center">Aksi</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-gray-100">
                                    {siswa.tagihan.map((spp) => (
                                      <tr key={spp.id} className="hover:bg-gray-50">
                                        <td className="p-3 text-sm font-medium text-gray-800 flex items-center gap-2">
                                          {getMonthName(spp.bulan)} {spp.tahun}
                                          {/* Label Blokir Kecil (Hanya muncul jika belum lunas) */}
                                          {spp.is_blocked && (
                                            <span className="px-2 py-0.5 bg-red-100 text-red-600 rounded text-[10px] font-bold">BLOKIR</span>
                                          )}
                                        </td>
                                        <td className="p-3 text-sm text-gray-600">
                                          Rp {spp.nominal ? spp.nominal.toLocaleString('id-ID') : 0}
                                        </td>
                                        <td className="p-3">
                                          <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-bold ${
                                            spp.status === 'Lunas' ? 'text-green-600' : 'text-red-600'
                                          }`}>
                                            {spp.status === 'Lunas' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                                            {spp.status}
                                          </span>
                                        </td>
                                        
                                        <td className="p-3 text-sm text-gray-600 font-medium">
                                          {spp.tanggal_pembayaran}
                                        </td>

                                        <td className="p-3">
                                          <select 
                                            value={spp.metode_pembayaran}
                                            onChange={(e) => handleMetodeChange(spp.id, e.target.value)}
                                            disabled={spp.status === 'Lunas'}
                                            className="bg-white border border-gray-300 text-gray-700 text-xs rounded-md block w-28 p-1.5 outline-none disabled:opacity-50"
                                          >
                                            <option value="Transfer">Transfer</option>
                                            <option value="Cash">Cash</option>
                                          </select>
                                        </td>
                                        
                                        {/* KOLOM AKSI DALAM TABEL */}
                                        <td className="p-3">
                                          <div className="flex items-center justify-center gap-1.5">
                                            
                                            {spp.status !== 'Lunas' && (
                                              <button 
                                                onClick={() => handleTandaiLunas(spp)}
                                                className="px-2 py-1 bg-green-500 text-white rounded text-[11px] font-bold hover:bg-green-600 transition"
                                              >
                                                Lunas
                                              </button>
                                            )}

                                            <button onClick={() => handleOpenEdit(spp)} className="p-1 text-orange-500 hover:bg-orange-50 rounded" title="Edit Nominal/Tanggal">
                                              <Edit className="w-4 h-4" />
                                            </button>
                                            
                                            <button onClick={() => handleHapus(spp.id)} className="p-1 text-red-600 hover:bg-red-50 rounded" title="Hapus">
                                              <Trash2 className="w-4 h-4" />
                                            </button>
                                            
                                          </div>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="4" className="p-8 text-center text-gray-500">
                      Tidak ada data siswa yang cocok.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
        
        <div className="p-4 border-t border-gray-100 flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-center text-sm text-gray-500 bg-gray-50">
          <span>
            {studentsList.length === 0
              ? 'Menampilkan 0 siswa'
              : `Menampilkan ${(currentPage - 1) * PAGE_SIZE + 1}-${Math.min(currentPage * PAGE_SIZE, studentsList.length)} dari ${studentsList.length} siswa`}
          </span>
          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              type="button"
              onClick={() => setPage(currentPage - 1)}
              disabled={isLoading || currentPage <= 1}
              aria-label="Halaman sebelumnya"
              className="px-3 py-1 border border-gray-200 rounded hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Prev
            </button>
            <span className="min-w-12 text-center font-semibold text-gray-700">
              {totalPages ? `${currentPage} / ${totalPages}` : '0'}
            </span>
            <button
              type="button"
              onClick={() => setPage(currentPage + 1)}
              disabled={isLoading || currentPage >= totalPages}
              aria-label="Halaman berikutnya"
              className="px-3 py-1 border border-gray-200 rounded hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* ================= MODAL EDIT TANGGAL & NOMINAL ================= */}
      {isEditModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="text-lg font-bold text-gray-800">Edit Tagihan SPP</h3>
              <button onClick={() => setIsEditModalOpen(false)} className="text-gray-400 hover:text-red-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-gray-600">Siswa: <span className="font-bold text-gray-900">{editingSppData?.siswa_profile?.nama}</span></p>
              
              {/* Input Nominal */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Nominal Tagihan (Rp)</label>
                <input 
                  type="number" 
                  value={editNominal} 
                  onChange={(e) => setEditNominal(e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold text-gray-800"
                />
                {editingSppData?.bulan === 6 && (
                  <p className="text-xs text-orange-500 mt-1 font-medium">*Nominal otomatis disesuaikan dengan diskon 50% bulan Juni.</p>
                )}
              </div>

              {/* Input Tanggal */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Tanggal Pembayaran</label>
                <input 
                  type="date" 
                  value={editDate} 
                  onChange={(e) => setEditDate(e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>
            <div className="p-4 border-t border-gray-100 flex justify-end gap-2 bg-gray-50">
              <button onClick={() => setIsEditModalOpen(false)} className="px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-200 rounded-lg transition">Batal</button>
              <button onClick={handleSaveEdit} disabled={isSaving} className="px-5 py-2 bg-[#1E3A8A] text-white rounded-lg text-sm font-semibold hover:bg-blue-900 transition">
                {isSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </div>
          </div>
        </div>
      )}

    </DashboardLayout>
  );
}