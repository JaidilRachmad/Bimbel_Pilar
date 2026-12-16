import { useEffect, useState } from 'react';
import DashboardLayout from '../../layouts/DashboardLayout';
import {
  generateStudentReport, getAllLaporan, getStudentGrades, getStudentReport, getStudentReportIds, saveStudentReport,
} from '../../services/laporanService';
import { getAllKelas } from '../../services/kelasService';
import { getAllUsers } from '../../services/userService';
import { getKelasSessions } from '../../services/jadwalMateriService';
import { getServerTime } from '../../services/systemService';
import { formatGradeValue } from '../../utils/gradeUtils';
import { getClassCardStyle } from '../../utils/classCardStyles';
import {
  ArrowLeft, Check, CheckCircle2, ChevronRight,
  AlertCircle, CalendarDays, ClipboardCheck, Edit3, LoaderCircle, Save, School, Search, Sparkles, User, Users
} from 'lucide-react';

const LIMIT_SISWA = 10;
const currentPeriod = (serverTime) => new Intl.DateTimeFormat('id-ID', {
  month: 'long',
  year: 'numeric',
  timeZone: serverTime.timeZone,
}).format(new Date(serverTime.timestamp));

function getErrorMessage(error, fallback) {
  const response = error.response?.data;
  if (response?.errors?.length) {
    return `${response.message || fallback} ${response.errors.join(' ')}`;
  }
  return response?.message || error.message || fallback;
}

function formatDate(value) {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'Asia/Jakarta',
    });
}

function getGradeTimestamp(grade) {
  const sesi = Array.isArray(grade.sesi_pembelajaran)
    ? grade.sesi_pembelajaran[0]
    : grade.sesi_pembelajaran;
  const timestamp = Date.parse(sesi?.tanggal || grade.created_at || '');
  return Number.isNaN(timestamp) ? Number.MAX_SAFE_INTEGER : timestamp;
}

function getSessionPeriod(value) {
  const match = /^(\d{4})-(\d{2})/.exec(value || '');
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) return null;

  return {
    key: `${match[1]}-${match[2]}`,
    year,
    month,
    label: new Date(Date.UTC(year, month - 1, 1, 12)).toLocaleDateString('id-ID', {
      month: 'long',
      year: 'numeric',
      timeZone: 'Asia/Jakarta',
    }),
  };
}

async function loadKelasSessions(kelasId) {
  const firstPage = await getKelasSessions({ kelas_id: kelasId, page: 1, limit: 10 });
  if (!Array.isArray(firstPage?.data) || !firstPage.meta) {
    throw new Error('Format data sesi pembelajaran dari server tidak valid.');
  }

  const sessions = [...firstPage.data];
  for (let page = 2; page <= firstPage.meta.total_pages; page += 1) {
    const result = await getKelasSessions({ kelas_id: kelasId, page, limit: 10 });
    if (!Array.isArray(result?.data)) {
      throw new Error('Format data sesi pembelajaran dari server tidak valid.');
    }
    sessions.push(...result.data);
  }
  return sessions;
}

async function loadPeriodReportIds(periode) {
  const reportIds = new Set();
  let page = 1;
  let totalPages = 1;

  while (page <= totalPages) {
    const result = await getAllLaporan({ page, limit: 100, periode });
    if (!Array.isArray(result?.data) || !result.meta) {
      throw new Error('Format data laporan dari server tidak valid.');
    }
    result.data.forEach((report) => reportIds.add(report.siswa_id));
    totalPages = result.meta.total_pages;
    page += 1;
  }
  return reportIds;
}

