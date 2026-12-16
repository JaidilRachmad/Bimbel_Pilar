"use strict";

const supabase = require("../config/supabaseClient");
const AppError = require("../utils/AppError");
const { createPaginationMeta } = require("../utils/pagination");

const TABLE = "sesi_pembelajaran";
const TABLE_KELAS_SISWA = "kelas_siswa";
const COLUMNS = "id, kelas_id, tentor_id, mata_pelajaran, materi, tanggal, jam_mulai, jam_selesai, link_materi, created_at";
const NOT_FOUND = "Jadwal dan materi belajar tidak ditemukan";

const WRITABLE_FIELDS = Object.freeze([
    "kelas_id",
    "tentor_id",
    "mata_pelajaran",
    "materi",
    "tanggal",
    "jam_mulai",
    "jam_selesai",
    "link_materi"
]);

function pickWritable(input = {}) {
    const out = {};
    for (const key of WRITABLE_FIELDS) {
        if (input[key] !== undefined) out[key] = input[key];
    }
    if (Object.keys(out).length === 0) throw new Error("Tidak ada field yang boleh disimpan");
    return out;
}

class JadwalMateriModel {
    static WRITABLE_FIELDS = WRITABLE_FIELDS;

    static async getPaginated({ page, limit, kelas_id, tentor_id }) {
        const offset = (page - 1) * limit;
        const { rows, total } = await JadwalMateriModel.#selectPage({ offset, limit, kelas_id, tentor_id });
        return {
            items: rows,
            meta: createPaginationMeta(page, limit, total),
        };
    }

    static async getPaginatedForSiswa(siswaId, { page, limit }) {
        const offset = (page - 1) * limit;
        
        const { data: kelasSiswaList, error: errKelas } = await supabase
            .from(TABLE_KELAS_SISWA)
            .select("kelas_id")
            .eq("siswa_id", siswaId);

        if (errKelas) throw errKelas;
        const kelasIds = (kelasSiswaList || []).map(ks => ks.kelas_id);

        if (kelasIds.length === 0) {
            return { items: [], meta: createPaginationMeta(page, limit, 0) };
        }

        let query = supabase.from(TABLE).select(COLUMNS, { count: "exact" }).in("kelas_id", kelasIds);

        const { data, error, count } = await query
            .order("tanggal", { ascending: false })
            .order("jam_mulai", { ascending: true })
            .range(offset, offset + limit - 1);

        if (error) throw error;
        const total = count ?? 0;
        return {
            items: data,
            meta: createPaginationMeta(page, limit, total),
        };
    }

    static async getById(id) {
        const item = await JadwalMateriModel.#selectById(id);
        if (!item) throw AppError.notFound(NOT_FOUND);
        return item;
    }

    static async getByIdForTentor(id, tentorId) {
        const { data, error } = await supabase
            .from(TABLE)
            .select(COLUMNS)
            .eq("id", id)
            .eq("tentor_id", tentorId)
            .maybeSingle();
        if (error) throw error;
        if (!data) throw AppError.notFound(NOT_FOUND);
        return data;
    }

    static async create(input) {
        await JadwalMateriModel.#assertClassAssignment(input.kelas_id, input.tentor_id);
        await JadwalMateriModel.#assertNoScheduleConflict(input);
        return JadwalMateriModel.#insert(pickWritable(input));
    }

    static async update(id, input, tentorId) {
        await JadwalMateriModel.getByIdForTentor(id, tentorId);
        await JadwalMateriModel.#assertClassAssignment(input.kelas_id, tentorId);
        await JadwalMateriModel.#assertNoScheduleConflict(input, id);
        const item = await JadwalMateriModel.#updateById(id, pickWritable(input), tentorId);
        if (!item) throw AppError.notFound(NOT_FOUND);
        return item;
    }

    static async remove(id, tentorId) {
        const deleted = await JadwalMateriModel.#deleteById(id, tentorId);
        if (!deleted) throw AppError.notFound(NOT_FOUND);
    }

    static async #assertClassAssignment(kelasId, tentorId) {
        const { data, error } = await supabase
            .from("kelas_tentor")
            .select("id")
            .eq("kelas_id", kelasId)
            .eq("tentor_id", tentorId)
            .limit(1)
            .maybeSingle();
        if (error) throw error;
        if (!data) throw AppError.forbidden("Kelas ini tidak termasuk kelas yang Anda ampu.");
    }

    static async #assertNoScheduleConflict({ tentor_id, tanggal, jam_mulai, jam_selesai }, excludedSessionId) {
        let query = supabase
            .from(TABLE)
            .select("id")
            .eq("tentor_id", tentor_id)
            .eq("tanggal", tanggal)
            .lt("jam_mulai", jam_selesai)
            .gt("jam_selesai", jam_mulai);

        if (excludedSessionId) query = query.neq("id", excludedSessionId);

        const { data, error } = await query.limit(1).maybeSingle();
        if (error) throw error;
        if (data) {
            throw AppError.conflict(
                "Jadwal bentrok: Anda sudah memiliki sesi lain pada tanggal dan jam tersebut. Ubah tanggal atau jam sebelum menyimpan."
            );
        }
    }

    static async #selectPage({ offset, limit, kelas_id, tentor_id }) {
        let query = supabase.from(TABLE).select(COLUMNS, { count: "exact" });
        if (kelas_id) query = query.eq("kelas_id", kelas_id);
        if (tentor_id) query = query.eq("tentor_id", tentor_id);

        const { data, error, count } = await query
            .order("tanggal", { ascending: false })
            .order("jam_mulai", { ascending: true })
            .range(offset, offset + limit - 1);

        if (error) throw error;
        return { rows: data, total: count ?? 0 };
    }

    static async #selectById(id) {
        const { data, error } = await supabase.from(TABLE).select(COLUMNS).eq("id", id).maybeSingle();
        if (error) throw error;
        return data;
    }

    static async #insert(payload) {
        const { data, error } = await supabase.from(TABLE).insert(payload).select(COLUMNS).single();
        if (error) throw error;
        return data;
    }

    static async #updateById(id, payload, tentorId) {
        const { data, error } = await supabase.from(TABLE).update(payload)
            .eq("id", id)
            .eq("tentor_id", tentorId)
            .select(COLUMNS)
            .maybeSingle();
        if (error) throw error;
        return data;
    }

    static async #deleteById(id, tentorId) {
        const { data, error } = await supabase.from(TABLE).delete()
            .eq("id", id)
            .eq("tentor_id", tentorId)
            .select("id")
            .maybeSingle();
        if (error) throw error;
        return data;
    }
}

module.exports = JadwalMateriModel;