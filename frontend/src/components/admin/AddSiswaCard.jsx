import { useEffect, useState } from 'react'
import { ArrowLeft, UserRoundPlus } from 'lucide-react'
import { capitalizeNameWords } from '../../utils/nameUtils'

export default function AddSiswaCard({
  kelasList,
  kelasLoading,
  kelasError,
  initialData,
  mode = 'create',
  onSubmit,
  onBack,
  submitting,
  error,
}) {
  const initialPhone = String(initialData?.no_telp ?? '').replace(/\D/g, '').slice(0, 13)
  const [form, setForm] = useState({
    nama: initialData?.nama ?? '',
    noTelp: initialPhone,
    extraField: initialData?.extraField ?? '',
    kelasId: initialData?.kelas?.id ?? '',
    tanggalMulaiBelajar: initialData?.tanggal_mulai_belajar ?? '',
    paket: initialData?.paket ?? '',
    metodePembayaran: '',
  })
  const validPhone = /^08\d{8,11}$/.test(form.noTelp)
  const hasChanges = mode === 'edit' && (
    form.nama.trim() !== (initialData?.nama ?? '').trim()
    || form.noTelp !== initialPhone
    || form.extraField.trim() !== (initialData?.extraField ?? '').trim()
    || form.kelasId !== (initialData?.kelas?.id ?? '')
    || form.tanggalMulaiBelajar !== (initialData?.tanggal_mulai_belajar ?? '')
    || form.paket !== (initialData?.paket ?? '')
  )

  const selectedKelas = kelasList.find((kelas) => kelas.id === form.kelasId)
  useEffect(() => {
    if (mode === 'create' && selectedKelas?.periode_mulai && !form.tanggalMulaiBelajar) {
      setForm((current) => ({ ...current, tanggalMulaiBelajar: selectedKelas.periode_mulai }))
    }
  }, [mode, selectedKelas, form.tanggalMulaiBelajar])

  const updateField = (event) => {
    const { name, value } = event.target
    if (name === 'noTelp') {
      const phone = value.replace(/\D/g, '').slice(0, 13)
      if (phone && !/^0(?:8\d*)?$/.test(phone)) return
      setForm((current) => ({ ...current, noTelp: phone }))
      return
    }
    if (name === 'nama' || name === 'extraField') {
      setForm((current) => ({ ...current, [name]: capitalizeNameWords(value) }))
      return
    }
    setForm((current) => ({ ...current, [name]: value }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!validPhone) return

    const profileChanged = mode === 'create' || (
      form.nama.trim() !== (initialData?.nama ?? '').trim()
      || form.noTelp !== initialPhone
      || form.extraField.trim() !== (initialData?.extraField ?? '').trim()
    )
    const kelasChanged = mode === 'create'
      || form.kelasId !== (initialData?.kelas?.id ?? '')

    onSubmit({
      role: 'siswa',
      nama: capitalizeNameWords(form.nama.trim()),
      noTelp: form.noTelp.trim(),
      extraField: capitalizeNameWords(form.extraField.trim()),
      kelasId: form.kelasId,
      tanggalMulaiBelajar: form.tanggalMulaiBelajar,
      paket: form.paket,
      metodePembayaran: form.paket === 'Tahunan' ? form.metodePembayaran : '',
      _profileChanged: profileChanged,
      _kelasChanged: kelasChanged,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border border-orange-100 bg-white p-6 shadow-sm">
      {mode === 'create' && (
        <button type="button" onClick={onBack} className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-orange-700">
          <ArrowLeft className="h-4 w-4" /> Pilih jenis pengguna
        </button>
      )}
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-orange-700">
          <UserRoundPlus className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-gray-900">{mode === 'edit' ? 'Edit Data Siswa' : 'Tambah Siswa'}</h3>
          <p className="text-sm text-gray-500">{mode === 'edit' ? 'Perbarui data profil siswa.' : 'Isi data siswa dan pilih kelas yang tersedia.'}</p>
        </div>
      </div>

      <div className="space-y-4">
        <label className="block text-sm font-medium text-gray-700">
          Nama lengkap
          <input name="nama" value={form.nama} onChange={updateField} required maxLength={100} autoComplete="name" className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" />
        </label>
        <label className="block text-sm font-medium text-gray-700">
          Nomor telepon
          <input
            name="noTelp"
            value={form.noTelp}
            onChange={updateField}
            required
            maxLength={13}
            pattern="08[0-9]{8,11}"
            title="Nomor telepon harus diawali 08 dan terdiri dari 10–13 digit."
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
          />
          {!validPhone && form.noTelp && (
            <span className="mt-1 block text-xs text-red-600">
              Nomor telepon harus diawali 08 dan terdiri dari 10–13 digit.
            </span>
          )}
        </label>
        <label className="block text-sm font-medium text-gray-700">
          Nama orang tua / wali
          <input name="extraField" value={form.extraField} onChange={updateField} required maxLength={100} autoComplete="name" className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" />
        </label>
        <label className="block text-sm font-medium text-gray-700">
          Kelas
          <select
            name="kelasId"
            value={form.kelasId}
            onChange={updateField}
            required
            disabled={kelasLoading || kelasList.length === 0}
            className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100 disabled:bg-gray-100"
          >
            <option value="">{kelasLoading ? 'Memuat kelas...' : 'Pilih kelas'}</option>
            {kelasList.map((kelas) => (
              <option key={kelas.id} value={kelas.id}>
                {kelas.nama_kelas} ({kelas.jenjang})
              </option>
            ))}
          </select>
        </label>
        {mode === 'create' && <fieldset className="grid gap-4 rounded-xl border border-gray-200 p-4 sm:grid-cols-2">
          <legend className="px-1 text-sm font-semibold text-gray-700">Paket belajar</legend>
          <label className="block text-sm font-medium text-gray-700">
            Paket
            <select name="paket" value={form.paket} onChange={updateField} required className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100">
              <option value="">Pilih paket</option>
              <option value="Bulanan">Bulanan</option>
              <option value="Tahunan">Tahunan</option>
            </select>
          </label>
          {form.paket === 'Tahunan' && (
            <label className="block text-sm font-medium text-gray-700 sm:col-span-2">
              Metode pembayaran
              <select name="metodePembayaran" value={form.metodePembayaran} onChange={updateField} required className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100">
                <option value="">Pilih metode</option>
                <option value="Transfer">Transfer</option>
                <option value="Cash">Cash</option>
              </select>
            </label>
          )}
          {selectedKelas && (
            <p className="text-xs text-gray-500 sm:col-span-2">
              Harga kelas: Rp {Number(selectedKelas.harga || 0).toLocaleString('id-ID')} per bulan.
            </p>
          )}
        </fieldset>}
      </div>

      {kelasError && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{kelasError}</p>}
      {!kelasLoading && !kelasError && kelasList.length === 0 && (
        <p role="alert" className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">Belum ada kelas yang tersedia. Tambahkan kelas terlebih dahulu.</p>
      )}
      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <div className="mt-6 flex justify-end">
        <button type="submit" disabled={submitting || !validPhone || (mode === 'edit' ? !hasChanges : (kelasLoading || kelasList.length === 0 || Boolean(kelasError) || !form.tanggalMulaiBelajar || !form.paket || (form.paket === 'Tahunan' && !form.metodePembayaran)))} className="rounded-lg bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60">
          {submitting ? (mode === 'edit' ? 'Menyimpan...' : 'Membuat akun...') : (mode === 'edit' ? 'Simpan perubahan' : 'Buat akun siswa')}
        </button>
      </div>
    </form>
  )
}
