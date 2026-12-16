"use strict";
const KelasModel = require("../models/kelasModel");
const AppError = require("../utils/AppError");
const { asyncHandler, sendSuccess } = require("../utils/http");
const { validatePagination } = require("../utils/pagination");
const {
    pattern,
    NAMA_KELAS_MAX,
    isValidDate,
} = require("../utils/helper");

// ======================= KONSTANTA LOKAL (Pengganti Config) =======================
const JENJANG_LIST = Object.freeze(["SD", "SMP"]);
const ALLOWED_QUERY_KEYS = Object.freeze(["page", "limit", "jenjang", "sort"]);
const HARGA_MIN = 1000;

// ======================= VALIDASI INPUT =======================
function normalizeJenjang(value) {
    return typeof value === "string" ? value.trim().toUpperCase() : "";
}
function validateId(params) {
    AppError.assertValid(pattern.uuid.test(params.id || "") ? [] : ["ID kelas tidak valid"]);
    return params.id;
}
function validateBody(body) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        throw AppError.badRequest("Validasi gagal", ["Body har us berupa objek JSON"]);
    }

    const errors = [];
    if (Object.keys(body).some((key) => !KelasModel.WRITABLE_FIELDS.includes(key))) {
        errors.push("Terdapat field yang tidak diizinkan"); 
    }

    let harga;
    if (body.harga === undefined || body.harga === null || body.harga === "") {
        errors.push("harga wajib diisi");
    } else {
        const n = typeof body.harga === "number" ? body.harga : Number(body.harga);
        if (!Number.isFinite(n) || !Number.isInteger(n)) {
            errors.push("harga harus berupa bilangan bulat");
        } else if (n < HARGA_MIN) {
            errors.push(`harga minimal Rp${HARGA_MIN.toLocaleString("id-ID")}`);
        } else {
            harga = n;
        }
    }

    let nama = "";
    if (typeof body.nama_kelas !== "string" || body.nama_kelas.trim() === "") {
        errors.push("nama_kelas wajib diisi");
    } else {
        nama = body.nama_kelas.trim().replace(/\s+/g, " ");
        if (nama.length > NAMA_KELAS_MAX) errors.push(`nama_kelas maksimal ${NAMA_KELAS_MAX} karakter`);
        if (!pattern.namaKelas.test(nama)) {
            errors.push("nama_kelas hanya boleh berisi huruf, angka, spasi, titik, tanda hubung, dan kurung");
        }
    }

    const jenjang = normalizeJenjang(body.jenjang);
    if (!JENJANG_LIST.includes(jenjang)) {
        errors.push(`jenjang wajib salah satu dari: ${JENJANG_LIST.join(", ")}`);
    }

    const periodeMulai = typeof body.periode_mulai === "string" ? body.periode_mulai.trim() : "";
    const periodeSelesai = typeof body.periode_selesai === "string" ? body.periode_selesai.trim() : "";
    if (!isValidDate(periodeMulai)) errors.push("periode_mulai wajib berupa tanggal valid berformat YYYY-MM-DD.");
    if (!isValidDate(periodeSelesai)) errors.push("periode_selesai wajib berupa tanggal valid berformat YYYY-MM-DD.");
    if (isValidDate(periodeMulai) && isValidDate(periodeSelesai) && periodeMulai > periodeSelesai) {
        errors.push("periode_selesai tidak boleh sebelum periode_mulai.");
    }

    AppError.assertValid(errors);
    return {
        nama_kelas: nama,
        jenjang,
        harga,
        periode_mulai: periodeMulai,
        periode_selesai: periodeSelesai,
    };
}
function validateListQuery(query) {
    const errors = [];

    if (Object.keys(query).some((key) => !ALLOWED_QUERY_KEYS.includes(key))) {
        errors.push("Terdapat parameter query yang tidak diizinkan");
    }

    const pagination = validatePagination(query);
    errors.push(...pagination.errors);

    let jenjang;
    if (query.jenjang !== undefined) {
        jenjang = normalizeJenjang(query.jenjang);
        if (!JENJANG_LIST.includes(jenjang)) errors.push("Filter jenjang tidak valid");
    }

    const sort = query.sort === undefined ? "asc" : String(query.sort).toLowerCase();
    if (!["asc", "desc"].includes(sort)) errors.push("sort harus asc atau desc");

    AppError.assertValid(errors);
    return { page: pagination.page, limit: pagination.limit, jenjang, sort };
}
// ======================= HANDLER =======================
const KelasController = {
    getAll: asyncHandler(async (req, res) => {
        const { items, meta } = await KelasModel.getPaginated(validateListQuery(req.query));
        return sendSuccess(res, 200, { data: items, meta });
    }),

    getById: asyncHandler(async (req, res) => {
        const data = await KelasModel.getById(validateId(req.params));
        return sendSuccess(res, 200, { data });
    }),

    create: asyncHandler(async (req, res) => {
        const data = await KelasModel.create(validateBody(req.body));
        return sendSuccess(res, 201, { message: "Kelas berhasil ditambahkan", data });
    }),

    update: asyncHandler(async (req, res) => {
        const id = validateId(req.params);
        const data = await KelasModel.update(id, validateBody(req.body));
        return sendSuccess(res, 200, { message: "Kelas berhasil diperbarui", data });
    }),

    remove: asyncHandler(async (req, res) => {
        await KelasModel.remove(validateId(req.params));
        return sendSuccess(res, 200, { message: "Kelas berhasil dihapus" });
    }),
};

module.exports = KelasController;