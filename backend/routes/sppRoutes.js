"use strict";

require("dotenv").config();
const express = require("express");
const router = express.Router();
const TagihanSppController = require("../controllers/sppController");
const { authenticateToken, authorizeRoles } = require("../middleware/authMiddleware");
const ROLES = require("../utils/roles");

router.use(authenticateToken);

/**
 * @swagger
 * /tagihan-spp/me:
 *   get:
 *     summary: Siswa melihat tagihan dan riwayat SPP milik sendiri
 *     tags: [Tagihan SPP]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: OK }
 *       401: { description: Belum login }
 *       403: { description: Akses hanya untuk siswa }
 */
router.get("/me", authorizeRoles(ROLES.SISWA), TagihanSppController.getMyTagihan);

router.use(authorizeRoles(ROLES.ADMIN));
/**
 * @swagger
 * tags:
 *   - name: Tagihan SPP
 *     description: Manajemen tagihan dan pembayaran SPP (khusus Admin)
 * components:
 *   schemas:
 *     TagihanSppInput:
 *       type: object
 *       required: [siswa_id, nominal, status, bulan, tahun]
 *       additionalProperties: false
 *       properties:
 *         siswa_id: { type: string, format: uuid, example: "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11" }
 *         nominal: { type: number, example: 350000 }
 *         status: { type: string, enum: ["Belum Bayar", "Lunas"], example: "Belum Bayar" }
 *         bulan: { type: integer, minimum: 1, maximum: 12, example: 6 }
 *         tahun: { type: integer, example: 2026 }
 *         tanggal_jatuh_tempo: { type: string, format: date, example: "2026-06-10" }
 *         is_blocked: { type: boolean, example: false }
 */

/**
 * @swagger
 * /tagihan-spp:
 *   get:
 *     summary: Daftar tagihan SPP (dengan pagination)
 *     tags: [Tagihan SPP]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: page, schema: { type: integer, minimum: 1, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, minimum: 1, maximum: 100 } }
 *       - { in: query, name: status, schema: { type: string, enum: ["Belum Bayar", "Lunas"] } }
 *     responses:
 *       200: { description: OK }
 *       401: { description: Belum login }
 *       403: { description: Bukan admin }
 *   post:
 *     summary: Tambah tagihan SPP baru
 *     tags: [Tagihan SPP]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content: { application/json: { schema: { $ref: '#/components/schemas/TagihanSppInput' } } }
 *     responses:
 *       201: { description: Berhasil dibuat }
 *       400: { description: Validasi gagal }
 */
router.get("/", TagihanSppController.getAll);
router.post("/", TagihanSppController.create);

/**
 * @swagger
 * /tagihan-spp/{id}/bayar:
 *   put:
 *     summary: Konfirmasi pelunasan SPP dan generate E-Kwitansi (Admin)
 *     tags: [Tagihan SPP]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string, format: uuid } }
 *     requestBody:
 *       required: true
 *       content: 
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               metode_pembayaran: { type: string, example: "Transfer" }
 *     description: Tanggal pembayaran otomatis dicatat menggunakan waktu server Asia/Jakarta.
 *     responses:
 *       200: { description: Pembayaran berhasil dikonfirmasi }
 */
router.put("/:id/bayar", TagihanSppController.bayarTagihan);

/**
 * @swagger
 * /tagihan-spp/{id}/edit-tanggal:
 *   put:
 *     summary: Memperbarui tanggal pembayaran dan nominal tagihan (Admin)
 *     tags: [Tagihan SPP]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string, format: uuid } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [tanggal_pembayaran]
 *             properties:
 *               tanggal_pembayaran: { type: string, format: date, example: "2026-06-05" }
 *               nominal: { type: number, example: 350000 }
 *     responses:
 *       200: { description: Data tagihan berhasil diperbarui }
 *       400: { description: Tanggal pembayaran tidak valid }
 *       401: { description: Belum login }
 *       403: { description: Bukan admin }
 *       404: { description: Tagihan tidak ditemukan }
 */
router.put("/:id/edit-tanggal", TagihanSppController.editTanggal);

/**
 * @swagger
 * /tagihan-spp/{id}:
 *   parameters:
 *     - { in: path, name: id, required: true, schema: { type: string, format: uuid } }
 *   get:
 *     summary: Detail tagihan SPP berdasarkan ID
 *     tags: [Tagihan SPP]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: OK }
 *       404: { description: Tidak ditemukan }
 *   put:
 *     summary: Perbarui data tagihan SPP
 *     tags: [Tagihan SPP]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content: { application/json: { schema: { $ref: '#/components/schemas/TagihanSppInput' } } }
 *     responses:
 *       200: { description: Berhasil diperbarui }
 *       404: { description: Tidak ditemukan }
 *   delete:
 *     summary: Hapus tagihan SPP
 *     tags: [Tagihan SPP]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Berhasil dihapus }
 *       404: { description: Tidak ditemukan }
 */
router.get("/:id", TagihanSppController.getById);
router.put("/:id", TagihanSppController.update);
router.delete("/:id", TagihanSppController.remove);

/**
 * @swagger
 * /tagihan-spp/{id}/buka-blokir:
 *   put:
 *     summary: Membuka blokir akses siswa dari tagihan SPP (Admin)
 *     tags: [Tagihan SPP]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string, format: uuid } }
 *     responses:
 *       200: { description: Blokir akses berhasil dibuka }
 *       401: { description: Belum login }
 *       403: { description: Bukan admin }
 *       404: { description: Tagihan tidak ditemukan }
 */
router.put('/:id/buka-blokir', TagihanSppController.bukaBlokir);

module.exports = router;    