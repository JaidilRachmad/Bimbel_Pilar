import { useEffect, useMemo, useState } from 'react';
import DashboardLayout from '../../layouts/DashboardLayout';
import { adminKelasStats } from '../../data/dummy';
import { createKelas, deleteKelas, getAllKelas, updateKelas } from '../../services/kelasService';
import AddKelasCard from '../../components/admin/AddKelasCard';
import { 
  Plus, Users, School, BookOpen, AlertTriangle,
  Filter, FileUp, FileDown, Edit, Trash2, Info, LoaderCircle
} from 'lucide-react';

const KAPASITAS_KELAS = 16;
const LIMIT_KELAS = 10;
const NO_MAPEL = '__no_mapel__';
const MAPEL_ORDER = ['bahasa indonesia', 'matematika', 'ipa', 'bahasa inggris'];
const MAPEL_COLORS = [
  'bg-blue-100 text-blue-800 ring-blue-200',
  'bg-emerald-100 text-emerald-800 ring-emerald-200',
  'bg-amber-100 text-amber-800 ring-amber-200',
  'bg-violet-100 text-violet-800 ring-violet-200',
  'bg-rose-100 text-rose-800 ring-rose-200',
  'bg-cyan-100 text-cyan-800 ring-cyan-200',
  'bg-orange-100 text-orange-800 ring-orange-200',
  'bg-indigo-100 text-indigo-800 ring-indigo-200',
];

function getAssignmentMapel(assignment) {
  const mapel = Array.isArray(assignment.mapel) ? assignment.mapel[0] : assignment.mapel;
  const id = mapel?.id ?? assignment.mapel_id ?? NO_MAPEL;
  return {
    id,
    nama: mapel?.nama ?? 'Mapel belum diatur',
  };
}

function compareMapel(a, b) {
  const indexA = MAPEL_ORDER.indexOf(a.nama.trim().toLocaleLowerCase('id-ID'));
  const indexB = MAPEL_ORDER.indexOf(b.nama.trim().toLocaleLowerCase('id-ID'));
  const orderA = indexA < 0 ? MAPEL_ORDER.length : indexA;
  const orderB = indexB < 0 ? MAPEL_ORDER.length : indexB;
  return orderA - orderB || a.nama.localeCompare(b.nama, 'id');
}

