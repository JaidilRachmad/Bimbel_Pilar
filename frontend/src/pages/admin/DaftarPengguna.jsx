import { useEffect, useMemo, useState } from 'react';
import DashboardLayout from '../../layouts/DashboardLayout';
import {
  createAccount,
  deleteUserAccount,
  getAllUsers,
  updateAccessToken,
  updateUserData,
} from '../../services/userService';
import { getAllKelasTentor, syncTentorKelas } from '../../services/kelasTentorService';
import { getKelasOptions, getMapelOptions } from '../../services/kelasService';
import { getErrorInfo } from '../../services/authService';
import {
  BookOpen, UserPlus, Search, Edit, Trash2, Key, Filter, LoaderCircle, RefreshCw
} from 'lucide-react';
import AddUserModal from '../../components/admin/AddUserModal';
import CreatedTokenModal from '../../components/admin/CreatedTokenModal';
import KelasMapelModal from '../../components/admin/TentorMapelModal';
import {
  getAssignedMapelCounts,
  getAssignmentMapel,
} from '../../utils/tentorMapelUtils';

const STUDENTS_PER_PAGE = 10;

const getUserKelas = (user) =>
  user.kelasList?.length ? user.kelasList : (user.kelas ? [user.kelas] : []);

const formatTanggal = (tanggal) =>
  tanggal
    ? new Date(tanggal).toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta' })
    : '-';

const toPenugasan = (row) => {
  const mapel = getAssignmentMapel(row);
  return {
    ...row,
    id: row.id,
    tentorId: row.tentor_id ?? row.tentor?.id,
    tentorNama: row.tentor?.nama ?? '',
    kelasId: row.kelas_id ?? row.kelas?.id,
    kelasNama: row.kelas?.nama_kelas ?? '',
    mapelId: mapel?.id,
    mapelNama: mapel?.nama ?? '',
  };
};

