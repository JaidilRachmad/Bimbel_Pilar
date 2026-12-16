"use strict";

const KelasTentorModel = require("../models/kelasTentorModel");
const AppError = require("../utils/AppError");
const { asyncHandler, sendSuccess } = require("../utils/http");
const { validatePagination } = require("../utils/pagination");
const { pattern } = require("../utils/helper");

const ALLOWED_QUERY_KEYS = Object.freeze(["page", "limit", "kelas_id", "tentor_id", "mapel_id"]);

function validateId(params) {
    AppError.assertValid(pattern.uuid.test(params.id || "") ? [] : ["ID relasi tidak valid"]);
    return params.id;
}

function validateBody(body) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        throw AppError.badRequest("Validasi gagal", ["Body harus berupa objek JSON"]);
    }

    const errors = [];
    if (Object.keys(body).some((key) => !KelasTentorModel.WRITABLE_FIELDS.includes(key))) {
        errors.push("Terdapat field yang tidak diizinkan");
    }
    if (!pattern.uuid.test(body.kelas_id || "")) {
        errors.push("kelas_id wajib diisi dan harus berformat UUID yang valid");
    }
    if (!pattern.uuid.test(body.tentor_id || "")) {
        errors.push("tentor_id wajib diisi dan harus berformat UUID yang valid");
    }
    if (body.mapel_id !== undefined && body.mapel_id !== null && !pattern.uuid.test(body.mapel_id)) {
        errors.push("mapel_id harus berformat UUID yang valid atau null");
    }

    AppError.assertValid(errors);
    const result = { kelas_id: body.kelas_id, tentor_id: body.tentor_id };
    if (body.mapel_id !== undefined) result.mapel_id = body.mapel_id;
    return result;
}

function validateListQuery(query) {
    const errors = [];

    if (Object.keys(query).some((key) => !ALLOWED_QUERY_KEYS.includes(key))) {
        errors.push("Terdapat parameter query yang tidak diizinkan");
    }

    const pagination = validatePagination(query);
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

    let mapel_id;
    if (query.mapel_id !== undefined) {
        if (!pattern.uuid.test(query.mapel_id)) errors.push("Filter mapel_id tidak valid");
        mapel_id = query.mapel_id;
    }

    AppError.assertValid(errors);
    return { page: pagination.page, limit: pagination.limit, kelas_id, tentor_id, mapel_id };
}

const KelasTentorController = {
    getAll: asyncHandler(async (req, res) => {
        const { items, meta } = await KelasTentorModel.getPaginated(validateListQuery(req.query));
        return sendSuccess(res, 200, { data: items, meta });
    }),

    getMine: asyncHandler(async (req, res) => {
        const data = await KelasTentorModel.getByTentorId(req.user.id);
        return sendSuccess(res, 200, { data });
    }),

    getMapelOptions: asyncHandler(async (req, res) => {
        const data = await KelasTentorModel.getMapelOptions();
        return sendSuccess(res, 200, { data });
    }),

    getById: asyncHandler(async (req, res) => {
        const data = await KelasTentorModel.getById(validateId(req.params));
        return sendSuccess(res, 200, { data });
    }),

    create: asyncHandler(async (req, res) => {
        const data = await KelasTentorModel.create(validateBody(req.body));
        return sendSuccess(res, 201, { message: "Tentor berhasil ditugaskan ke kelas", data });
    }),

    update: asyncHandler(async (req, res) => {
        const id = validateId(req.params);
        const data = await KelasTentorModel.update(id, validateBody(req.body));
        return sendSuccess(res, 200, { message: "Penugasan tentor berhasil diperbarui", data });
    }),

    remove: asyncHandler(async (req, res) => {
        await KelasTentorModel.remove(validateId(req.params));
        return sendSuccess(res, 200, { message: "Tentor berhasil dikeluarkan dari kelas" });
    })
};

module.exports = KelasTentorController;