export default function DaftarKelas() {
  const [kelasList, setKelasList] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: LIMIT_KELAS, total: 0, total_pages: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addKelasOpen, setAddKelasOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [createError, setCreateError] = useState('');
  const [createSuccess, setCreateSuccess] = useState('');
  const [editingKelas, setEditingKelas] = useState(null);
  const [deletingKelasId, setDeletingKelasId] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [sortOrder, setSortOrder] = useState('asc');

  const mapelLegend = useMemo(() => {
    const mapelById = new Map();
    kelasList.forEach((kelas) => {
      (kelas.kelas_tentor ?? []).forEach((assignment) => {
        const mapel = getAssignmentMapel(assignment);
        mapelById.set(mapel.id, mapel);
      });
    });

    return [...mapelById.values()].sort(compareMapel);
  }, [kelasList]);

  const mapelColorById = useMemo(() => new Map(
    mapelLegend.map((mapel, index) => [
      mapel.id,
      MAPEL_COLORS[index % MAPEL_COLORS.length],
    ])
  ), [mapelLegend]);

  useEffect(() => {
    let active = true;

    async function loadKelas() {
      setLoading(true);
      setError('');

      try {
        const result = await getAllKelas({ page, limit: LIMIT_KELAS, sort: sortOrder });
        if (!Array.isArray(result?.data) || !result.meta) {
          throw new Error('Format data kelas dari server tidak valid.');
        }

        if (active) {
          setKelasList(result.data);
          setMeta(result.meta);
        }
      } catch (requestError) {
        if (active) {
          setKelasList([]);
          setError(requestError.response?.data?.message || requestError.message || 'Gagal memuat data kelas.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadKelas();
    return () => {
      active = false;
    };
  }, [page, refreshVersion, sortOrder]);

  const toggleSort = () => {
    setSortOrder((current) => (current === 'asc' ? 'desc' : 'asc'));
    setPage(1);
  };

  const getRequestError = (requestError, fallback) =>
    requestError.response?.data?.message || requestError.message || fallback;

  const handleCreateKelas = async (kelas) => {
    setSubmitting(true);
    setCreateError('');
    setCreateSuccess('');

    try {
      await createKelas(kelas);
      setAddKelasOpen(false);
      setCreateSuccess('Kelas berhasil ditambahkan.');
      setPage(1);
      setRefreshVersion((version) => version + 1);
    } catch (requestError) {
      setCreateError(getRequestError(requestError, 'Gagal menambahkan kelas.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateKelas = async (kelasData) => {
    if (!editingKelas) return;

    setSubmitting(true);
    setCreateError('');
    setCreateSuccess('');

    try {
      const updatedKelas = await updateKelas(editingKelas.id, kelasData);
      setKelasList((currentKelas) => currentKelas.map((kelas) => (
        kelas.id === editingKelas.id ? { ...kelas, ...updatedKelas } : kelas
      )));
      setEditingKelas(null);
      setCreateSuccess('Data kelas berhasil diperbarui.');
    } catch (requestError) {
      setCreateError(getRequestError(requestError, 'Gagal memperbarui kelas.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteKelas = async (kelas) => {
    if (!window.confirm(`Hapus kelas "${kelas.nama_kelas}"?`)) return;

    setDeletingKelasId(kelas.id);
    setDeleteError('');
    setCreateSuccess('');

    try {
      await deleteKelas(kelas.id);
      if (kelasList.length === 1 && page > 1) {
        setPage((currentPage) => currentPage - 1);
      } else {
        setRefreshVersion((version) => version + 1);
      }
    } catch (requestError) {
      setDeleteError(getRequestError(requestError, 'Gagal menghapus kelas.'));
    } finally {
      setDeletingKelasId(null);
    }
  };

  return (
    <DashboardLayout>
      {/* Header Halaman */}
      <div className="mb-5 flex flex-col justify-between gap-3 sm:mb-6 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Daftar Kelas</h1>
          <p className="text-gray-500 mt-1">Kelola data kelas yang berjalan di Pilar Cendekia.</p>
        </div>
        
        <button
          onClick={() => { setCreateError(''); setCreateSuccess(''); setAddKelasOpen(true); }}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1E3A8A] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-900 md:w-auto"
        >
          <Plus className="w-4 h-4" /> Tambah Kelas
        </button>
      </div>

      {mapelLegend.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-y border-gray-100 px-4 py-3">
            <span className="mr-1 text-xs font-semibold text-gray-600">Keterangan mapel:</span>
            {mapelLegend.map((mapel) => (
              <span
                key={mapel.id}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${mapelColorById.get(mapel.id)}`}
              >
                <span className="font-bold">●</span>
                {mapel.nama}
              </span>
            ))}
          </div>
        )}

      {/* Tabel Daftar Kelas */}
      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
        {createSuccess && <p role="status" className="border-b border-green-100 bg-green-50 p-4 text-sm text-green-700">{createSuccess}</p>}
        {deleteError && <p role="alert" className="border-b border-red-100 bg-red-50 p-4 text-sm text-red-700">{deleteError}</p>}
        
        {/* Toolbar Tabel */}
        <div className="p-4 border-b border-gray-100 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3 w-full md:w-auto">
            <button
              onClick={toggleSort}
              disabled={loading}
              title="Ubah urutan kelas"
              className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 transition disabled:opacity-50"
            >
              <Filter className="w-4 h-4" /> Urutkan: {sortOrder === 'asc' ? 'Ascending (6 → 9)' : 'Descending (9 → 6)'}
            </button>
          </div>
          
        </div>

        {/* Tampilan kartu untuk mobile */}
        <div className="space-y-3 p-3 sm:hidden">
          {kelasList.map((kelas) => {
            const jumlahSiswa = kelas.kelas_siswa?.length ?? 0;
            const isFull = jumlahSiswa >= KAPASITAS_KELAS;
            return (
              <article key={kelas.id} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-bold text-gray-900">{kelas.nama_kelas}</h3>
                    <p className="mt-1 text-xs font-medium text-blue-700">{kelas.jenjang}</p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button type="button" onClick={() => { setCreateError(''); setEditingKelas(kelas); }} className="rounded-lg p-2 text-blue-600 hover:bg-blue-50" aria-label={`Edit kelas ${kelas.nama_kelas}`}>
                      <Edit className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => handleDeleteKelas(kelas)} className="rounded-lg p-2 text-red-600 hover:bg-red-50" aria-label={`Hapus kelas ${kelas.nama_kelas}`}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 border-t border-gray-100 pt-3">
                  <div>
                    <p className="text-xs text-gray-500">Siswa</p>
                    <p className={`mt-1 text-sm font-bold ${isFull ? 'text-red-600' : 'text-gray-800'}`}>{jumlahSiswa}/{KAPASITAS_KELAS}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Harga</p>
                    <p className="mt-1 text-sm font-bold text-gray-800">{new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(kelas.harga ?? 0)}</p>
                  </div>
                </div>
                <p className="mt-3 text-xs text-gray-500">{kelas.periode_mulai || '-'} s/d {kelas.periode_selesai || '-'}</p>
              </article>
            );
          })}
          {!loading && !error && kelasList.length === 0 && (
            <p className="p-8 text-center text-sm text-gray-500">Belum ada data kelas.</p>
          )}
        </div>

        {/* Tabel desktop */}
        <div className="hidden overflow-x-auto sm:block">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
                <th className="p-4 font-semibold border-b border-gray-200">Nama Kelas</th>
                <th className="p-4 font-semibold border-b border-gray-200 text-center">Jenjang</th>
                <th className="p-4 font-semibold border-b border-gray-200">Jumlah Siswa</th>
                <th className="p-4 font-semibold border-b border-gray-200">Daftar Tentor</th>
                <th className="p-4 font-semibold border-b border-gray-200">Harga</th>
                <th className="p-4 font-semibold border-b border-gray-200 text-center">Periode</th>
                <th className="p-4 font-semibold border-b border-gray-200 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-sm text-gray-500">Memuat data kelas...</td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-sm text-red-600">{error}</td>
                </tr>
              ) : kelasList.length === 0 ? (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-sm text-gray-500">Belum ada data kelas.</td>
                </tr>
              ) : kelasList.map((kelas) => {
                const jumlahSiswa = kelas.kelas_siswa?.length ?? 0;
                const isFull = jumlahSiswa >= KAPASITAS_KELAS;
                const percentage = Math.min((jumlahSiswa / KAPASITAS_KELAS) * 100, 100);
                const tentorAssignments = [...(kelas.kelas_tentor ?? [])]
                  .sort((a, b) => compareMapel(getAssignmentMapel(a), getAssignmentMapel(b)));
                
                return (
                  <tr key={kelas.id} className="hover:bg-gray-50 transition group">
                    <td className="p-4 text-sm font-bold text-gray-800">{kelas.nama_kelas}</td>
                    <td className="p-4 text-center">
                      <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-100">
                        {kelas.jenjang}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-semibold text-gray-700 min-w-[40px]">
                          {jumlahSiswa} <span className="text-gray-400 font-normal">/ {KAPASITAS_KELAS}</span>
                        </span>
                        {/* Progress Bar */}
                        <div className="w-24 bg-gray-200 rounded-full h-1.5">
                          <div 
                            className={`h-1.5 rounded-full ${isFull ? 'bg-red-500' : 'bg-blue-600'}`} 
                            style={{ width: `${percentage}%` }}
                          ></div>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex flex-wrap gap-1.5">
                        {tentorAssignments.length === 0 ? (
                          <span className="text-sm text-gray-500">-</span>
                        ) : tentorAssignments.map((assignment) => {
                          const mapel = getAssignmentMapel(assignment);
                          const tentorProfile = Array.isArray(assignment.tentor_profile)
                            ? assignment.tentor_profile[0]
                            : assignment.tentor_profile;
                          const colorClass = mapelColorById.get(mapel.id)
                            ?? 'bg-gray-100 text-gray-700 ring-gray-200';

                          return (
                            <span
                              key={assignment.id}
                              title={mapel.nama}
                              className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${colorClass}`}
                            >
                              {tentorProfile?.nama ?? 'Tentor'}
                            </span>
                          );
                        })}
                      </div>
                    </td>
                    <td className="p-4 text-sm font-semibold text-gray-700 whitespace-nowrap">
                      {new Intl.NumberFormat('id-ID', {
                        style: 'currency',
                        currency: 'IDR',
                        minimumFractionDigits: 0,
                      }).format(kelas.harga ?? 0)}
                    </td>
                    <td className="p-4 text-center text-sm text-gray-600">
                      {kelas.periode_mulai || '-'} s/d {kelas.periode_selesai || '-'}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center justify-center gap-2 opacity-50 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => { setCreateError(''); setEditingKelas(kelas); }}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition"
                          title="Edit kelas"
                          aria-label={`Edit kelas ${kelas.nama_kelas}`}
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteKelas(kelas)}
                          disabled={deletingKelasId === kelas.id}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition disabled:cursor-wait disabled:opacity-50"
                          title="Hapus kelas"
                          aria-label={`Hapus kelas ${kelas.nama_kelas}`}
                        >
                          {deletingKelasId === kelas.id
                            ? <LoaderCircle className="w-4 h-4 animate-spin" />
                            : <Trash2 className="w-4 h-4" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Footer Pagination */}
        <div className="flex flex-col gap-3 border-t border-gray-100 p-4 text-sm text-gray-500 sm:flex-row sm:items-center sm:justify-between">
          <span>
            {meta.total === 0
              ? 'Menampilkan 0 kelas'
              : `Menampilkan ${(page - 1) * meta.limit + 1} - ${Math.min(page * meta.limit, meta.total)} dari ${meta.total} kelas`}
          </span>
          <div className="flex gap-1">
            <button
              className="px-3 py-1 border border-gray-200 rounded hover:bg-gray-50 disabled:opacity-50"
              onClick={() => setPage((currentPage) => currentPage - 1)}
              disabled={loading || page <= 1}
            >
              Prev
            </button>
            <span className="px-3 py-1 font-semibold text-gray-700">
              {meta.total_pages ? `${page} / ${meta.total_pages}` : '0'}
            </span>
            <button
              className="px-3 py-1 border border-gray-200 rounded hover:bg-gray-50 disabled:opacity-50"
              onClick={() => setPage((currentPage) => currentPage + 1)}
              disabled={loading || page >= meta.total_pages}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Info Banner Bawah */}
      <div className="mt-6 bg-blue-50 border border-blue-100 p-4 rounded-xl flex gap-3">
        <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
        <p className="text-sm text-blue-800 leading-relaxed">
          <strong>Catatan Admin:</strong> Perubahan data kelas akan langsung berpengaruh pada dashboard pengajar dan siswa secara real-time. Periksa kapasitas kelas untuk menghindari penumpukan siswa.
        </p>
      </div>

      {addKelasOpen && (
        <AddKelasCard
          mode="create"
          onClose={() => setAddKelasOpen(false)}
          onSubmit={handleCreateKelas}
          submitting={submitting}
          error={createError}
        />
      )}
      {editingKelas && (
        <AddKelasCard
          mode="edit"
          initialData={editingKelas}
          onClose={() => setEditingKelas(null)}
          onSubmit={handleUpdateKelas}
          submitting={submitting}
          error={createError}
        />
      )}

    </DashboardLayout>
  );
}