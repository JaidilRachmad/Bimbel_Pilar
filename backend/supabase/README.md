# Setup Database Supabase

Panduan ini digunakan untuk menyiapkan database Bimbel Pilar menggunakan Supabase pada lingkungan masing-masing anggota tim.

## 1. Membuat Akun Supabase

1. Buka [Supabase](https://supabase.com/).
2. Daftar akun atau login jika sudah memiliki akun.
3. Setelah berhasil masuk, buka Supabase Dashboard.

## 2. Membuat Project Supabase

1. Klik **New Project**.
2. Pilih Organization yang digunakan.
3. Masukkan nama project, misalnya `bimbel-pilar`.
4. Buat dan simpan Database Password.
5. Pilih region sesuai kebutuhan.
6. Klik **Create New Project**.
7. Tunggu hingga proses pembuatan project selesai.

Setiap anggota tim menggunakan project Supabase masing-masing.

## 3. Membuat Struktur Database

Struktur database Bimbel Pilar telah disediakan dalam repository GitLab pada file:

```text
backend/
└── supabase/
    └── migrations/
        └── 20261218081234_initial_schema.sql
```

Langkah menjalankannya:

1. Buka project Supabase yang sudah dibuat.
2. Pilih menu **SQL Editor**.
3. Klik **New Query**.
4. Buka file `20261218081234_initial_schema.sql` dari repository.
5. Salin seluruh isi file SQL.
6. Tempelkan ke SQL Editor.
7. Klik **Run** untuk menjalankan query.

Jika proses berhasil, struktur database akan terbentuk sesuai schema Bimbel Pilar.

## 4. Memeriksa Struktur Database

Setelah SQL berhasil dijalankan:

1. Buka menu **Table Editor**.
2. Pastikan tabel-tabel Bimbel Pilar sudah tersedia.
3. Periksa kolom, primary key, dan foreign key pada masing-masing tabel.

## 5. Membuat Akun Admin

Akun admin dibuat melalui Supabase Authentication.

1. Buka menu **Authentication**.
2. Pilih submenu **Users**.
3. Klik **Add User**.
4. Masukkan email dan password untuk akun admin.
5. Simpan akun yang telah dibuat.

Akun tersebut dapat digunakan untuk login ke aplikasi Bimbel Pilar sesuai mekanisme autentikasi yang telah diterapkan pada backend.

## 6. Konfigurasi Environment Backend

Setelah database selesai dibuat, konfigurasi environment backend menggunakan kredensial dari project Supabase masing-masing.

1. Buka **Project Settings** pada Supabase.
2. Cari informasi API dan database yang dibutuhkan.
3. Salin kredensial yang diperlukan sesuai variabel pada file `.env.example`.
4. Buat file `.env` pada direktori backend.
5. Sesuaikan nilai setiap variabel dengan konfigurasi project masing-masing.

Jangan membagikan atau mengunggah file `.env` ke repository GitLab.

## 7. Selesai

Setelah seluruh langkah berhasil dilakukan, database Supabase sudah siap digunakan untuk menjalankan aplikasi Bimbel Pilar.

**Catatan:**
- Setiap anggota tim menggunakan project Supabase masing-masing.
- Database dibuat berdasarkan file SQL yang tersedia di repository.
- Proses ini hanya membuat struktur database, bukan menyalin data dari database Supabase anggota tim lain.
- Akun admin dibuat secara terpisah melalui Supabase Authentication.
- Pastikan konfigurasi environment backend sudah sesuai dengan project Supabase masing-masing.