export default function NilaiReport() {
  const [kelasList, setKelasList] = useState([]);
  const [studentReportIds, setStudentReportIds] = useState(new Set());
  const [periodReportIds, setPeriodReportIds] = useState(new Map());
  const [selectedJenjang, setSelectedJenjang] = useState('Semua Kelas');
  const [selectedKelas, setSelectedKelas] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(null);
  const [monthList, setMonthList] = useState([]);
  const [monthSortOrder, setMonthSortOrder] = useState('desc');
  const [selectedSiswa, setSelectedSiswa] = useState(null);
  const [searchSiswa, setSearchSiswa] = useState('');
  const [studentPage, setStudentPage] = useState(1);
  const [nilaiList, setNilaiList] = useState([]);
  const [catatan, setCatatan] = useState('');
  const [saran, setSaran] = useState('');
  const [periode, setPeriode] = useState('');
  const [serverTime, setServerTime] = useState(null);
  const [loadingKelas, setLoadingKelas] = useState(true);
  const [loadingMonths, setLoadingMonths] = useState(false);
  const [loadingNilai, setLoadingNilai] = useState(false);
  const [loadingReport, setLoadingReport] = useState(false);
  const [loadingAI, setLoadingAI] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    let active = true;

    async function loadKelas() {
      setLoadingKelas(true);
      setError('');
      try {
        const serverTime = await getServerTime();
        setServerTime(serverTime);
        setPeriode(currentPeriod(serverTime));
        const firstPage = await getAllKelas({ page: 1, limit: 100 });
        if (!Array.isArray(firstPage?.data) || !firstPage.meta) {
          throw new Error('Format data kelas dari server tidak valid.');
        }
        const classes = [...firstPage.data];
        for (let page = 2; page <= firstPage.meta.total_pages; page += 1) {
          const result = await getAllKelas({ page, limit: 100 });
          if (!Array.isArray(result?.data)) {
            throw new Error('Format data kelas dari server tidak valid.');
          }
          classes.push(...result.data);
        }

        const [result, reportStudentIds] = await Promise.all([
          getAllUsers('siswa'),
          getStudentReportIds(),
        ]);
        if (!Array.isArray(result?.users) || !Array.isArray(reportStudentIds)) {
          throw new Error('Format data siswa dari server tidak valid.');
        }

        const kelasById = new Map(classes.map((kelas) => [kelas.id, { ...kelas, kelas_siswa: [] }]));
        const unassignedStudents = [];
        result.users.forEach((siswa) => {
          const memberships = siswa.kelasList?.length
            ? siswa.kelasList
            : siswa.kelas
              ? [siswa.kelas]
              : [];
          const studentEntry = { siswa_id: siswa.id, siswa_profile: { nama: siswa.nama } };

          if (memberships.length === 0) {
            unassignedStudents.push(studentEntry);
            return;
          }

          memberships.forEach((kelasSiswa) => {
            const kelas = kelasById.get(kelasSiswa.id);
            if (kelas) kelas.kelas_siswa.push(studentEntry);
            else unassignedStudents.push(studentEntry);
          });
        });

        const allClasses = [...kelasById.values()];
        if (unassignedStudents.length > 0) {
          allClasses.push({
            id: 'unassigned-students',
            nama_kelas: 'Siswa Belum Memiliki Kelas',
            jenjang: 'Belum ditentukan',
            kelas_siswa: unassignedStudents,
          });
        }

        if (active) {
          setKelasList(allClasses);
          setStudentReportIds(new Set(reportStudentIds));
        }
      } catch (requestError) {
        if (active) {
          setKelasList([]);
          setError(getErrorMessage(requestError, 'Gagal memuat data kelas.'));
        }
      } finally {
        if (active) setLoadingKelas(false);
      }
    }

    loadKelas();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedKelas || selectedKelas.id === 'unassigned-students') return undefined;
    let active = true;

    async function loadMonths() {
      setLoadingMonths(true);
      setError('');
      setMonthList([]);
      setPeriodReportIds(new Map());

      try {
        const sessions = await loadKelasSessions(selectedKelas.id);
        const periodsByKey = new Map();
        sessions.forEach((session) => {
          const period = getSessionPeriod(session.tanggal);
          if (period) periodsByKey.set(period.key, period);
        });

        const periods = [...periodsByKey.values()];
        const reports = await Promise.all(periods.map(async (period) => [
          period.label,
          await loadPeriodReportIds(period.label),
        ]));

        if (active) {
          setMonthList(periods);
          setPeriodReportIds(new Map(reports));
        }
      } catch (requestError) {
        if (active) {
          setMonthList([]);
          setError(getErrorMessage(requestError, 'Gagal memuat sesi pembelajaran.'));
        }
      } finally {
        if (active) setLoadingMonths(false);
      }
    }

    loadMonths();
    return () => {
      active = false;
    };
  }, [selectedKelas]);

  useEffect(() => {
    if (!selectedSiswa) return undefined;
    let active = true;

    async function loadNilai() {
      setLoadingNilai(true);
      setError('');
      try {
        const grades = await getStudentGrades(selectedSiswa.id, selectedMonth?.key);
        if (active) {
          setNilaiList([...grades].sort((a, b) => getGradeTimestamp(a) - getGradeTimestamp(b)));
        }
      } catch (requestError) {
        if (active) {
          setNilaiList([]);
          setError(getErrorMessage(requestError, 'Gagal memuat nilai siswa.'));
        }
      } finally {
        if (active) setLoadingNilai(false);
      }
    }

    loadNilai();
    return () => {
      active = false;
    };
  }, [selectedSiswa, selectedMonth]);

  useEffect(() => {
    if (!selectedSiswa) return undefined;
    if (!periode.trim()) return undefined;

    let active = true;
    const timeout = setTimeout(async () => {
      setError('');
      try {
        const report = await getStudentReport(selectedSiswa.id, periode.trim());
        if (active) {
          setCatatan(report?.catatan_wali_kelas || '');
          setSaran(report?.saran_pengembangan || '');
        }
      } catch (requestError) {
        if (active) setError(getErrorMessage(requestError, 'Gagal memuat laporan siswa.'));
      } finally {
        if (active) setLoadingReport(false);
      }
    }, 300);

    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [selectedSiswa, periode]);

  const openSiswa = (membership) => {
    setSelectedSiswa({
      id: membership.siswa_id,
      nama: membership.siswa_profile?.nama || 'Nama siswa tidak tersedia',
    });
    setNilaiList([]);
    setCatatan('');
    setSaran('');
    setPeriode(selectedMonth?.label || (serverTime ? currentPeriod(serverTime) : ''));
    setLoadingReport(true);
    setError('');
    setStatusMessage({ type: '', text: '' });
  };

  const handleGenerateAI = async () => {
    if (!hasAssignedClass) {
      setStatusMessage({
        type: 'error',
        text: 'Siswa belum terdaftar di kelas. Daftarkan siswa ke kelas terlebih dahulu.',
      });
      return;
    }
    if (!hasReportableGrades) {
      setStatusMessage({
        type: 'error',
        text: 'Siswa belum memiliki nilai dari tentor. Masukkan nilai terlebih dahulu.',
      });
      return;
    }

    setLoadingAI(true);
    setStatusMessage({ type: '', text: '' });
    try {
      const report = await generateStudentReport(selectedSiswa.id, {
        periode,
        periodeKey: selectedMonth?.key,
      });
      setCatatan(report.catatan_wali_kelas || '');
      setSaran(report.saran_pengembangan || '');
      setPeriode(report.periode || periode);
      setStatusMessage({
        type: 'success',
        text: 'Laporan berhasil digenerate. Periksa hasilnya, lalu simpan ke database.',
      });
    } catch (requestError) {
      setStatusMessage({
        type: 'error',
        text: getErrorMessage(requestError, 'Gagal men-generate laporan AI.'),
      });
    } finally {
      setLoadingAI(false);
    }
  };

  const handleSaveReport = async () => {
    if (!periode.trim()) {
      setStatusMessage({ type: 'error', text: 'Periode laporan wajib diisi.' });
      return;
    }
    if (!catatan.trim() && !saran.trim()) {
      setStatusMessage({ type: 'error', text: 'Isi catatan atau saran sebelum menyimpan laporan.' });
      return;
    }

    setSaving(true);
    setStatusMessage({ type: '', text: '' });
    try {
      await saveStudentReport({
        siswa_id: selectedSiswa.id,
        periode: periode.trim(),
        catatan_wali_kelas: catatan.trim(),
        saran_pengembangan: saran.trim(),
      });
      setStudentReportIds((current) => new Set(current).add(selectedSiswa.id));
      setPeriodReportIds((current) => {
        const next = new Map(current);
        const reportIds = new Set(next.get(periode.trim()) || []);
        reportIds.add(selectedSiswa.id);
        next.set(periode.trim(), reportIds);
        return next;
      });
      setStatusMessage({ type: 'success', text: 'Laporan berhasil disimpan atau diperbarui di database.' });
    } catch (requestError) {
      setStatusMessage({
        type: 'error',
        text: getErrorMessage(requestError, 'Gagal menyimpan laporan ke database.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const jenjangFilters = [
    { label: 'Semua Kelas', count: kelasList.length },
    { label: 'SD', count: kelasList.filter((kelas) => kelas.jenjang === 'SD').length },
    { label: 'SMP', count: kelasList.filter((kelas) => kelas.jenjang === 'SMP').length },
  ];
  const visibleKelasList = kelasList.filter((kelas) => (
    selectedJenjang === 'Semua Kelas' || kelas.jenjang === selectedJenjang
  ));
  const siswaKelas = selectedKelas?.kelas_siswa || [];
  const filteredSiswa = siswaKelas.filter((membership) => (
    (membership.siswa_profile?.nama || '').toLowerCase().includes(searchSiswa.trim().toLowerCase())
  ));
  const totalStudentPages = Math.ceil(filteredSiswa.length / LIMIT_SISWA);
  const paginatedSiswa = filteredSiswa.slice(
    (studentPage - 1) * LIMIT_SISWA,
    studentPage * LIMIT_SISWA,
  );
  const hasAssignedClass = selectedKelas?.id !== 'unassigned-students';
  const selectedPeriodReportIds = selectedMonth
    ? periodReportIds.get(selectedMonth.label) || new Set()
    : studentReportIds;
  const sortedMonthList = [...monthList].sort((left, right) => (
    monthSortOrder === 'desc'
      ? right.year - left.year || right.month - left.month
      : left.year - right.year || left.month - right.month
  ));
  const hasReportableGrades = nilaiList.some((grade) => (
    grade.nilai !== null
    && grade.nilai !== undefined
    && String(grade.nilai).trim() !== ''
    && Number.isFinite(Number(grade.nilai))
  ));

  const handleSearchSiswa = (value) => {
    setSearchSiswa(value);
    setStudentPage(1);
  };

  return (
    <DashboardLayout>
      {!selectedKelas ? (
        <>
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900">Nilai &amp; Report</h1>
            <p className="mt-1 text-gray-500">Pilih kelas untuk melihat daftar siswa dan laporan belajarnya.</p>
            <div className="mt-4 flex flex-wrap items-center gap-2" aria-label="Filter jenjang kelas">
              {jenjangFilters.map(({ label, count }) => {
                const isSelected = selectedJenjang === label;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setSelectedJenjang(label)}
                    aria-pressed={isSelected}
                    className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition ${
                      isSelected
                        ? 'border-blue-600 bg-blue-600 text-white shadow-sm'
                        : 'border-gray-200 bg-white text-gray-600 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700'
                    }`}
                  >
                    {label}
                    <span className={`rounded-full px-2 py-0.5 text-xs ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500'
                    }`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <div role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {loadingKelas ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white p-10 text-sm text-gray-500">
              <LoaderCircle className="h-5 w-5 animate-spin" /> Memuat data kelas...
            </div>
          ) : kelasList.length === 0 ? (
            <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500">
              Belum ada data kelas.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {visibleKelasList.length === 0 ? (
                <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500 md:col-span-2 lg:col-span-3">
                  Tidak ada kelas untuk jenjang {selectedJenjang}.
                </div>
              ) : visibleKelasList.map((kelas) => {
                const levelStyle = getClassCardStyle(kelas);
                const students = kelas.kelas_siswa || [];

                return (
                  <button
                    key={kelas.id}
                    type="button"
                    onClick={() => {
                      setSelectedMonth(null);
                      setSelectedKelas(kelas);
                    }}
                    className={`group rounded-2xl border border-gray-200 border-t-4 p-5 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-md ${levelStyle.card}`}
                  >
                    <div className="mb-3 flex items-start justify-between">
                      <span className={`flex h-12 w-12 items-center justify-center rounded-xl ${levelStyle.icon}`}>
                        <School className="h-6 w-6" />
                      </span>
                      <ChevronRight className="h-5 w-5 text-gray-400 transition group-hover:translate-x-1 group-hover:text-blue-600" />
                    </div>
                    <h2 className="text-lg font-bold text-gray-900">{kelas.nama_kelas}</h2>
                    <div className="mt-2 flex items-center justify-between gap-2 text-sm text-gray-500">
                      <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${levelStyle.icon}`}>
                        {kelas.jenjang}
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        <Users className="h-4 w-4" />
                        {students.length} siswa
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </>
      ) : !selectedSiswa ? (
        <>
          {!selectedMonth && selectedKelas.id !== 'unassigned-students' && (
            <button
              type="button"
              onClick={() => {
                setSelectedKelas(null);
              }}
              className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-gray-500 transition hover:text-blue-600"
            >
              <ArrowLeft className="h-4 w-4" /> Kembali ke Daftar Kelas
            </button>
          )}
          <div className="mb-6 flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
            <div>
              {selectedMonth && (
                <button
                  type="button"
                  onClick={() => setSelectedMonth(null)}
                  className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-gray-500 transition hover:text-blue-600"
                >
                  <ArrowLeft className="h-4 w-4" /> Kembali ke Daftar Bulan
                </button>
              )}
              <h1 className="text-2xl font-bold text-gray-900">
                {selectedMonth ? `${selectedKelas.nama_kelas} - ${selectedMonth.label}` : selectedKelas.nama_kelas}
              </h1>
              <p className="mt-1 text-gray-500">
                {selectedMonth
                  ? 'Pilih siswa yang terdaftar di sesi pembelajaran bulan ini.'
                  : 'Pilih bulan untuk melihat siswa dan status laporan belajarnya.'}
              </p>
            </div>
            {!selectedMonth && (
              <label className="flex items-center gap-2 text-sm font-medium text-gray-600">
                Urutkan bulan
                <select
                  value={monthSortOrder}
                  onChange={(event) => setMonthSortOrder(event.target.value)}
                  aria-label="Urutkan card bulan"
                  className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 outline-none transition focus:ring-2 focus:ring-blue-500"
                >
                  <option value="desc">Terbaru ke terlama</option>
                  <option value="asc">Terlama ke terbaru</option>
                </select>
              </label>
            )}
          </div>

          {error && (
            <div role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {selectedKelas.id === 'unassigned-students' || selectedMonth ? (
            siswaKelas.length === 0 ? (
            <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500">
              Belum ada siswa yang terdaftar {selectedMonth ? 'di kelas ini.' : 'di kelas ini.'}
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
              <div className="flex flex-col items-center justify-between gap-4 border-b border-gray-100 bg-gray-50 p-4 md:flex-row">
                <div className="relative w-full md:w-80">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={searchSiswa}
                    onChange={(event) => handleSearchSiswa(event.target.value)}
                    placeholder="Cari nama siswa..."
                    aria-label="Cari nama siswa"
                    className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-9 pr-4 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500">
                      <th className="border-b border-gray-200 p-4 font-semibold">Nama Siswa</th>
                      <th className="border-b border-gray-200 p-4 font-semibold">Laporan</th>
                      <th className="border-b border-gray-200 p-4 text-center font-semibold">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {searchSiswa.trim() && filteredSiswa.length === 0 ? (
                      <tr>
                        <td colSpan="3" className="p-8 text-center text-sm text-gray-500">
                          Siswa dengan nama tersebut tidak ditemukan di kelas ini.
                        </td>
                      </tr>
                    ) : paginatedSiswa.length === 0 ? (
                      <tr>
                        <td colSpan="3" className="p-8 text-center text-sm text-gray-500">
                          Belum ada siswa yang terdaftar di kelas ini.
                        </td>
                      </tr>
                    ) : paginatedSiswa.map((membership) => (
                      <tr key={membership.siswa_id} className="group transition hover:bg-gray-50">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                              {(membership.siswa_profile?.nama || '?').charAt(0)}
                            </span>
                            <span className="text-sm font-bold text-gray-800">
                              {membership.siswa_profile?.nama || 'Nama siswa tidak tersedia'}
                            </span>
                          </div>
                        </td>
                        <td className="p-4">
                          {(() => {
                            const hasReport = selectedPeriodReportIds.has(membership.siswa_id);
                            return (
                          <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                            hasReport
                              ? 'bg-green-50 text-green-700'
                              : 'bg-gray-100 text-gray-600'
                          }`}>
                            {hasReport ? 'Ada' : 'Belum ada'}
                          </span>
                            );
                          })()}
                        </td>
                        <td className="p-4 text-center">
                          <button
                            type="button"
                            onClick={() => openSiswa(membership)}
                            className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
                          >
                            Lihat Nilai <ChevronRight className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex items-center justify-between border-t border-gray-100 p-4 text-sm text-gray-500">
                <span>
                  {filteredSiswa.length === 0
                    ? 'Menampilkan 0 siswa'
                    : `Menampilkan ${(studentPage - 1) * LIMIT_SISWA + 1} - ${Math.min(studentPage * LIMIT_SISWA, filteredSiswa.length)} dari ${filteredSiswa.length} siswa`}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setStudentPage((currentPage) => currentPage - 1)}
                    disabled={studentPage <= 1}
                    className="rounded border border-gray-200 px-3 py-1 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Prev
                  </button>
                  <span className="px-3 py-1 font-semibold text-gray-700">
                    {totalStudentPages ? `${studentPage} / ${totalStudentPages}` : '0'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setStudentPage((currentPage) => currentPage + 1)}
                    disabled={totalStudentPages === 0 || studentPage >= totalStudentPages}
                    className="rounded border border-gray-200 px-3 py-1 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
            )
          ) : loadingMonths ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white p-10 text-sm text-gray-500">
              <LoaderCircle className="h-5 w-5 animate-spin" /> Memuat sesi pembelajaran...
            </div>
          ) : monthList.length === 0 ? (
            <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500">
              Belum ada sesi pembelajaran yang terdaftar untuk kelas ini.
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {sortedMonthList.map((month) => {
                const members = new Set(siswaKelas.map((membership) => membership.siswa_id));
                const reportIds = periodReportIds.get(month.label) || new Set();
                const totalStudents = members.size;
                const completedReports = [...members].filter((studentId) => reportIds.has(studentId)).length;
                const completion = totalStudents ? (completedReports / totalStudents) * 100 : 0;

                return (
                  <button
                    key={month.key}
                    type="button"
                    onClick={() => {
                      setStudentPage(1);
                      setSearchSiswa('');
                      setSelectedMonth(month);
                    }}
                    className="group rounded-2xl border border-gray-200 bg-white p-6 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
                  >
                    <div className="mb-5 flex items-start justify-between">
                      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                        <CalendarDays className="h-6 w-6" />
                      </span>
                      <ChevronRight className="h-5 w-5 text-gray-400 transition group-hover:translate-x-1 group-hover:text-blue-600" />
                    </div>
                    <h2 className="text-lg font-bold capitalize text-gray-900">{month.label}</h2>
                    <div className="mt-3 flex items-center justify-between text-sm text-gray-500">
                      <span className="flex items-center gap-1.5">
                        <ClipboardCheck className="h-4 w-4" /> Laporan digenerate
                      </span>
                      <span className="font-semibold text-gray-700">{completedReports}/{totalStudents}</span>
                    </div>
                    <div
                      className="mt-3 h-2 overflow-hidden rounded-full bg-gray-100"
                      role="progressbar"
                      aria-label={`Laporan ${month.label}`}
                      aria-valuemin={0}
                      aria-valuemax={totalStudents}
                      aria-valuenow={completedReports}
                    >
                      <div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${completion}%` }} />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <>
          <button
            type="button"
            onClick={() => {
              setSelectedSiswa(null);
              setStatusMessage({ type: '', text: '' });
              setError('');
            }}
            className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-gray-500 transition hover:text-blue-600"
          >
            <ArrowLeft className="h-4 w-4" /> Kembali ke Daftar Siswa
          </button>

          <div className="mb-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm md:flex-row md:items-center">
            <div className="flex items-center gap-5">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                <User className="h-8 w-8" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{selectedSiswa.nama}</h1>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-gray-500">
                  <span className="flex items-center gap-1">
                    <CheckCircle2 className="h-4 w-4 text-green-500" /> {selectedKelas.nama_kelas}
                  </span>
                  <span aria-hidden="true">•</span>
                  <span className="flex items-center gap-1.5">
                    Periode
                    <span className="font-medium text-gray-700">{periode || '-'}</span>
                  </span>
                </div>
              </div>
            </div>
            {/* <button
              type="button"
              className="flex items-center gap-2 rounded-xl bg-[#1E3A8A] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-900"
            >
              <Download className="h-4 w-4" /> Unduh Report
            </button> */}
          </div>

          {error && (
            <div role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="mb-6 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="flex items-center gap-2 border-b border-gray-100 p-4 text-lg font-bold text-gray-800">
              <CheckCircle2 className="h-5 w-5 text-blue-600" /> Detail Pertemuan &amp; Nilai
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500">
                    <th className="border-b border-gray-200 p-4 text-center font-semibold">Pertemuan Ke -</th>
                    <th className="border-b border-gray-200 p-4 font-semibold">Tanggal</th>
                    <th className="border-b border-gray-200 p-4 font-semibold">Sesi / Materi</th>
                    <th className="border-b border-gray-200 p-4 text-center font-semibold">Nilai</th>
                    <th className="border-b border-gray-200 p-4 font-semibold">Keterangan Tentor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {loadingNilai ? (
                    <tr><td colSpan="5" className="p-8 text-center text-sm text-gray-500">Memuat nilai siswa...</td></tr>
                  ) : nilaiList.length === 0 ? (
                    <tr><td colSpan="5" className="p-8 text-center text-sm text-gray-500">Belum ada nilai tersimpan untuk siswa ini.</td></tr>
                  ) : nilaiList.map((item, index) => {
                    const sesi = Array.isArray(item.sesi_pembelajaran)
                      ? item.sesi_pembelajaran[0]
                      : item.sesi_pembelajaran;
                    return (
                      <tr key={item.id} className="transition hover:bg-gray-50">
                        <td className="p-4 text-center text-sm font-medium text-gray-600">{index + 1}</td>
                        <td className="whitespace-nowrap p-4 text-sm text-gray-600">{formatDate(sesi?.tanggal || item.created_at)}</td>
                        <td className="p-4">
                          <p className="text-sm font-bold text-gray-800">{sesi?.mata_pelajaran || '-'}</p>
                          <p className="mt-0.5 text-xs text-gray-500">{sesi?.materi || '-'}</p>
                        </td>
                        <td className="p-4 text-center">
                          <span className={`inline-block rounded-lg px-3 py-1 text-sm font-bold ${
                            Number(item.nilai) >= 80
                              ? 'bg-green-100 text-green-700'
                              : 'bg-blue-100 text-blue-700'
                          }`}>{formatGradeValue(item)}</span>
                        </td>
                        <td className="max-w-xs p-4 text-sm italic text-gray-600">"{item.keterangan || '-'}"</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {statusMessage.text && (
            <div
              role={statusMessage.type === 'error' ? 'alert' : 'status'}
              className={`mb-6 flex items-center gap-3 rounded-xl border p-4 text-sm font-medium ${statusMessage.type === 'success'
                ? 'border-green-200 bg-green-50 text-green-800'
                : 'border-red-200 bg-red-50 text-red-800'
                }`}
            >
              {statusMessage.type === 'success'
                ? <Check className="h-5 w-5 shrink-0 text-green-600" />
                : <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />}
              <span>{statusMessage.text}</span>
            </div>
          )}

          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-bold text-gray-800">
                  <Edit3 className="h-5 w-5 text-gray-500" /> Catatan Perkembangan Siswa
                </h2>
                <p className="mt-0.5 text-xs text-gray-500">Laporan evaluasi dan saran perkembangan belajar siswa.</p>
              </div>
              <button
                type="button"
                onClick={handleGenerateAI}
                disabled={
                  loadingAI
                  || saving
                  || loadingReport
                  || loadingNilai
                  || !hasAssignedClass
                  || !hasReportableGrades
                }
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:from-amber-600 hover:to-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loadingAI
                  ? <><LoaderCircle className="h-4 w-4 animate-spin" /> Memproses laporan...</>
                  : <><Sparkles className="h-4 w-4" /> Generate Laporan AI</>}
              </button>
            </div>

            {!hasAssignedClass ? (
              <p role="alert" className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                Siswa belum terdaftar di kelas. Generate laporan tersedia setelah siswa didaftarkan.
              </p>
            ) : !loadingNilai && !hasReportableGrades && !error ? (
              <p role="alert" className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                Belum ada nilai dari tentor untuk siswa ini. Masukkan nilai terlebih dahulu sebelum generate laporan.
              </p>
            ) : null}

            <div className="space-y-4">
              <label className="block text-sm font-semibold text-gray-700">
                Catatan Wali Kelas
                <textarea
                  value={catatan}
                  onChange={(event) => setCatatan(event.target.value)}
                  disabled={loadingReport}
                  rows={4}
                  placeholder="Catatan evaluasi pencapaian belajar siswa..."
                  className={`mt-2 w-full rounded-xl border p-4 text-sm font-normal leading-relaxed outline-none transition-all ${
                    loadingReport ? 'cursor-wait opacity-60' : 'cursor-text'
                  } border-gray-200 bg-gray-50 text-gray-700 focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-500`}
                />
              </label>
              <label className="block text-sm font-semibold text-gray-700">
                Saran Pengembangan
                <textarea
                  value={saran}
                  onChange={(event) => setSaran(event.target.value)}
                  disabled={loadingReport}
                  rows={4}
                  placeholder="Saran dan fokus belajar untuk sesi berikutnya..."
                  className={`mt-2 w-full rounded-xl border p-4 text-sm font-normal leading-relaxed outline-none transition-all ${
                    loadingReport ? 'cursor-wait opacity-60' : 'cursor-text'
                  } border-gray-200 bg-gray-50 text-gray-700 focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-500`}
                />
              </label>
            </div>

            <div className="mt-4">
              <button
                type="button"
                onClick={handleSaveReport}
                disabled={saving || loadingAI || loadingReport || (!catatan.trim() && !saran.trim()) || !periode.trim()}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1E3A8A] py-2.5 text-sm font-semibold text-white transition hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving
                  ? <><LoaderCircle className="h-4 w-4 animate-spin" /> Menyimpan...</>
                  : <><Save className="h-4 w-4" /> Simpan ke Database</>}
              </button>
            </div>
          </div>

          <div className="mt-8 text-center text-xs text-gray-400">
            &copy; 2026 Pilar Cendekia Education Management System. All Rights Reserved.
          </div>
        </>
      )}
    </DashboardLayout>
  );
}
