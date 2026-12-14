"use strict";
const express = require("express");
const LaporanProgresController = require("../controllers/laporanProgresController");
const { authenticateToken, authorizeRoles } = require("../middleware/authMiddleware");
const checkSpp = require("../middleware/checkSpp");
const ROLES = require("../utils/roles");

const router = express.Router();

router.use(authenticateToken);

/**
 * @swagger
 * /laporan/me:
 *   get:
 *     summary: Siswa melihat daftar laporan progres belajar miliknya sendiri
 *     tags: [Laporan Progres]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Daftar laporan milik siswa }
 *       401: { description: Belum login }
 *       403: { description: Akses hanya untuk siswa }
 */
router.get("/me", authorizeRoles(ROLES.SISWA), checkSpp, LaporanProgresController.getMyLaporan);

/**
 * @swagger
 * /laporan/generate/{siswaId}:
 *   post:
 *     summary: Generate laporan berdasarkan nilai dan catatan tentor milik siswa (Akses Admin)
 *     tags: [Laporan Progres]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: siswaId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               periode:
 *                 type: string
 *                 example: "April 2026"
 *               periode_key:
 *                 type: string
 *                 example: "2026-04"
 *     responses:
 *       200: { description: Laporan berhasil digenerate }
 *       400: { description: siswaId tidak valid }
 *       401: { description: Belum login }
 *       403: { description: Hanya admin yang dapat men-generate laporan }
 *       404: { description: Data siswa tidak ditemukan }
 *       500: { description: Error server atau layanan AI }
 */
router.post("/generate/:siswaId", authorizeRoles(ROLES.ADMIN), LaporanProgresController.generateReport);

/**
 * @swagger
 * /laporan/{id}/download:
 *   get:
 *     summary: Siswa atau Admin mengunduh dokumen laporan progres
 *     tags: [Laporan Progres]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string, format: uuid } }
 *     responses:
 *       200: { description: Dokumen laporan berhasil diunduh }
 *       401: { description: Belum login }
 *       403: { description: Akses ditolak }
 *       404: { description: Laporan tidak ditemukan }
 */
router.get(
  "/:id/download",
  authorizeRoles(ROLES.ADMIN, ROLES.SISWA),
  checkSpp,
  LaporanProgresController.downloadLaporan
);

/**
 * @swagger
 * /laporan/status:
 *   get:
 *     summary: Mendapatkan status laporan progres (Admin)
 *     tags: [Laporan Progres]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Daftar status laporan }
 *       401: { description: Belum login }
 *       403: { description: Akses hanya untuk admin }
 */
router.get("/status", authorizeRoles(ROLES.ADMIN), LaporanProgresController.getReportStatuses);

/**
 * @swagger
 * /laporan:
 *   get:
 *     summary: Daftar laporan progres dengan filter siswa atau periode (Akses Admin)
 *     tags: [Laporan Progres]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Daftar laporan progres }
 *       401: { description: Belum login }
 *       403: { description: Akses hanya untuk admin }
 * /laporan/tambah:
 *   post:
 *     summary: Membuat laporan progres (Admin)
 *     tags: [Laporan Progres]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             additionalProperties: true
 *     responses:
 *       201: { description: Laporan berhasil dibuat }
 *       400: { description: Data laporan tidak valid }
 *       401: { description: Belum login }
 *       403: { description: Akses hanya untuk admin }
 * /laporan/{id}:
 *   parameters:
 *     - { in: path, name: id, required: true, schema: { type: string, format: uuid } }
 *   get:
 *     summary: Detail laporan progres (Admin)
 *     tags: [Laporan Progres]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Detail laporan progres }
 *       401: { description: Belum login }
 *       403: { description: Akses hanya untuk admin }
 *       404: { description: Laporan tidak ditemukan }
 *   put:
 *     summary: Memperbarui laporan progres (Admin)
 *     tags: [Laporan Progres]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             additionalProperties: true
 *     responses:
 *       200: { description: Laporan berhasil diperbarui }
 *       400: { description: Data laporan tidak valid }
 *       401: { description: Belum login }
 *       403: { description: Akses hanya untuk admin }
 *       404: { description: Laporan tidak ditemukan }
 *   delete:
 *     summary: Menghapus laporan progres (Admin)
 *     tags: [Laporan Progres]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Laporan berhasil dihapus }
 *       401: { description: Belum login }
 *       403: { description: Akses hanya untuk admin }
 *       404: { description: Laporan tidak ditemukan }
 */
router.get("/", authorizeRoles(ROLES.ADMIN), LaporanProgresController.getAll);
router.post("/tambah", authorizeRoles(ROLES.ADMIN), LaporanProgresController.create);

router.get("/:id", authorizeRoles(ROLES.ADMIN), LaporanProgresController.getById);
router.put("/:id", authorizeRoles(ROLES.ADMIN), LaporanProgresController.update);
router.delete("/:id", authorizeRoles(ROLES.ADMIN), LaporanProgresController.remove);

module.exports = router;
