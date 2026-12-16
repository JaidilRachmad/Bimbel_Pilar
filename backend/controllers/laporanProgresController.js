"use strict";
const LaporanProgresModel = require("../models/laporanProgresModel");
const aiReportService = require("../services/aiReportService");
const AppError = require("../utils/AppError");
const { asyncHandler, sendSuccess } = require("../utils/http");
const { validatePagination } = require("../utils/pagination");
const { pattern } = require("../utils/helper");

const ALLOWED_QUERY_KEYS = Object.freeze(["page", "limit", "siswa_id", "periode"]);

function validateId(params) {
    AppError.assertValid(pattern.uuid.test(params.id || "") ? [] : ["ID laporan progres tidak valid"]);
    return params.id;
}

function validateBody(body) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        throw AppError.badRequest("Validasi gagal", ["Body harus berupa objek JSON"]);
    }

    const errors = [];
    if (Object.keys(body).some((key) => !LaporanProgresModel.WRITABLE_FIELDS.includes(key))) {
        errors.push("Terdapat field yang tidak diizinkan"); 
    }

    if (!pattern.uuid.test(body.siswa_id || "")) {
        errors.push("siswa_id wajib diisi dan harus berformat UUID yang valid");
    }

    if (typeof body.periode !== "string" || body.periode.trim() === "") {
        errors.push("periode wajib diisi (misal: April 2026)");
    }

    for (const field of ["catatan_wali_kelas", "saran_pengembangan"]) {
        if (body[field] !== undefined && body[field] !== null && typeof body[field] !== "string") {
            errors.push(`${field} harus berupa teks`);
        }
    }

    if (
        (typeof body.catatan_wali_kelas !== "string" || body.catatan_wali_kelas.trim() === "")
        && (typeof body.saran_pengembangan !== "string" || body.saran_pengembangan.trim() === "")
    ) {
        errors.push("Catatan wali kelas atau saran pengembangan wajib diisi");
    }

    if (body.nilai_id !== undefined && body.nilai_id !== null && !pattern.uuid.test(body.nilai_id)) {
        errors.push("nilai_id harus berformat UUID yang valid");
    }

    AppError.assertValid(errors);
    return {
        siswa_id: body.siswa_id,
        periode: body.periode.trim(),
        catatan_wali_kelas: body.catatan_wali_kelas?.trim() || null,
        saran_pengembangan: body.saran_pengembangan?.trim() || null,
        nilai_id: body.nilai_id || null,
    };
}

function validateListQuery(query) {
    const errors = [];
    if (Object.keys(query).some((key) => !ALLOWED_QUERY_KEYS.includes(key))) {
        errors.push("Terdapat parameter query yang tidak diizinkan");
    }

    const pagination = validatePagination(query);
    errors.push(...pagination.errors);

    let siswa_id;
    if (query.siswa_id !== undefined) {
        if (!pattern.uuid.test(query.siswa_id)) errors.push("Filter siswa_id tidak valid");
        siswa_id = query.siswa_id;
    }

    let periode;
    if (query.periode !== undefined) {
        if (typeof query.periode !== "string" || query.periode.trim() === "") {
            errors.push("Filter periode tidak valid");
        } else {
            periode = query.periode.trim();
        }
    }

    AppError.assertValid(errors);
    return { page: pagination.page, limit: pagination.limit, siswa_id, periode };
}

