"use strict";

const TagihanSppModel = require("../models/sppModel");
const AppError = require("../utils/AppError");
const { asyncHandler, sendSuccess } = require("../utils/http");
const supabase = require("../config/supabaseClient");

// ======================= VALIDASI INPUT =======================

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ALLOWED_QUERY_KEYS = Object.freeze(["page", "limit", "status"]);

function assertValid(errors) {
    if (errors.length) throw AppError.badRequest("Validasi gagal", errors);
}

function parsePositiveInt(value, fallback) {
    if (value === undefined) return fallback;
    if (typeof value !== "string" || !/^\d+$/.test(value)) return NaN;
    return Number.parseInt(value, 10);
}

function validateId(params) {
    assertValid(UUID_PATTERN.test(params.id || "") ? [] : ["ID tagihan tidak valid"]);
    return params.id;
}

function validateBody(body) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        throw AppError.badRequest("Validasi gagal", ["Body harus berupa objek JSON"]);
    }

    const errors = [];
    if (Object.keys(body).some((key) => !TagihanSppModel.WRITABLE_FIELDS.includes(key))) {
        errors.push("Terdapat field yang tidak diizinkan"); // Cegah mass assignment
    }

    if (!UUID_PATTERN.test(body.siswa_id || "")) {
        errors.push("siswa_id wajib diisi dan harus berformat UUID yang valid");
    }

    let nominal = body.nominal;
    if (nominal === undefined || typeof nominal !== "number" || nominal <= 0) {
        errors.push("nominal wajib diisi dan harus berupa angka positif");
    }

    const statusList = ["Belum Bayar", "Lunas"];
    if (!statusList.includes(body.status)) {
        errors.push(`status wajib diisi salah satu dari: ${statusList.join(", ")}`);
    }

    const bulan = parsePositiveInt(String(body.bulan), NaN);
    if (!Number.isInteger(bulan) || bulan < 1 || bulan > 12) {
        errors.push("bulan wajib berupa angka 1 sampai 12");
    }

    const tahun = parsePositiveInt(String(body.tahun), NaN);
    if (!Number.isInteger(tahun) || tahun < 2000 || tahun > 2100) {
        errors.push("tahun wajib diisi dengan format angka tahun yang valid (misal: 2026)");
    }

    assertValid(errors);
    return {
        siswa_id: body.siswa_id,
        nominal,
        status: body.status,
        bulan,
        tahun,
        tanggal_jatuh_tempo: body.tanggal_jatuh_tempo || null,
        is_blocked: body.is_blocked 
    };
}

function validateListQuery(query) {
    const errors = [];
    if (Object.keys(query).some((key) => !ALLOWED_QUERY_KEYS.includes(key))) {
        errors.push("Terdapat parameter query yang tidak diizinkan");
    }

    const page = parsePositiveInt(query.page, 1);
    const limit = parsePositiveInt(query.limit, 10);
    if (!Number.isInteger(page) || page < 1) errors.push("page harus bilangan bulat >= 1");
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) errors.push("limit harus 1 sampai 100");

    let status;
    if (query.status !== undefined) {
        status = query.status.trim();
        if (!["Belum Bayar", "Lunas"].includes(status)) errors.push("Filter status tidak valid");
    }

    assertValid(errors);
    return { page, limit, status };
}

// ======================= HANDLER =======================

const TagihanSppController = {
    getAll: asyncHandler(async (req, res) => {
        const { items, meta } = await TagihanSppModel.getPaginated(validateListQuery(req.query));
        return sendSuccess(res, 200, { data: items, meta });
    }),

    getById: asyncHandler(async (req, res) => {
        const data = await TagihanSppModel.getById(validateId(req.params));
        return sendSuccess(res, 200, { data });
    }),

    getMyTagihan: asyncHandler(async (req, res) => {
        const siswaId = req.user.siswa_id || req.user.id;
        const data = await TagihanSppModel.getBySiswaId(siswaId);
        return sendSuccess(res, 200, { data });
    }),

    create: asyncHandler(async (req, res) => {
        const data = await TagihanSppModel.create(validateBody(req.body));
        return sendSuccess(res, 201, { message: "Tagihan SPP berhasil ditambahkan", data });
    }),

    update: asyncHandler(async (req, res) => {
        const id = validateId(req.params);
        const data = await TagihanSppModel.update(id, validateBody(req.body));
        return sendSuccess(res, 200, { message: "Tagihan SPP berhasil diperbarui", data });
    }),

    remove: asyncHandler(async (req, res) => {
        await TagihanSppModel.remove(validateId(req.params));
        return sendSuccess(res, 200, { message: "Tagihan SPP berhasil dihapus" });
    }),

    editTanggal: asyncHandler(async (req, res) => {
        const id = validateId(req.params); 
        const { tanggal_pembayaran, nominal } = req.body;

        if (!tanggal_pembayaran) {
            throw AppError.badRequest("Tanggal pembayaran wajib diisi");
        }

        if (nominal !== undefined && nominal !== null) {
            await TagihanSppModel.update(id, { nominal: Number(nominal) });
        }

        try {
            await TagihanSppModel.updateInvoiceDate(id, tanggal_pembayaran);
        } catch (error) {
            console.log(`Info: Gagal update tanggal invoice untuk ID ${id}. Kemungkinan invoice belum ada.`);
        }

        const updatedData = await TagihanSppModel.getById(id);

        return sendSuccess(res, 200, { 
            message: "Data tagihan berhasil diperbarui", 
            data: updatedData 
        });
    }),

    bayarTagihan: asyncHandler(async (req, res) => {
        const id = validateId(req.params); 
        const { tanggal_pembayaran, metode_pembayaran } = req.body;

        const tagihan = await TagihanSppModel.getById(id);
        if (!tagihan) throw AppError.notFound("Tagihan tidak ditemukan");

        const date = new Date();
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const nomor_invoice = `INV/${year}/${month}/${Date.now().toString().slice(-3)}`;

        const { data: invoice, error: errorInvoice } = await supabase
            .from('invoice_pembayaran')
            .insert({
                tagihan_id: id,
                nomor_invoice: nomor_invoice,
                tanggal_pembayaran: tanggal_pembayaran || new Date().toISOString().split('T')[0],
                total_pembayaran: tagihan.nominal,
                metode_pembayaran: metode_pembayaran || 'Transfer',
                keterangan: 'Pembayaran SPP'
            })
            .select()
            .single();

        if (errorInvoice) throw AppError.internal("Gagal membuat invoice");

        await TagihanSppModel.update(id, { status: 'Lunas', is_blocked: false });

        return sendSuccess(res, 200, { 
            message: "Pembayaran berhasil dikonfirmasi", 
            data: invoice 
        });
    }),


    bukaBlokir: asyncHandler(async (req, res) => {
        const id = validateId(req.params);
        const tagihan = await TagihanSppModel.getById(id);
        const today = new Date();
        const isCurrentMonth =
            Number(tagihan.bulan) === today.getMonth() + 1 &&
            Number(tagihan.tahun) === today.getFullYear();

        if (!isCurrentMonth) {
            throw AppError.badRequest("Hanya tagihan bulan berjalan yang dapat dibuka blokirnya.");
        }

        const data = await TagihanSppModel.bukaBlokir(id);
        
        if (!data) throw AppError.notFound("Tagihan tidak ditemukan");

        return sendSuccess(res, 200, { 
            message: "Blokir akses berhasil dibuka", 
            data 
        });
    }),
};

module.exports = TagihanSppController;