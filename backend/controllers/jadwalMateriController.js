"use strict";

const JadwalMateriModel = require("../models/jadwalMateriModel");
const AppError = require("../utils/AppError");
const { asyncHandler, sendSuccess } = require("../utils/http");
const {
    DEFAULT_PAGE,
    DEFAULT_LIMIT,
    parsePositiveInt,
    validatePagination,
} = require("../utils/pagination");
const supabase = require("../config/supabaseClient");
const { pattern, isValidDate } = require("../utils/helper");

const ALLOWED_QUERY_KEYS = Object.freeze(["page", "limit", "kelas_id", "tentor_id"]);

function validateId(params) {
    AppError.assertValid(pattern.uuid.test(params.id || "") ? [] : ["ID jadwal materi tidak valid"]);
    return params.id;
}

function validateBody(body) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        throw AppError.badRequest("Validasi gagal", ["Body harus berupa objek JSON"]);
    }

    const errors = [];
    if (Object.keys(body).some((key) => !JadwalMateriModel.WRITABLE_FIELDS.includes(key))) {
        errors.push("Terdapat field yang tidak diizinkan");
    }

    if (!pattern.uuid.test(body.kelas_id || "")) {
        errors.push("kelas_id wajib diisi dan harus berformat UUID yang valid");
    }

    if (!pattern.uuid.test(body.tentor_id || "")) {
        errors.push("tentor_id wajib diisi dan harus berformat UUID yang valid");
    }

    if (!body.mata_pelajaran || typeof body.mata_pelajaran !== "string" || body.mata_pelajaran.trim() === "") {
        errors.push("mata_pelajaran wajib diisi dan harus berupa teks");
    }

    if (!isValidDate(body.tanggal || "")) {
        errors.push("Tanggal wajib diisi dengan tanggal valid berformat YYYY-MM-DD");
    }

    const hasValidStartTime = typeof body.jam_mulai === "string" && pattern.time.test(body.jam_mulai);
    const hasValidEndTime = typeof body.jam_selesai === "string" && pattern.time.test(body.jam_selesai);
    if (!hasValidStartTime) {
        errors.push("Jam mulai wajib diisi dengan waktu valid berformat HH:mm");
    }
    if (!hasValidEndTime) {
        errors.push("Jam selesai wajib diisi dengan waktu valid berformat HH:mm");
    }
    if (hasValidStartTime && hasValidEndTime && body.jam_selesai <= body.jam_mulai) {
        errors.push("Jam selesai harus setelah jam mulai");
    }

    AppError.assertValid(errors);
    return {
        kelas_id: body.kelas_id,
        tentor_id: body.tentor_id,
        mata_pelajaran: body.mata_pelajaran.trim(),
        materi: body.materi ? body.materi.trim() : null,
        tanggal: body.tanggal || null,
        jam_mulai: body.jam_mulai || null,
        jam_selesai: body.jam_selesai || null,
        link_materi: body.link_materi ? body.link_materi.trim() : null,
    };
}

function validateListQuery(query) {
    const errors = [];
    
    if (Object.keys(query).some((key) => !ALLOWED_QUERY_KEYS.includes(key))) {
        errors.push("Terdapat parameter query yang tidak diizinkan");
    }

    const pagination = validatePagination(query, { maxLimit: DEFAULT_LIMIT });
    errors.push(...pagination.errors);

    let kelas_id;
    if (query.kelas_id !== undefined) {
        if (!pattern.uuid.test(query.kelas_id)) errors.push("Filter kelas_id tidak valid");
        kelas_id = query.kelas_id;
    }

    let tentor_id;
    if (query.tentor_id !== undefined) {
        if (!pattern.uuid.test(query.tentor_id)) errors.push("Filter tentor_id tidak valid");
        tentor_id = query.tentor_id;
    }

    AppError.assertValid(errors);
    return { page: pagination.page, limit: pagination.limit, kelas_id, tentor_id };
}

const JadwalMateriController = {
    getAll: asyncHandler(async (req, res) => {
        const query = validateListQuery(req.query);
        if (req.user.role === "tentor" && query.tentor_id && query.tentor_id !== req.user.id) {
            throw AppError.forbidden("Anda hanya dapat melihat jadwal yang Anda ampu.");
        }
        const { items, meta } = await JadwalMateriModel.getPaginated({
            ...query,
            tentor_id: req.user.role === "tentor" ? req.user.id : query.tentor_id,
        });
        return sendSuccess(res, 200, { data: items, meta });
    }),

    getMyJadwalSiswa: asyncHandler(async (req, res) => {
        const siswaId = req.user.siswa_id || req.user.id;
        const page = parsePositiveInt(req.query.page, DEFAULT_PAGE);
        const limit = parsePositiveInt(req.query.limit, DEFAULT_LIMIT);

        const { items, meta } = await JadwalMateriModel.getPaginatedForSiswa(siswaId, { page, limit });
        return sendSuccess(res, 200, { data: items, meta });
    }),

    getById: asyncHandler(async (req, res) => {
        const data = await JadwalMateriModel.getByIdForTentor(validateId(req.params), req.user.id);
        return sendSuccess(res, 200, { data });
    }),

    downloadMateri: asyncHandler(async (req, res) => {
        const id = validateId(req.params);
        const data = await JadwalMateriModel.getById(id);

        if (req.user.role === "siswa") {
            const siswaId = req.user.siswa_id || req.user.id;
            const { data: checkKelas } = await supabase
                .from("kelas_siswa")
                .select("id")
                .eq("kelas_id", data.kelas_id)
                .eq("siswa_id", siswaId)
                .maybeSingle();

            if (!checkKelas) {
                throw AppError.forbidden("Anda tidak memiliki hak akses untuk mengunduh materi dari kelas ini");
            }
        }

        return sendSuccess(res, 200, { message: "Materi siap diunduh", link_materi: data.link_materi, data });
    }),

    create: asyncHandler(async (req, res) => {
        const body = validateBody(req.body);
        if (body.tentor_id !== req.user.id) {
            throw AppError.forbidden("Anda hanya dapat membuat jadwal untuk diri sendiri.");
        }
        const data = await JadwalMateriModel.create(body);
        return sendSuccess(res, 201, { message: "Jadwal dan materi belajar berhasil ditambahkan", data });
    }),

    update: asyncHandler(async (req, res) => {
        const id = validateId(req.params);
        const body = validateBody(req.body);
        if (body.tentor_id !== req.user.id) {
            throw AppError.forbidden("Anda hanya dapat memperbarui jadwal milik sendiri.");
        }
        const data = await JadwalMateriModel.update(id, body, req.user.id);
        return sendSuccess(res, 200, { message: "Jadwal dan materi belajar berhasil diperbarui", data });
    }),

    remove: asyncHandler(async (req, res) => {
        await JadwalMateriModel.remove(validateId(req.params), req.user.id);
        return sendSuccess(res, 200, { message: "Jadwal dan materi belajar berhasil dihapus" });
    }),
};

module.exports = JadwalMateriController;