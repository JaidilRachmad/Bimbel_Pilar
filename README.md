<div align="center">
  <img src="frontend/src/assets/logo.png" alt="Logo Bimbel Pilar" width="140" />
  <h1>Bimbel Pilar — Sistem Informasi Administrasi & Pembelajaran</h1>
  <p>
    Platform manajemen administrasi, pembelajaran, penilaian berbasis AI, dan pembayaran SPP terpadu untuk <strong>Bimbel Pilar Cendekia</strong>.
  </p>
</div>

---

## Tentang Project

**Bimbel Pilar** adalah aplikasi web yang dirancang untuk mempermudah operasional bimbingan belajar dengan memisahkan alur kerja ke dalam tiga peran (*role-based access control*):

1. **Admin**
   - Mengelola data pengguna (Siswa, Tentor, Admin) beserta pembuatan token login.
   - Mengelola data kelas, mata pelajaran tentor, dan penjadwalan materi.
   - Mengelola tagihan SPP, status pembayaran, E-Kwitansi, serta rekapitulasi nilai dan laporan belajar.
2. **Tentor**
   - Melihat daftar kelas yang diampu dan detail sesi pembelajaran.
   - Mengelola jadwal & materi kelas serta menginput nilai dan catatan perkembangan siswa per sesi.
3. **Siswa**
   - Login menggunakan token akses yang diberikan admin.
   - Melihat jadwal/materi pembelajaran, laporan progres belajar, serta riwayat tagihan SPP dan E-Kwitansi.
   - Dilengkapi mekanisme *SPP Blocker* untuk membatasi akses halaman nilai/laporan apabila terdapat tagihan SPP yang belum diselesaikan.

---

## Bahasa Pemrograman & Tech Stack

### Bahasa Pemrograman
<p>
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript" />
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5" />
  <img src="https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white" alt="CSS3" />
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" />
</p>

### Backend
<p>
  <img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express.js" />
  <img src="https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase" />
  <img src="https://img.shields.io/badge/JWT-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white" alt="JWT" />
  <img src="https://img.shields.io/badge/Swagger-85EA2D?style=for-the-badge&logo=swagger&logoColor=black" alt="Swagger" />
  <img src="https://img.shields.io/badge/OpenAI_SDK-412991?style=for-the-badge&logo=openai&logoColor=white" alt="OpenAI SDK" />
</p>

### Frontend
<p>
  <img src="https://img.shields.io/badge/React_19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/React_Router-CA4245?style=for-the-badge&logo=reactrouter&logoColor=white" alt="React Router" />
  <img src="https://img.shields.io/badge/Axios-5A29E4?style=for-the-badge&logo=axios&logoColor=white" alt="Axios" />
  <img src="https://img.shields.io/badge/ESLint-4B32C3?style=for-the-badge&logo=eslint&logoColor=white" alt="ESLint" />
</p>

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
│   ├── supabase/            # Tutorial setup database Supabase
│   └── package.json
├── frontend/                # Aplikasi web client (React + Vite)
│   ├── public/              # Aset statis publik
│   ├── src/
│   │   ├── assets/          # Gambar & logo (logo.png, dll.)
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
git clone <https://github.com/JaidilRachmad/Bimbel_Pilar.git>
cd Bimbel_Pilar
```

### 2. Setup Backend
Masuk ke folder `backend` dan install dependensi:
```bash
cd backend
npm install
```

Buat file `.env` di dalam folder `backend/` mengacu pada contoh berikut (**`.env` example**):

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

Buat file `.env.local` di dalam folder `frontend/` mengacu pada contoh berikut (**`.env.local` example**):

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

### 4. Setup Database Supabase
Ikuti [tutorial setup database Supabase](./backend/supabase/readme.md2) untuk menyiapkan database project.