
const express = require("express");

const router = express.Router();

const authController = require("../controllers/authController");
const {
  authenticateToken,
} = require("../middleware/authMiddleware");

/**
 * @swagger
 * tags:
 *   - name: Auth
 *     description: Login, profil pengguna aktif, dan logout
 * /auth/admin/login:
 *   post:
 *     summary: Login admin dengan email dan password
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string, format: email, example: admin@example.com }
 *               password: { type: string, format: password }
 *     responses:
 *       200: { description: Login berhasil dan JWT diterbitkan }
 *       400: { description: Email atau password tidak diisi }
 *       401: { description: Kredensial tidak valid }
 *       403: { description: Akun bukan admin }
 *       429: { description: Percobaan login dibatasi sementara }
 * /auth/token:
 *   post:
 *     summary: Login siswa atau tentor menggunakan token akses
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [token_akses]
 *             properties:
 *               token_akses: { type: string }
 *     responses:
 *       200: { description: Login berhasil dan JWT diterbitkan }
 *       400: { description: Token akses tidak diisi }
 *       401: { description: Token akses tidak valid }
 *       429: { description: Percobaan login dibatasi sementara }
 * /auth/me:
 *   get:
 *     summary: Mengambil profil pengguna yang sedang login
 *     tags: [Auth]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Profil pengguna }
 *       401: { description: Belum login }
 *       404: { description: Profil tidak ditemukan }
 * /auth/logout:
 *   post:
 *     summary: Logout dari sesi pengguna
 *     tags: [Auth]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Logout berhasil }
 *       401: { description: Belum login }
 */
router.post("/admin/login", authController.adminLogin);

router.post("/token", authController.tokenLogin);

router.get(
  "/me",
  authenticateToken,
  authController.getMe
);

router.post(
  "/logout",
  authenticateToken,
  authController.logout
);

module.exports = router;