"use strict";
require("dotenv").config();
const express = require("express");
const router = express.Router();
const NilaiController = require("../controllers/nilaiController");
const { authenticateToken, authorizeRoles } = require("../middleware/authMiddleware");
const checkSpp = require("../middleware/checkSpp");
const ROLES = require("../utils/roles");

router.use(authenticateToken);

/**
 * @swagger
 * /nilai/me:
 *   get:
 *     summary: Siswa melihat nilai dan progres belajar miliknya sendiri
 *     tags: [Penilaian Siswa]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: OK }
 *       401: { description: Belum login }
 *       403: { description: Akses hanya untuk siswa }
 */
router.get("/me", authorizeRoles(ROLES.SISWA), checkSpp, NilaiController.getMyNilai);

/**
 * @swagger
 * /nilai/siswa/{siswaId}:
 *   get:
 *     summary: Mendapatkan nilai berdasarkan ID siswa (Admin)
 *     tags: [Penilaian Siswa]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: siswaId, required: true, schema: { type: string, format: uuid } }
 *     responses:
 *       200: { description: Daftar nilai siswa }
 *       401: { description: Belum login }
 *       403: { description: Akses hanya untuk admin }
 *       404: { description: Siswa tidak ditemukan }
 */
router.get("/siswa/:siswaId", authorizeRoles(ROLES.ADMIN), NilaiController.getBySiswaId);

/**
 * @swagger
 * /nilai:
 *   get:
 *     summary: Daftar nilai siswa (Tentor dan Admin)
 *     tags: [Penilaian Siswa]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Daftar nilai siswa }
 *       401: { description: Belum login }
 *       403: { description: Akses ditolak }
 *   post:
 *     summary: Membuat penilaian siswa (Tentor)
 *     tags: [Penilaian Siswa]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             additionalProperties: true
 *     responses:
 *       201: { description: Penilaian berhasil dibuat }
 *       400: { description: Data penilaian tidak valid }
 *       401: { description: Belum login }
 *       403: { description: Akses hanya untuk tentor }
 */
router.get("/", authorizeRoles(ROLES.TENTOR, ROLES.ADMIN), NilaiController.getAll);
router.post("/", authorizeRoles(ROLES.TENTOR), NilaiController.create);

/**
 * @swagger
 * /nilai/{id}:
 *   parameters:
 *     - { in: path, name: id, required: true, schema: { type: string, format: uuid } }
 *   get:
 *     summary: Detail penilaian siswa
 *     tags: [Penilaian Siswa]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Detail penilaian }
 *       401: { description: Belum login }
 *       403: { description: Akses ditolak }
 *       404: { description: Penilaian tidak ditemukan }
 *   put:
 *     summary: Memperbarui penilaian siswa (Tentor)
 *     tags: [Penilaian Siswa]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             additionalProperties: true
 *     responses:
 *       200: { description: Penilaian berhasil diperbarui }
 *       400: { description: Data penilaian tidak valid }
 *       401: { description: Belum login }
 *       403: { description: Akses hanya untuk tentor }
 *       404: { description: Penilaian tidak ditemukan }
 *   delete:
 *     summary: Menghapus penilaian siswa (Tentor)
 *     tags: [Penilaian Siswa]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Penilaian berhasil dihapus }
 *       401: { description: Belum login }
 *       403: { description: Akses hanya untuk tentor }
 *       404: { description: Penilaian tidak ditemukan }
 */
router.get("/:id", authorizeRoles(ROLES.TENTOR, ROLES.ADMIN), NilaiController.getById);
router.put("/:id", authorizeRoles(ROLES.TENTOR), NilaiController.update);
router.delete("/:id", authorizeRoles(ROLES.TENTOR), NilaiController.remove);

module.exports = router;