const LaporanProgresController = {
    getAll: asyncHandler(async (req, res) => {
        const { items, meta } = await LaporanProgresModel.getPaginated(validateListQuery(req.query));
        return sendSuccess(res, "Daftar laporan progres berhasil dimuat", { data: items, meta });
    }),

    getReportStatuses: asyncHandler(async (req, res) => {
        const siswaIds = await LaporanProgresModel.getStudentIdsWithReports();
        return sendSuccess(res, "Status laporan siswa berhasil dimuat", { siswa_ids: siswaIds });
    }),

    getById: asyncHandler(async (req, res) => {
        const id = validateId(req.params);
        const data = await LaporanProgresModel.getById(id);
        return sendSuccess(res, "Detail laporan progres berhasil dimuat", data);
    }),

    getMyLaporan: asyncHandler(async (req, res) => {
        const siswaId = req.user.siswa_id || req.user.id;
        const data = await LaporanProgresModel.getBySiswaId(siswaId);
        return sendSuccess(res, "Daftar laporan progres siswa berhasil dimuat", data);
    }),

    downloadLaporan: asyncHandler(async (req, res) => {
        const id = validateId(req.params);
        const data = await LaporanProgresModel.getById(id);

        if (req.user.role === "siswa") {
            const siswaId = req.user.siswa_id || req.user.id;
            if (data.siswa_id !== siswaId) {
                throw AppError.forbidden("Anda tidak memiliki hak akses untuk mengunduh laporan ini");
            }
        }

        return sendSuccess(res, "Laporan siap diunduh", data);
    }),

    create: asyncHandler(async (req, res) => {
        const data = await LaporanProgresModel.create(validateBody(req.body));
        return sendSuccess(res, "Laporan progres berhasil disimpan atau diperbarui", data, 200);
    }),

    update: asyncHandler(async (req, res) => {
        const id = validateId(req.params);
        const data = await LaporanProgresModel.update(id, validateBody(req.body));
        return sendSuccess(res, "Laporan progres berhasil diperbarui", data, 200);
    }),

    remove: asyncHandler(async (req, res) => {
        await LaporanProgresModel.remove(validateId(req.params));
        return sendSuccess(res, "Laporan progres berhasil dihapus", null, 200);
    }),

    generateReport: asyncHandler(async (req, res) => {
        const siswaId = req.params.siswaId || req.params.id;
        if (!siswaId || !pattern.uuid.test(siswaId)) {
            throw AppError.badRequest("siswaId tidak valid atau harus berformat UUID.");
        }

        const requestedPeriode = typeof req.body?.periode === "string" && req.body.periode.trim() !== ""
            ? req.body.periode.trim()
            : null;
        const periodeKey = req.body?.periode_key;
        if (periodeKey !== undefined && (typeof periodeKey !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(periodeKey))) {
            throw AppError.badRequest("periode_key harus berformat YYYY-MM.");
        }

        const studentData = await LaporanProgresModel.getStudentWithAcademicData(siswaId, periodeKey);
        if (!studentData) {
            throw AppError.notFound("Data siswa tidak ditemukan.");
        }
        if (!studentData.kelas_id) {
            throw AppError.unprocessableEntity("Laporan belum dapat digenerate.", [
                "Siswa belum terdaftar di kelas. Daftarkan siswa ke kelas terlebih dahulu.",
            ]);
        }

        const grades = studentData.grades.filter((grade) => (
            grade.nilai !== null
            && grade.nilai !== undefined
            && String(grade.nilai).trim() !== ""
            && Number.isFinite(Number(grade.nilai))
        ));
        if (grades.length === 0) {
            throw AppError.unprocessableEntity("Laporan belum dapat digenerate.", [
                "Siswa belum memiliki nilai dari tentor. Masukkan nilai terlebih dahulu.",
            ]);
        }

        const currentPeriod = new Intl.DateTimeFormat("id-ID", {
            month: "long",
            year: "numeric",
            timeZone: "Asia/Jakarta",
        }).format(new Date());
        const periode = requestedPeriode || currentPeriod;

        const aiResult = await aiReportService.generateStudentProgressReport({
            student: studentData,
            grades,
            periode,
        });

        return sendSuccess(res, "Laporan berhasil digenerate oleh AI.", {
            periode,
            catatan_wali_kelas: aiResult.catatan_wali_kelas,
            saran_pengembangan: aiResult.saran_pengembangan,
            teks_laporan: aiResult.teks_lengkap,
        }, 200);
    }),
};

module.exports = LaporanProgresController;
