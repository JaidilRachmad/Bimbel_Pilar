"use strict";
const express = require("express");
const JadwalMateriController = require("../controllers/jadwalMateriController");
const { authenticateToken, authorizeRoles } = require("../middleware/authMiddleware");
const checkSpp = require("../middleware/checkSpp");
const ROLES = require("../utils/roles");

const router = express.Router();

router.use(authenticateToken);

/**
 * @swagger
 * /jadwal-materi/me:
 *   get:
 *     summary: Siswa melihat daftar sesi & materi belajar berdasarkan kelas yang diikutinya
 *     tags: [Jadwal & Materi]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Daftar jadwal dan materi siswa }
 *       401: { description: Belum login }
 *       403: { description: Akses hanya untuk siswa }
 */
router.get("/me", authorizeRoles(ROLES.SISWA), checkSpp, JadwalMateriController.getMyJadwalSiswa);

/**
 * @swagger
 * /jadwal-materi/{id}/download:
 *   get:
 *     summary: Siswa atau tentor mengunduh materi belajar dari sesi tertentu
 *     tags: [Jadwal & Materi]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string, format: uuid } }
 *     responses:
 *       200:
 *         description: File materi
 *         content:
 *           application/octet-stream:
 *             schema: { type: string, format: binary }
 *       401: { description: Belum login }
 *       403: { description: Akses ditolak }
 *       404: { description: Materi tidak ditemukan }
 */
router.get(
  "/:id/download",
  authorizeRoles(ROLES.TENTOR, ROLES.SISWA),
  checkSpp,
  JadwalMateriController.downloadMateri
);

/**
 * @swagger
 * /jadwal-materi:
 *   get:
 *     summary: Daftar seluruh sesi pembelajaran / jadwal materi (Akses tentor & Admin)
 *     tags: [Jadwal & Materi]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Daftar sesi pembelajaran }
 *       401: { description: Belum login }
 *       403: { description: Akses ditolak }
 *   post:
 *     summary: tentor membuat jadwal sesi dan upload materi belajar baru
 *     tags: [Jadwal & Materi]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             additionalProperties: true
 *     responses:
 *       201: { description: Jadwal berhasil dibuat }
 *       400: { description: Data jadwal tidak valid }
 *       401: { description: Belum login }
 *       403: { description: Akses hanya untuk tentor }
 */
router.get("/", authorizeRoles(ROLES.TENTOR, ROLES.ADMIN), JadwalMateriController.getAll);
router.post("/", authorizeRoles(ROLES.TENTOR), JadwalMateriController.create);

/**
 * @swagger
 * /jadwal-materi/{id}:
 *   parameters:
 *     - { in: path, name: id, required: true, schema: { type: string, format: uuid } }
 *   get:
 *     summary: Detail jadwal dan materi (Tentor)
 *     tags: [Jadwal & Materi]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Detail jadwal }
 *       401: { description: Belum login }
 *       403: { description: Akses hanya untuk tentor }
 *       404: { description: Jadwal tidak ditemukan }
 *   put:
 *     summary: Memperbarui jadwal dan materi (Tentor)
 *     tags: [Jadwal & Materi]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             additionalProperties: true
 *     responses:
 *       200: { description: Jadwal berhasil diperbarui }
 *       400: { description: Data jadwal tidak valid }
 *       401: { description: Belum login }
 *       403: { description: Akses hanya untuk tentor }
 *       404: { description: Jadwal tidak ditemukan }
 *   delete:
 *     summary: Menghapus jadwal dan materi (Tentor)
 *     tags: [Jadwal & Materi]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Jadwal berhasil dihapus }
 *       401: { description: Belum login }
 *       403: { description: Akses hanya untuk tentor }
 *       404: { description: Jadwal tidak ditemukan }
 */
router.get("/:id", authorizeRoles(ROLES.TENTOR), JadwalMateriController.getById);
router.put("/:id", authorizeRoles(ROLES.TENTOR), JadwalMateriController.update);
router.delete("/:id", authorizeRoles(ROLES.TENTOR), JadwalMateriController.remove);

module.exports = router;