"use strict";

const supabase = require("../config/supabaseClient");
const AppError = require("../utils/AppError");

const TABLE = "kelas_tentor";
const COLUMNS = "id, kelas_id, tentor_id, mapel_id, created_at";
const WRITABLE_FIELDS = Object.freeze(["kelas_id", "tentor_id", "mapel_id"]);
const NOT_FOUND = "Relasi kelas dan tentor tidak ditemukan";

function pickWritable(input = {}) {
    const out = {};
    for (const key of WRITABLE_FIELDS) {
        if (input[key] !== undefined) out[key] = input[key];
    }
    if (Object.keys(out).length === 0) throw new Error("Tidak ada field yang boleh disimpan");
    return out;
}

class KelasTentorModel {
    static WRITABLE_FIELDS = WRITABLE_FIELDS;

    static async getPaginated({ page, limit, kelas_id, tentor_id, mapel_id }) {
        const offset = (page - 1) * limit;
        const { rows, total } = await KelasTentorModel.#selectPage({
            offset,
            limit,
            kelas_id,
            tentor_id,
            mapel_id
        });

        return {
            items: rows,
            meta: { page, limit, total, total_pages: Math.ceil(total / limit) }
        };
    }

    static async getByTentorId(tentorId) {
        const { data, error } = await supabase
            .from(TABLE)
            .select(`
                ${COLUMNS},
                mapel:mapel_id (id, nama),
                kelas:kelas_id (
                    id,
                    nama_kelas,
                    jenjang,
                    kelas_siswa (
                        id,
                        siswa_id,
                        siswa_profile:siswa_profile (id, nama)
                    )
                )
            `)
            .eq("tentor_id", tentorId)
            .order("created_at", { ascending: false });

        if (error) throw error;
        return data;
    }

    static async getMapelOptions() {
        const { data, error } = await supabase
            .from("mata_pelajaran")
            .select("id, nama")
            .order("nama", { ascending: true });

        if (error) throw error;
        return data;
    }

    static async getById(id) {
        const relation = await KelasTentorModel.#selectById(id);
        if (!relation) throw AppError.notFound(NOT_FOUND);
        return relation;
    }

    static async create(input) {
        const payload = pickWritable(input);
        if (payload.mapel_id === undefined) payload.mapel_id = null;
        await KelasTentorModel.#assertReferences(payload);
        await KelasTentorModel.#assertNotDuplicate(payload);
        return KelasTentorModel.#insert(payload);
    }

    static async update(id, input) {
        const current = await KelasTentorModel.#findRawById(id);
        if (!current) throw AppError.notFound(NOT_FOUND);

        const payload = pickWritable(input);
        const nextPayload = {
            kelas_id: payload.kelas_id ?? current.kelas_id,
            tentor_id: payload.tentor_id ?? current.tentor_id,
            mapel_id: payload.mapel_id === undefined ? current.mapel_id : payload.mapel_id
        };

        await KelasTentorModel.#assertReferences(nextPayload);
        await KelasTentorModel.#assertNotDuplicate(nextPayload, id);
        return KelasTentorModel.#updateById(id, payload);
    }

    static async remove(id) {
        const deleted = await KelasTentorModel.#deleteById(id);
        if (!deleted) throw AppError.notFound(NOT_FOUND);
    }

    static async #selectPage({ offset, limit, kelas_id, tentor_id, mapel_id }) {
        let query = supabase
            .from(TABLE)
            .select(`
                ${COLUMNS},
                kelas:kelas!kelas_tentor_kelas_id_fkey (id, nama_kelas, jenjang),
                tentor:tentor_profile!kelas_tentor_tentor_id_fkey (id, nama, no_telp, alamat),
                mapel:mata_pelajaran!kelas_tentor_mapel_id_fkey (id, nama)
            `, { count: "exact" });

        if (kelas_id) query = query.eq("kelas_id", kelas_id);
        if (tentor_id) query = query.eq("tentor_id", tentor_id);
        if (mapel_id) query = query.eq("mapel_id", mapel_id);

        const { data, error, count } = await query
            .order("created_at", { ascending: false })
            .order("id", { ascending: true })
            .range(offset, offset + limit - 1);

        if (error) throw error;
        return { rows: data, total: count ?? 0 };
    }

    static async #selectById(id) {
        const { data, error } = await supabase
            .from(TABLE)
            .select(`
                ${COLUMNS},
                kelas:kelas!kelas_tentor_kelas_id_fkey (id, nama_kelas, jenjang),
                tentor:tentor_profile!kelas_tentor_tentor_id_fkey (id, nama, no_telp, alamat),
                mapel:mata_pelajaran!kelas_tentor_mapel_id_fkey (id, nama)
            `)
            .eq("id", id)
            .maybeSingle();

        if (error) throw error;
        return data;
    }

    static async #findRawById(id) {
        const { data, error } = await supabase
            .from(TABLE)
            .select("id, kelas_id, tentor_id, mapel_id")
            .eq("id", id)
            .maybeSingle();

        if (error) throw error;
        return data;
    }

    static async #assertReferences({ kelas_id, tentor_id, mapel_id }) {
        const checks = [
            supabase.from("kelas").select("id").eq("id", kelas_id).maybeSingle(),
            supabase.from("tentor_profile").select("id").eq("id", tentor_id).maybeSingle()
        ];
        if (mapel_id) {
            checks.push(supabase.from("mata_pelajaran").select("id").eq("id", mapel_id).maybeSingle());
        }

        const results = await Promise.all(checks);
        const [kelasResult, tentorResult, mapelResult] = results;
        if (kelasResult.error) throw kelasResult.error;
        if (tentorResult.error) throw tentorResult.error;
        if (!kelasResult.data) throw AppError.notFound("Kelas yang dipilih tidak ditemukan");
        if (!tentorResult.data) throw AppError.notFound("Tentor yang dipilih tidak ditemukan");
        if (mapelResult?.error) throw mapelResult.error;
        if (mapel_id && !mapelResult?.data) throw AppError.notFound("Mata pelajaran yang dipilih tidak ditemukan");
    }

    static async #assertNotDuplicate({ kelas_id, tentor_id, mapel_id }, excludedId) {
        let query = supabase
            .from(TABLE)
            .select("id")
            .eq("kelas_id", kelas_id)
            .eq("tentor_id", tentor_id)
            .limit(1);

        query = mapel_id ? query.eq("mapel_id", mapel_id) : query.is("mapel_id", null);

        if (excludedId) query = query.neq("id", excludedId);

        const { data, error } = await query.maybeSingle();
        if (error) throw error;
        if (data) throw AppError.conflict("Penugasan tentor untuk kelas dan mata pelajaran tersebut sudah ada");
    }

    static async #insert(payload) {
        const { data, error } = await supabase
            .from(TABLE)
            .insert(payload)
            .select(COLUMNS)
            .single();

        if (error) throw error;
        return KelasTentorModel.#selectById(data.id);
    }

    static async #updateById(id, payload) {
        const { data, error } = await supabase
            .from(TABLE)
            .update(payload)
            .eq("id", id)
            .select(COLUMNS)
            .maybeSingle();

        if (error) throw error;
        if (!data) throw AppError.notFound(NOT_FOUND);
        return KelasTentorModel.#selectById(data.id);
    }

    static async #deleteById(id) {
        const { data, error } = await supabase
            .from(TABLE)
            .delete()
            .eq("id", id)
            .select("id")
            .maybeSingle();

        if (error) throw error;
        return data;
    }
}

module.exports = KelasTentorModel;
