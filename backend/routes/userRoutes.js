"use strict";

require("dotenv").config();
const express = require("express");
const router = express.Router();
const userController = require("../controllers/userController");
const { authenticateToken, authorizeRoles } = require("../middleware/authMiddleware");
const ROLES = require("../utils/roles");

/**
 * @swagger
 * tags:
 *   - name: Pengguna
 *     description: Manajemen akun pengguna (khusus Admin)
 * /user:
 *   post:
 *     summary: Membuat akun siswa atau tentor
 *     tags: [Pengguna]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [role, nama, noTelp]
 *             properties:
 *               role: { type: string, enum: [siswa, tentor] }
 *               nama: { type: string }
 *               noTelp: { type: string }
 *               extraField: { type: string, description: Nama orang tua/wali untuk siswa }
 *               kelasId: { type: string, format: uuid, description: Wajib untuk siswa }
 *               tanggalMulaiBelajar: { type: string, format: date }
 *               paket: { type: string, enum: [Bulanan, Tahunan] }
 *               metodePembayaran: { type: string, enum: [Transfer, Cash] }
 *     responses:
 *       201: { description: Akun berhasil dibuat }
 *       400: { description: Data tidak valid }
 *       401: { description: Belum login }
 *       403: { description: Bukan admin }
 *   get:
 *     summary: Mendapatkan daftar pengguna
 *     tags: [Pengguna]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: role, schema: { type: string, enum: [admin, siswa, tentor] } }
 *     responses:
 *       200: { description: Daftar pengguna }
 *       401: { description: Belum login }
 *       403: { description: Bukan admin }
 * /user/{id}:
 *   parameters:
 *     - { in: path, name: id, required: true, schema: { type: string, format: uuid } }
 *   put:
 *     summary: Memperbarui profil pengguna
 *     tags: [Pengguna]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               nama: { type: string }
 *               noTelp: { type: string }
 *               extraField: { type: string }
 *               role: { type: string, enum: [admin, siswa, tentor] }
 *     responses:
 *       200: { description: Profil berhasil diperbarui }
 *       400: { description: Data tidak valid }
 *       401: { description: Belum login }
 *       403: { description: Bukan admin }
 *       404: { description: Pengguna tidak ditemukan }
 *   delete:
 *     summary: Menghapus akun pengguna
 *     tags: [Pengguna]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Akun berhasil dihapus }
 *       401: { description: Belum login }
 *       403: { description: Bukan admin }
 *       404: { description: Pengguna tidak ditemukan }
 * /user/{id}/token:
 *   put:
 *     summary: Membuat ulang token akses pengguna
 *     tags: [Pengguna]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string, format: uuid } }
 *     responses:
 *       200: { description: Token akses baru berhasil dibuat }
 *       401: { description: Belum login }
 *       403: { description: Bukan admin }
 *       404: { description: Pengguna tidak ditemukan }
 */
router.post("/", authenticateToken, authorizeRoles(ROLES.ADMIN), userController.createAccount);
router.get("/", authenticateToken, authorizeRoles(ROLES.ADMIN), userController.getAllUsers);
router.put("/:id", authenticateToken, authorizeRoles(ROLES.ADMIN), userController.updateUserData);
router.put("/:id/token", authenticateToken, authorizeRoles(ROLES.ADMIN), userController.updateAccessToken);
router.delete("/:id", authenticateToken, authorizeRoles(ROLES.ADMIN), userController.deleteUserAccount);

module.exports = router;