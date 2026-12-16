import { useState } from 'react'
import { ArrowLeft, UserRoundPlus } from 'lucide-react'
import { capitalizeNameWords } from '../../utils/nameUtils'

const inputClass = 'mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100'

export default function AddTentorCard({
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
  })
  const validPhone = /^08\d{8,11}$/.test(form.noTelp)

  const hasChanges = mode === 'edit' && (
    form.nama.trim() !== (initialData?.nama ?? '').trim()
    || form.noTelp !== initialPhone
    || form.extraField.trim() !== (initialData?.extraField ?? '').trim()
  )

  const updateField = (event) => {
    const { name, value } = event.target
    if (name === 'noTelp') {
      const phone = value.replace(/\D/g, '').slice(0, 13)
      if (phone.length === 1 && phone !== '0') return
      if (phone.length > 1 && !phone.startsWith('08')) return
      setForm((current) => ({ ...current, noTelp: phone }))
      return
    }
    if (name === 'nama') {
      setForm((current) => ({ ...current, nama: capitalizeNameWords(value) }))
      return
    }
    setForm((current) => ({ ...current, [name]: value }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!validPhone) return
    onSubmit({
      role: 'tentor',
      nama: capitalizeNameWords(form.nama.trim()),
      noTelp: form.noTelp.trim(),
      extraField: form.extraField.trim(),
      _profileChanged: mode === 'create' || hasChanges,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm">
      {mode === 'create' && (
        <button type="button" onClick={onBack} className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-blue-700">
          <ArrowLeft className="h-4 w-4" /> Pilih jenis pengguna
        </button>
      )}
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
          <UserRoundPlus className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-gray-900">
            {mode === 'edit' ? 'Edit Data Guru / Tentor' : 'Tambah Guru / Tentor'}
          </h3>
          <p className="text-sm text-gray-500">
            {mode === 'edit' ? 'Perbarui profil tentor.' : 'Isi data dasar akun tentor.'}
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <label className="block text-sm font-medium text-gray-700">
          Nama lengkap
          <input name="nama" value={form.nama} onChange={updateField} required maxLength={100} autoComplete="name" className={inputClass} />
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
            className={inputClass}
          />
          {!validPhone && form.noTelp && (
            <span className="mt-1 block text-xs text-red-600">
              Nomor telepon harus diawali 08 dan terdiri dari 10–13 digit.
            </span>
          )}
        </label>
        <label className="block text-sm font-medium text-gray-700">
          Alamat
          <textarea name="extraField" value={form.extraField} onChange={updateField} required maxLength={500} rows={3} autoComplete="street-address" className={inputClass} />
        </label>
      </div>

      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <div className="mt-6 flex justify-end">
        <button
          type="submit"
          disabled={submitting || !validPhone || (mode === 'edit' && !hasChanges)}
          className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting
            ? (mode === 'edit' ? 'Menyimpan...' : 'Membuat akun...')
            : (mode === 'edit' ? 'Simpan perubahan' : 'Buat akun tentor')}
        </button>
      </div>
    </form>
  )
}