export default function DaftarPengguna() {
  const [activeTab, setActiveTab] = useState('tentor'); // 'tentor' atau 'siswa'
  const [searchQuery, setSearchQuery] = useState('');
  const [kelasFilter, setKelasFilter] = useState('');
  const [users, setUsers] = useState([]);
  const [loadedRequest, setLoadedRequest] = useState('');
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [createError, setCreateError] = useState('');
  const [createdToken, setCreatedToken] = useState('');
  const [tokenModalTitle, setTokenModalTitle] = useState('Akun berhasil dibuat');
  const [tokenModalDescription, setTokenModalDescription] = useState(
    'Simpan token akses ini dan berikan kepada pengguna.'
  );
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [deletingUserId, setDeletingUserId] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [editingUser, setEditingUser] = useState(null);
  const [tokenUpdatingUserId, setTokenUpdatingUserId] = useState(null);

  const [penugasan, setPenugasan] = useState([]);
  const [assignmentLoad, setAssignmentLoad] = useState({ requestKey: '', error: '' });
  const [mapelTarget, setMapelTarget] = useState(null);
  const [mapelOptions, setMapelOptions] = useState({ kelasList: [], mapelList: [] });
  const [mapelLoading, setMapelLoading] = useState(false);
  const [mapelSaving, setMapelSaving] = useState(false);
  const [mapelError, setMapelError] = useState('');

  const [tokenError, setTokenError] = useState('');
  const requestKey = `${activeTab}:${refreshVersion}`;
  const loading = loadedRequest !== requestKey;

  const isTentor = activeTab === 'tentor';
  const assignmentsLoading = isTentor && assignmentLoad.requestKey !== requestKey;

  useEffect(() => {
    let active = true;
    getAllUsers(activeTab)
      .then((data) => {
        if (active) {
          setUsers(data.users);
          setError('');
        }
      })
      .catch((err) => active && setError(getErrorInfo(err).message))
      .finally(() => active && setLoadedRequest(requestKey));
    return () => {
      active = false;
    };
  }, [activeTab, refreshVersion, requestKey]);

  useEffect(() => {
    if (!isTentor) return;
    let active = true;
    getAllKelasTentor()
      .then((rows) => {
        if (active) {
          setPenugasan(rows.map(toPenugasan));
          setAssignmentLoad({ requestKey, error: '' });
        }
      })
      .catch((err) => active && setAssignmentLoad({
        requestKey,
        error: getErrorInfo(err).message,
      }));
    return () => { active = false; };
  }, [isTentor, requestKey]);

  const mengajarByTentor = useMemo(() => {
    const rowsByTentor = new Map();
    penugasan.forEach((assignment) => {
      const tentorId = assignment.tentor_id ?? assignment.tentorId ?? assignment.tentor?.id;
      if (!tentorId) return;
      if (!rowsByTentor.has(tentorId)) rowsByTentor.set(tentorId, []);
      rowsByTentor.get(tentorId).push(assignment);
    });
    return new Map(
      [...rowsByTentor].map(([tentorId, rows]) => [
        tentorId,
        getAssignedMapelCounts(rows),
      ]),
    );
  }, [penugasan]);

  const handleCreateAccount = async (account) => {
    setSubmitting(true);
    setCreateError('');

    try {
      const createdAccount = await createAccount(account);
      if (!createdAccount?.token_akses_asli) {
        throw new Error('Akun berhasil dikirim, tetapi token tidak diterima dari server.');
      }

      setAddModalOpen(false);
      setTokenModalTitle('Akun berhasil dibuat');
      setTokenModalDescription('Simpan token akses ini dan berikan kepada pengguna.');
      setCreatedToken(createdAccount.token_akses_asli);
      setActiveTab(account.role);
      setKelasFilter('');
      setPage(1);
      setRefreshVersion((version) => version + 1);
    } catch (requestError) {
      setCreateError(requestError.response
        ? getErrorInfo(requestError).message
        : requestError.message || getErrorInfo(requestError).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateAccount = async (account) => {
    if (!editingUser) return;

    setSubmitting(true);
    setCreateError('');

    try {
      const { _profileChanged, ...profileData } = account;
      if (_profileChanged) {
        await updateUserData(editingUser.id, {
          nama: profileData.nama,
          noTelp: profileData.noTelp,
          extraField: profileData.extraField,
        });
        setUsers((currentUsers) => currentUsers.map((user) => (
          user.id === editingUser.id
            ? { ...user, nama: account.nama, no_telp: account.noTelp, extraField: account.extraField }
            : user
        )));
      }
      setEditingUser(null);
      setRefreshVersion((version) => version + 1);
    } catch (requestError) {
      setCreateError(getErrorInfo(requestError).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenEdit = (user) => {
    setCreateError('');
    setEditingUser(user);
  };

  const handleOpenMapel = async (user) => {
    setMapelError('');
    setMapelLoading(true);
    try {
      const [kelasList, mapelList, assignmentRows] = await Promise.all([
        getKelasOptions(),
        getMapelOptions(),
        getAllKelasTentor(),
      ]);
      setMapelOptions({ kelasList, mapelList });
      setPenugasan(assignmentRows.map(toPenugasan));
      setMapelTarget(user);
    } catch (requestError) {
      setMapelError(getErrorInfo(requestError).message);
    } finally {
      setMapelLoading(false);
    }
  };

  const closeMapel = () => {
    setMapelTarget(null);
    setMapelError('');
  };

  const handleSaveMapel = async (assignments) => {
    setMapelSaving(true);
    setMapelError('');
    try {
      await syncTentorKelas(mapelTarget.id, assignments);
      closeMapel();
      setRefreshVersion((v) => v + 1);
    } catch (requestError) {
      setMapelError(getErrorInfo(requestError).message);
    } finally {
      setMapelSaving(false);
    }
  };

  const handleRegenerateToken = async (user) => {
    if (!window.confirm(`Buat token baru untuk ${user.nama ?? 'pengguna ini'}? Token lama akan langsung tidak berlaku.`)) {
      return;
    }

    setTokenUpdatingUserId(user.id);
    setTokenError('');

    try {
      const result = await updateAccessToken(user.id);
      if (!result?.token_akses_baru_asli) {
        throw new Error('Token baru tidak diterima dari server.');
      }

      setTokenModalTitle('Token akses berhasil diperbarui');
      setTokenModalDescription('Simpan token baru ini dan berikan kepada pengguna. Token lama sudah tidak berlaku.');
      setCreatedToken(result.token_akses_baru_asli);
    } catch (requestError) {
      setTokenError(requestError.response
        ? getErrorInfo(requestError).message
        : requestError.message || getErrorInfo(requestError).message);
    } finally {
      setTokenUpdatingUserId(null);
    }
  };

  const kelasOptions = useMemo(() => {
    const options = new Map();
    users.forEach((user) => {
      getUserKelas(user).forEach((kelas) => {
        if (kelas.id && kelas.nama) options.set(kelas.id, kelas);
      });
    });
    return [...options.values()].sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
  }, [users]);

  const filteredUsers = [...users]
    .sort((first, second) => (
      (first.nama ?? '').localeCompare(second.nama ?? '', 'id', { sensitivity: 'base' })
    ))
    .filter((user) => {
      const matchesName = (user.nama ?? '').toLowerCase().includes(searchQuery.toLowerCase());
      const matchesKelas = activeTab !== 'siswa'
        || !kelasFilter
        || getUserKelas(user).some((kelas) => kelas.id === kelasFilter);
      return matchesName && matchesKelas;
    });
  const totalPages = activeTab === 'siswa'
    ? Math.max(1, Math.ceil(filteredUsers.length / STUDENTS_PER_PAGE))
    : 1;
  const currentPage = activeTab === 'siswa' ? Math.min(page, totalPages) : 1;
  const visibleUsers = activeTab === 'siswa'
    ? filteredUsers.slice((currentPage - 1) * STUDENTS_PER_PAGE, currentPage * STUDENTS_PER_PAGE)
    : filteredUsers;

  const handleChangeTab = (tab) => {
    setActiveTab(tab);
    setSearchQuery('');
    setKelasFilter('');
    setPage(1);
    setRefreshVersion((version) => version + 1);
  };

  const handleDeleteUser = async (user) => {
    if (!window.confirm(`Hapus akun ${user.nama ?? 'pengguna ini'}?`)) return;

    setDeletingUserId(user.id);
    setDeleteError('');

    try {
      await deleteUserAccount(user.id);
      setUsers((currentUsers) => currentUsers.filter((currentUser) => currentUser.id !== user.id));
      if (
        activeTab === 'siswa'
        && currentPage > 1
        && filteredUsers.length === (currentPage - 1) * STUDENTS_PER_PAGE + 1
      ) {
        setPage(currentPage - 1);
      }
    } catch (requestError) {
      setDeleteError(getErrorInfo(requestError).message);
    } finally {
      setDeletingUserId(null);
    }
  };

  const renderMengajar = (tentorId) => {
    if (assignmentsLoading) {
      return <span className="text-sm text-gray-500">Memuat mapel...</span>;
    }
    if (assignmentLoad.error) {
      return <span className="text-sm text-red-600">Gagal memuat mapel: {assignmentLoad.error}</span>;
    }
    const entries = mengajarByTentor.get(tentorId) ?? [];
    if (entries.length === 0) {
      return (
        <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
          Belum ada mapel
        </span>
      );
    }
    return (
      <div className="flex flex-wrap gap-1.5">
        {entries.map((mapel) => (
          <span key={mapel.id} className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-800">
            {mapel.nama} · {mapel.jumlah} kelas
          </span>
        ))}
      </div>
    );
  };

  const renderTable = (list) => (
    <table className="w-full text-left border-collapse">
      <thead>
        <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
          <th className="p-4 font-semibold border-b border-gray-200">Nama Lengkap</th>
          {isTentor
            ? <th className="p-4 font-semibold border-b border-gray-200">Mengajar</th>
            : <th className="p-4 font-semibold border-b border-gray-200">Kelas</th>}
          <th className="p-4 font-semibold border-b border-gray-200">Token Akses</th>
          <th className="p-4 font-semibold border-b border-gray-200">Dibuat</th>
          <th className="p-4 font-semibold border-b border-gray-200 text-center">Aksi</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-200">
        {list.map((user) => (
          <tr key={user.id} className="hover:bg-gray-50 transition group">
            <td className="p-4">
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm ${
                  activeTab === 'tentor' ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700'
                }`}>
                  {(user.nama ?? '?').charAt(0)}
                </div>
                <span className="text-sm font-bold text-gray-800">
                  {user.nama ?? 'Nama belum tersedia'}
                </span>
              </div>
            </td>
            {isTentor ? (
              <td className="p-4">{renderMengajar(user.id)}</td>
            ) : (
              <td className="p-4">
                <div className="flex flex-wrap gap-1.5">
                  {getUserKelas(user).length > 0
                    ? getUserKelas(user).map((kelas) => (
                      <span key={kelas.id} className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-800">
                        {kelas.nama}
                      </span>
                    ))
                    : <span className="text-sm text-gray-500">Belum ada kelas</span>}
                </div>
              </td>
            )}
            <td className="p-4">
              <div className="flex items-center gap-2 bg-gray-100 px-3 py-1.5 rounded-lg w-max">
                <Key className="w-3.5 h-3.5 text-gray-500" />
                <span className="text-sm font-mono font-semibold text-gray-700 tracking-wider">••••••••</span>
                <button
                  type="button"
                  onClick={() => handleRegenerateToken(user)}
                  disabled={tokenUpdatingUserId === user.id}
                  className="ml-1 rounded p-1 text-gray-500 hover:bg-gray-200 hover:text-blue-700 disabled:cursor-wait disabled:opacity-50"
                  title="Generasi ulang token"
                  aria-label={`Generasi ulang token ${user.nama ?? 'pengguna'}`}
                >
                  {tokenUpdatingUserId === user.id
                    ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                    : <RefreshCw className="h-3.5 w-3.5" />}
                </button>
              </div>
            </td>
            <td className="p-4 text-sm text-gray-600 font-medium">{formatTanggal(user.created_at)}</td>
            <td className="p-4">
              <div className="flex items-center justify-center gap-2 opacity-50 group-hover:opacity-100 transition-opacity">
                {isTentor && (
                  <button
                    onClick={() => handleOpenMapel(user)}
                    disabled={mapelLoading}
                    className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-medium text-emerald-700 transition hover:bg-emerald-50"
                    aria-label={`Atur mapel ${user.nama ?? 'tentor'}`}
                  >
                    <BookOpen className="w-4 h-4" /> Atur mapel
                  </button>
                )}
                <button
                  onClick={() => handleOpenEdit(user)}
                  className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition"
                  title="Edit data"
                  aria-label={`Edit ${user.nama ?? 'pengguna'}`}
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDeleteUser(user)}
                  disabled={deletingUserId === user.id}
                  className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition disabled:cursor-wait disabled:opacity-50"
                  title="Hapus"
                  aria-label={`Hapus ${user.nama ?? 'pengguna'}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  const renderContent = () => {
    if (loading) return <p className="p-8 text-center text-gray-500">Memuat data {activeTab}...</p>;
    if (error) return <p className="p-8 text-center text-red-600">{error}</p>;
    if (filteredUsers.length === 0) {
      return <p className="p-8 text-center text-gray-500">Tidak ada data {activeTab} yang ditemukan.</p>;
    }

    const mobileUsers = activeTab === 'tentor' ? filteredUsers : visibleUsers;

    if (activeTab === 'tentor') {
      return (
        <>
          <div className="space-y-3 p-3 sm:hidden">
            {filteredUsers.map((user) => (
              <article key={user.id} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-gray-900">{user.nama || 'Nama belum tersedia'}</p>
                    <p className="mt-1 text-xs text-gray-500">Tentor</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button type="button" onClick={() => handleOpenMapel(user)} className="rounded-lg p-2 text-emerald-700 hover:bg-emerald-50" aria-label={`Atur mapel ${user.nama}`}>
                      <BookOpen className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => handleOpenEdit(user)} className="rounded-lg p-2 text-blue-600 hover:bg-blue-50" aria-label={`Edit ${user.nama}`}>
                      <Edit className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => handleDeleteUser(user)} className="rounded-lg p-2 text-red-600 hover:bg-red-50" aria-label={`Hapus ${user.nama}`}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div className="mt-3 border-t border-gray-100 pt-3">
                  <p className="mb-1.5 text-xs font-semibold text-gray-500">Mapel & kelas</p>
                  {renderMengajar(user.id)}
                </div>
              </article>
            ))}
          </div>
          <div className="hidden overflow-x-auto sm:block">{renderTable(filteredUsers)}</div>
        </>
      );
    }

    return (
      <>
        <div className="space-y-3 p-3 sm:hidden">
          {mobileUsers.map((user) => (
            <article key={user.id} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-100 text-sm font-bold text-orange-700">
                    {(user.nama || '?').charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-gray-900">{user.nama || 'Nama belum tersedia'}</p>
                    <p className="mt-0.5 text-xs text-gray-500">Siswa</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button type="button" onClick={() => handleOpenEdit(user)} className="rounded-lg p-2 text-blue-600 hover:bg-blue-50" aria-label={`Edit ${user.nama}`}>
                    <Edit className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => handleDeleteUser(user)} className="rounded-lg p-2 text-red-600 hover:bg-red-50" aria-label={`Hapus ${user.nama}`}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5 border-t border-gray-100 pt-3">
                {getUserKelas(user).length
                  ? getUserKelas(user).map((kelas) => <span key={kelas.id} className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-800">{kelas.nama}</span>)
                  : <span className="text-xs text-gray-500">Belum ada kelas</span>}
              </div>
            </article>
          ))}
        </div>
        <div className="hidden overflow-x-auto sm:block">{renderTable(visibleUsers)}</div>
      </>
    );
  };

  return (
    <DashboardLayout>
      {/* Header Halaman */}
      <div className="mb-5 flex flex-col justify-between gap-3 sm:mb-6 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Daftar Pengguna</h1>
          <p className="text-gray-500 mt-1">Kelola akun akses untuk Tentor dan Siswa Bimbel Pilar.</p>
        </div>

        <button onClick={() => { setCreateError(''); setAddModalOpen(true); }} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1E3A8A] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-900 md:w-auto">
          <UserPlus className="w-4 h-4" /> Tambah Pengguna
        </button>
      </div>

      {/* Tabs Menu (Tentor / Siswa) */}
      <div className="mb-5 grid grid-cols-2 border-b border-gray-200 sm:flex">
        <button
          onClick={() => handleChangeTab('tentor')}
          className={`px-2 py-3 text-center text-sm font-semibold transition-colors border-b-2 sm:px-6 ${
            activeTab === 'tentor'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
          }`}
        >
          Daftar Tentor
        </button>
        <button
          onClick={() => handleChangeTab('siswa')}
          className={`px-2 py-3 text-center text-sm font-semibold transition-colors border-b-2 sm:px-6 ${
            activeTab === 'siswa'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
          }`}
        >
          Daftar Siswa
        </button>
      </div>

      {/* Tabel / Daftar Pengguna */}
      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">

        {/* Toolbar (Search & Filter) */}
        <div className="p-4 border-b border-gray-100 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder={`Cari nama ${activeTab}...`}
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none text-gray-800"
            />
          </div>
          {activeTab === 'siswa' ? (
            <label className="flex w-full items-center gap-2 text-sm text-gray-600 md:w-auto">
              <Filter className="h-4 w-4 shrink-0" />
              <span className="shrink-0 font-medium">Filter kelas</span>
              <select
                value={kelasFilter}
                onChange={(event) => {
                  setKelasFilter(event.target.value);
                  setPage(1);
                }}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-blue-500 md:w-56"
                aria-label="Filter berdasarkan kelas"
              >
                <option value="">Semua kelas</option>
                {kelasOptions.map((kelas) => (
                  <option key={kelas.id} value={kelas.id}>{kelas.nama}</option>
                ))}
              </select>
            </label>
          ) : (
            <button type="button" className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 transition">
              <Filter className="w-4 h-4" /> Filter Status
            </button>
          )}
        </div>

        {(deleteError || tokenError) && (
          <p role="alert" className="p-4 text-sm text-red-600">{deleteError || tokenError}</p>
        )}
        {mapelError && !mapelTarget && (
          <p role="alert" className="p-4 text-sm text-red-600">{mapelError}</p>
        )}
        {renderContent()}

        {/* Footer */}
        <div className="flex flex-col gap-3 border-t border-gray-100 p-4 text-sm text-gray-500 sm:flex-row sm:items-center sm:justify-between">
          <span>
            {activeTab === 'siswa'
              ? `Menampilkan ${filteredUsers.length === 0 ? 0 : (currentPage - 1) * STUDENTS_PER_PAGE + 1} - ${Math.min(currentPage * STUDENTS_PER_PAGE, filteredUsers.length)} dari ${filteredUsers.length} siswa`
              : `Menampilkan ${filteredUsers.length} data`}
          </span>
          {activeTab === 'siswa' && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="rounded border border-gray-200 px-3 py-1 hover:bg-gray-50 disabled:opacity-50"
                onClick={() => setPage(currentPage - 1)}
                disabled={loading || currentPage <= 1}
              >
                Sebelumnya
              </button>
              <span className="px-2 font-semibold text-gray-700">
                {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                className="rounded border border-gray-200 px-3 py-1 hover:bg-gray-50 disabled:opacity-50"
                onClick={() => setPage(currentPage + 1)}
                disabled={loading || currentPage >= totalPages}
              >
                Berikutnya
              </button>
            </div>
          )}
        </div>
      </div>
      {addModalOpen && (
        <AddUserModal
          onClose={() => setAddModalOpen(false)}
          onSubmit={handleCreateAccount}
          submitting={submitting}
          error={createError}
        />
      )}
      {editingUser && (
        <AddUserModal
          mode="edit"
          user={editingUser}
          onClose={() => setEditingUser(null)}
          onSubmit={handleUpdateAccount}
          submitting={submitting}
          error={createError}
        />
      )}
      {mapelTarget && (
        <KelasMapelModal
          tentor={mapelTarget}
          mode={penugasan.some((assignment) => assignment.tentorId === mapelTarget.id && assignment.mapelId) ? 'edit' : 'create'}
          loading={mapelLoading}
          mapelList={mapelOptions.mapelList}
          kelasList={mapelOptions.kelasList}
          penugasan={penugasan}
          onSave={handleSaveMapel}
          onClose={closeMapel}
          submitting={mapelSaving}
          error={mapelError}
        />
      )}
      {createdToken && (
        <CreatedTokenModal
          token={createdToken}
          title={tokenModalTitle}
          description={tokenModalDescription}
          onClose={() => setCreatedToken('')}
        />
      )}
    </DashboardLayout>
  );
}
