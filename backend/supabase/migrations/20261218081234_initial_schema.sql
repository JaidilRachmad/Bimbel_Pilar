
-- WARNING: This schema is for context only and is not meant to be run.
-- Table order and constraints may not be valid for execution.
--
-- Bimbel Pilar - Initial Database Schema
-- Migration: 20261218000000_initial_schema.sql

-- =========================================
-- 1. CUSTOM ENUM TYPES
-- =========================================

CREATE TYPE public.paket_spp AS ENUM (
    'Bulanan',
    'Tahunan'
);

CREATE TYPE public.status_spp AS ENUM (
    'Belum Bayar',
    'Lunas'
);

CREATE TYPE public.tipe_nilai AS ENUM (
    'huruf',
    'angka'
);

CREATE TYPE public.user_role AS ENUM (
    'admin',
    'tentor',
    'siswa'
);


-- =========================================
-- 2. MASTER TABLES
-- =========================================

CREATE TABLE public.profiles (
    id uuid NOT NULL,
    role public.user_role NOT NULL DEFAULT 'siswa',
    token_akses text NOT NULL DEFAULT '' UNIQUE,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now(),
    CONSTRAINT profiles_pkey PRIMARY KEY (id)
);

CREATE TABLE public.kelas (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    nama_kelas varchar NOT NULL,
    jenjang varchar NOT NULL,
    created_at timestamptz DEFAULT now(),
    harga numeric,
    periode_mulai date,
    periode_selesai date,
    CONSTRAINT kelas_pkey PRIMARY KEY (id)
);

CREATE TABLE public.mata_pelajaran (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    nama varchar NOT NULL UNIQUE,
    CONSTRAINT mata_pelajaran_pkey PRIMARY KEY (id)
);


-- =========================================
-- 3. USER PROFILE TABLES
-- =========================================

CREATE TABLE public.tentor_profile (
    no_telp varchar UNIQUE,
    alamat varchar,
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    nama varchar,
    CONSTRAINT tentor_profile_pkey PRIMARY KEY (id),
    CONSTRAINT tentor_profile_id_fkey
        FOREIGN KEY (id) REFERENCES public.profiles(id)
);

CREATE TABLE public.siswa_profile (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    nama_wali varchar,
    no_telp varchar,
    nama varchar,
    CONSTRAINT siswa_profile_pkey PRIMARY KEY (id),
    CONSTRAINT siswa_profile_id_fkey
        FOREIGN KEY (id) REFERENCES public.profiles(id)
);


-- =========================================
-- 4. LEARNING TABLES
-- =========================================

CREATE TABLE public.sesi_pembelajaran (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    kelas_id uuid NOT NULL,
    tentor_id uuid NOT NULL,
    mata_pelajaran varchar NOT NULL,
    materi text NOT NULL,
    tanggal date NOT NULL,
    jam_mulai time without time zone,
    jam_selesai time without time zone,
    link_materi text,
    created_at timestamptz DEFAULT now(),
    CONSTRAINT sesi_pembelajaran_pkey PRIMARY KEY (id),
    CONSTRAINT sesi_pembelajaran_kelas_id_fkey
        FOREIGN KEY (kelas_id) REFERENCES public.kelas(id),
    CONSTRAINT sesi_pembelajaran_tentor_id_fkey
        FOREIGN KEY (tentor_id) REFERENCES public.tentor_profile(id)
);

CREATE TABLE public.kelas_siswa (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    kelas_id uuid NOT NULL,
    siswa_id uuid,
    created_at timestamptz DEFAULT now(),
    tanggal_mulai_belajar date,
    paket public.paket_spp,
    CONSTRAINT kelas_siswa_pkey PRIMARY KEY (id),
    CONSTRAINT kelas_siswa_kelas_id_fkey
        FOREIGN KEY (kelas_id) REFERENCES public.kelas(id),
    CONSTRAINT kelas_siswa_siswa_id_fkey
        FOREIGN KEY (siswa_id) REFERENCES public.siswa_profile(id)
);

CREATE TABLE public.penilaian_siswa (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    sesi_id uuid NOT NULL,
    siswa_id uuid NOT NULL,
    nilai real NOT NULL,
    keterangan text,
    created_at timestamptz DEFAULT now(),
    tipe_nilai public.tipe_nilai,
    CONSTRAINT penilaian_siswa_pkey PRIMARY KEY (id),
    CONSTRAINT penilaian_siswa_sesi_id_fkey
        FOREIGN KEY (sesi_id) REFERENCES public.sesi_pembelajaran(id),
    CONSTRAINT penilaian_siswa_siswa_id_fkey
        FOREIGN KEY (siswa_id) REFERENCES public.siswa_profile(id)
);

CREATE TABLE public.laporan_progres (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    siswa_id uuid NOT NULL,
    periode varchar NOT NULL,
    catatan_wali_kelas text,
    saran_pengembangan text,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now(),
    nilai_id uuid,
    CONSTRAINT laporan_progres_pkey PRIMARY KEY (id),
    CONSTRAINT laporan_progres_nilai_id_fkey
        FOREIGN KEY (nilai_id) REFERENCES public.penilaian_siswa(id),
    CONSTRAINT laporan_progres_siswa_id_fkey
        FOREIGN KEY (siswa_id) REFERENCES public.siswa_profile(id)
);


-- =========================================
-- 5. PAYMENT TABLES
-- =========================================

CREATE TABLE public.tagihan_spp (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    siswa_id uuid NOT NULL,
    nominal numeric NOT NULL DEFAULT NULL::numeric,
    status public.status_spp NOT NULL DEFAULT 'Belum Bayar',
    tanggal_jatuh_tempo date,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now(),
    bulan bigint,
    tahun bigint,
    is_blocked boolean DEFAULT true,
    CONSTRAINT tagihan_spp_pkey PRIMARY KEY (id),
    CONSTRAINT tagihan_spp_siswa_id_fkey
        FOREIGN KEY (siswa_id) REFERENCES public.siswa_profile(id)
);

CREATE TABLE public.invoice_pembayaran (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tagihan_id uuid NOT NULL UNIQUE,
    nomor_invoice varchar NOT NULL UNIQUE,
    tanggal_pembayaran date NOT NULL,
    total_pembayaran numeric NOT NULL,
    metode_pembayaran varchar NOT NULL,
    keterangan text,
    created_at timestamptz DEFAULT now(),
    CONSTRAINT invoice_pembayaran_pkey PRIMARY KEY (id),
    CONSTRAINT invoice_pembayaran_tagihan_id_fkey
        FOREIGN KEY (tagihan_id) REFERENCES public.tagihan_spp(id)
);


-- =========================================
-- 6. CLASS-TUTOR RELATION
-- =========================================

CREATE TABLE public.kelas_tentor (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    created_at timestamptz NOT NULL DEFAULT now(),
    kelas_id uuid DEFAULT gen_random_uuid(),
    tentor_id uuid DEFAULT gen_random_uuid(),
    mapel_id uuid DEFAULT gen_random_uuid(),
    CONSTRAINT kelas_tentor_pkey PRIMARY KEY (id),
    CONSTRAINT kelas_tentor_kelas_id_fkey
        FOREIGN KEY (kelas_id) REFERENCES public.kelas(id),
    CONSTRAINT kelas_tentor_tentor_id_fkey
        FOREIGN KEY (tentor_id) REFERENCES public.tentor_profile(id),
    CONSTRAINT kelas_tentor_mapel_id_fkey
        FOREIGN KEY (mapel_id) REFERENCES public.mata_pelajaran(id)
);
