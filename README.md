# Bimbel Pilar — Sistem Informasi Administrasi & Pembelajaran

Sistem Informasi Administrasi dan Pembelajaran berbasis web untuk **Bimbel Pilar Cendekia**. Aplikasi ini dirancang untuk mengintegrasikan pengelolaan kelas, jadwal materi, penilaian, laporan perkembangan belajar siswa berbasis AI, serta administrasi pembayaran SPP dalam satu platform terpadu bagi **Admin**, **Tentor**, dan **Siswa**.

---

## Tentang Project

**Bimbel Pilar** memisahkan alur kerja ke dalam tiga peran (*role-based access control*):

1. **Admin**
   - Mengelola data pengguna (Siswa, Tentor, Admin) beserta pembuatan token login.
   - Mengelola data kelas, mata pelajaran tentor, dan penjadwalan materi.
   - Mengelola tagihan SPP, verifikasi/status pembayaran, serta rekapitulasi nilai dan laporan belajar.
2. **Tentor**
   - Melihat daftar kelas yang diampu dan detail sesi pembelajaran.
   - Mengelola jadwal & materi kelas serta menginput nilai dan catatan perkembangan siswa per sesi.
3. **Siswa**
   - Login menggunakan token akses yang diberikan admin.
   - Melihat jadwal/materi pembelajaran, laporan progres belajar, serta riwayat tagihan SPP dan E-Kwitansi.
   - Dilengkapi mekanisme *SPP Blocker* untuk membatasi akses halaman nilai/laporan apabila terdapat tagihan SPP yang belum diselesaikan sesuai kebijakan bimbel.

---

## Value & Manfaat Project

- **Efisiensi Administrasi Terpusat**: Menggantikan pencatatan manual untuk data siswa, tentor, kelas, jadwal materi, dan tagihan SPP dalam satu sistem terintegrasi.
- **Laporan Perkembangan Belajar Berbasis AI**: Memanfaatkan model AI (OpenAI SDK yang terhubung ke NVIDIA NIM API) untuk merangkum nilai dan catatan tentor menjadi narasi *catatan wali kelas* dan *saran pengembangan* yang konstruktif.
- **Transparansi Keuangan & SPP**: Pemantauan status tagihan SPP secara real-time, penerbitan E-Kwitansi digital, pengingat WhatsApp admin, serta kontrol akses otomatis (*SPP Blocker*).
- **Akses Mudah & Aman**: Autentikasi berbasis JWT dengan dukungan login email/password untuk Admin serta login berbasis token terenkripsi untuk Tentor dan Siswa.
- **Dokumentasi API Siap Pakai**: Backend dilengkapi **Swagger UI** (`/docs`) untuk memudahkan pengujian dan integrasi API.

---

## Bahasa Pemrograman & Tech Stack

### Bahasa Pemrograman
- **JavaScript (ES6+ / CommonJS & ESM)**: Bahasa utama pada backend (Node.js) dan frontend (React JSX).
- **HTML5 & CSS3**: Struktur halaman dan styling antarmuka.
- **PostgreSQL (via Supabase)**: Penyimpanan data relasional.

### Backend (`/backend`)
- **Runtime & Framework**: Node.js, Express 5 (`express`)
- **Database & Auth**: Supabase (`@supabase/supabase-js`), JSON Web Token (`jsonwebtoken`), `bcrypt`
- **AI Integration**: `openai` (terintegrasi dengan NVIDIA API endpoint)
- **API Documentation**: `swagger-jsdoc`, `swagger-ui-express`
- **Utilities**: `cors`, `dotenv`, `nodemon` (dev)

### Frontend (`/frontend`)
- **Library & Build Tool**: React 19, Vite 8, React Router DOM v7
- **Styling & Icons**: Tailwind CSS v4 (`@tailwindcss/vite`), PostCSS, Lucide React (`lucide-react`), React Icons (`react-icons`)
- **HTTP & Backend Client**: Axios (`axios`), `@supabase/supabase-js`
- **Linting**: ESLint 10 (`eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`)

---

## Struktur Direktori

```text
Bimbel_Pilar/
├── backend/                 # REST API server (Express.js)
│   ├── config/              # Konfigurasi koneksi (Supabase, dll.)
│   ├── controllers/         # Logika handler request/response
│   ├── middleware/          # Auth, role guard, dan error handler
│   ├── models/              # Query & interaksi data
│   ├── routes/              # Definisi endpoint API & anotasi Swagger
│   ├── services/            # Layanan token & AI report generator
│   ├── utils/               # Helper (AppError, format waktu Indonesia, dll.)
│   ├── index.js             # Entry point server Express
│   └── package.json
├── frontend/                # Aplikasi web client (React + Vite)
│   ├── public/              # Aset statis publik
│   ├── src/
│   │   ├── assets/          # Gambar & logo
│   │   ├── components/      # Komponen UI reusable (Admin, Siswa, Layout, dll.)
│   │   ├── config/          # Konfigurasi grade scale & Supabase client
│   │   ├── context/         # AuthContext
│   │   ├── layouts/         # DashboardLayout
│   │   ├── pages/           # Halaman Admin, Tentor, Siswa, Auth, Landing
│   │   ├── services/        # Service pemanggilan API (Axios)
│   │   ├── styles/          # CSS tambahan
│   │   └── utils/           # Helper & utilitas frontend
│   └── package.json
└── tests/                   # Direktori pengujian
```

---

## Prasyarat

Pastikan perangkat Anda sudah terpasang:
- **Node.js** (disarankan v18 atau v20+)
- **npm** (bawaan Node.js)
- Akun/Project **Supabase**
- API Key **NVIDIA NIM** (untuk fitur generate laporan progres AI)

---

## Cara Instalasi & Menjalankan Project

### 1. Clone Repository
```bash
git clone <url-repository-anda>
cd Bimbel_Pilar
```

### 2. Setup Backend
Masuk ke folder `backend` dan install dependensi:
```bash
cd backend
npm install
```

Buat file `.env` di dalam folder `backend/` dan sesuaikan variabel berikut:
```env
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
API_BASE_URL=http://localhost:5000/api

# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key

# Security & Auth
JWT_SECRET=your-jwt-secret
JWT_EXPIRES_IN=1d
TOKEN_ENCRYPTION_KEY=your-token-encryption-key
MAX_FAILED_ATTEMPTS=5
LOCKOUT_DURATION_MS=900000

# AI Report Generator (NVIDIA)
AI_PROVIDER=nvidia
NVIDIA_API_KEY=your-nvidia-api-key
NVIDIA_MODEL=meta/llama-3.1-70b-instruct
NVIDIA_BASE_URL=https://integrate.api.nvidia.com/v1
```

Jalankan server backend:
```bash
# Mode development (dengan nodemon)
npm run dev

# Mode production
npm start
```
Setelah berjalan, dokumentasi API Swagger dapat diakses melalui:
`http://localhost:<PORT>/docs`

---

### 3. Setup Frontend
Buka terminal baru, masuk ke folder `frontend`, lalu install dependensi:
```bash
cd frontend
npm install
```

Buat file `.env.local` di dalam folder `frontend/` dan isi variabel berikut:
```env
VITE_API_URL=http://localhost:5000/api
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
VITE_WHATSAPP_ADMIN=628xxxxxxxxxx
```

Jalankan aplikasi frontend:
```bash
# Mode development
npm run dev
```

Untuk build production dan cek lint:
```bash
# Build production (output ke folder dist/)
npm run build

# Preview hasil build
npm run preview

# Jalankan ESLint
npm run lint
```
