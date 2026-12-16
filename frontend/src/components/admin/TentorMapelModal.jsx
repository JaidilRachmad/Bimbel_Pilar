import { useMemo, useState } from 'react';
import { ChevronDown, LoaderCircle, X } from 'lucide-react';

export default function KelasMapelModal({
  tentor,
  mode = 'edit',
  loading = false,
  mapelList = [],
  kelasList = [],
  penugasan = [],
  onSave,
  onClose,
  submitting = false,
  error = '',
}) {
  const [openMapelId, setOpenMapelId] = useState(() => mapelList[0]?.id ?? null);

  const initialPilihan = useMemo(() => new Set(
    mode === 'create'
      ? []
      : penugasan
        .filter((p) => p.tentorId === tentor.id && p.mapelId && p.kelasId)
        .map((p) => `${p.mapelId}|${p.kelasId}`)
  ), [mode, penugasan, tentor.id]);

  const [pilihan, setPilihan] = useState(() => new Set(
    initialPilihan
  ));

  const dipegangLain = useMemo(() => {
    const map = new Map();
    penugasan
      .filter((p) => p.tentorId !== tentor.id)
      .forEach((p) => map.set(`${p.mapelId}|${p.kelasId}`, p.tentorNama));
    return map;
  }, [penugasan, tentor.id]);

  const hasChanges = pilihan.size !== initialPilihan.size
    || [...pilihan].some((key) => !initialPilihan.has(key));

  const toggle = (mapelId, kelasId) => {
    const key = `${mapelId}|${kelasId}`;
    setPilihan((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const jumlahPerMapel = (mapelId) =>
    kelasList.filter((k) => pilihan.has(`${mapelId}|${k.id}`)).length;

  const handleSave = () => {
    const assignments = [...pilihan].map((key) => {
      const [mapelId, kelasId] = key.split('|');
      return { mapelId, kelasId };
    });
    onSave(assignments);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="flex w-full max-w-md flex-col rounded-2xl bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-gray-100 p-5">
          <div>
            <h3 className="text-lg font-bold text-gray-900">
              {mode === 'create' ? 'Tambah Mapel & Kelas' : 'Edit Mapel & Kelas'}
            </h3>
            <p className="text-sm text-gray-500">{tentor.nama}</p>
          </div>
          <button onClick={onClose} className="rounded-md p-1 text-gray-400 hover:bg-gray-100" aria-label="Tutup">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[60vh] space-y-2 overflow-y-auto p-5">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-gray-500">
              <LoaderCircle className="h-4 w-4 animate-spin" /> Memuat data...
            </div>
          ) : mapelList.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500">Belum ada mata pelajaran.</p>
          ) : (
            mapelList.map((mapel) => {
              const isOpen = openMapelId === mapel.id;
              const jumlah = jumlahPerMapel(mapel.id);
              return (
                <div key={mapel.id} className="overflow-hidden rounded-xl border border-gray-200">
                  <button
                    type="button"
                    onClick={() => setOpenMapelId(isOpen ? null : mapel.id)}
                    className="flex w-full items-center justify-between px-4 py-3 hover:bg-gray-50"
                  >
                    <span className="text-sm font-semibold text-gray-800">{mapel.nama}</span>
                    <span className="flex items-center gap-2">
                      {jumlah > 0 && (
                        <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-800">
                          {jumlah} kelas
                        </span>
                      )}
                      <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                    </span>
                  </button>

                  {isOpen && (
                    <div className="grid grid-cols-2 gap-2 border-t border-gray-100 bg-gray-50 p-3">
                      {kelasList.length === 0 ? (
                        <p className="col-span-2 py-3 text-center text-sm text-gray-500">
                          Belum ada kelas.
                        </p>
                      ) : kelasList.map((kelas) => {
                        const key = `${mapel.id}|${kelas.id}`;
                        const milikLain = dipegangLain.get(key);
                        const checked = pilihan.has(key);
                        return (
                          <label
                            key={kelas.id}
                            className={`flex items-center gap-2 rounded-md border px-2.5 py-2 text-sm ${
                              milikLain
                                ? 'cursor-not-allowed border-gray-200 bg-gray-100 text-gray-400'
                                : checked
                                  ? 'cursor-pointer border-blue-200 bg-blue-50 text-blue-900'
                                  : 'cursor-pointer border-gray-200 bg-white text-gray-700'
                            }`}
                          >
                            <input
                              type="checkbox"
                              disabled={!!milikLain}
                              checked={checked}
                              onChange={() => toggle(mapel.id, kelas.id)}
                              className="h-4 w-4 rounded border-gray-300 text-blue-700"
                            />
                            <span>
                              {kelas.nama_kelas}
                              {milikLain && (
                                <span className="block text-[11px] text-amber-700">{milikLain}</span>
                              )}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {error && (
          <p role="alert" className="mx-5 mb-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
        )}

        <div className="flex justify-end gap-2 border-t border-gray-100 p-4">
          <button onClick={onClose} className="rounded-lg border border-gray-200 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50">
            Batal
          </button>
          <button
            onClick={handleSave}
            disabled={submitting || loading || !hasChanges}
            className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
          >
            {submitting ? 'Menyimpan...' : 'Simpan'}
          </button>
        </div>
      </div>
    </div>
  );
}