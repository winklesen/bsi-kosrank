# Handoff: Integrasi Faiz terbaru dengan konfigurasi deploy KosRank

Status: integrasi pada cabang kerja untuk review; migrasi database v2 belum dilakukan. Belum ada merge ke `winklesen/main` atau deploy.

## Sasaran dan posisi kerja

- Checkout: `/home/pliskin/src/personal/kuliah/kosrank-latest`, cabang `chore/kosrank-latest`.
- Basis: `MuhammadFaiz10/kosrank` `main` @ `03b7ad5cbc5ca846b9b99291159566e11ed3d1bd`.
- Sumber pengaturan deploy: `winklesen/bsi-kosrank` `main` @ `b183d7c1d5e6297ae4284d92e31764d633dc9209`.
- Penulis aktif: satu agen pada checkout ini; checkout `kosrank` lama dan `kosrank-legacy-saw-ui` tidak diubah.

## Keputusan dan berkas

Merge penuh dibatalkan sebelum commit karena kedua cabang memiliki model SAW dan schema Prisma yang berbeda. Kode aplikasi, SAW, dan schema tetap dari Faiz. Konfigurasi Netlify, Docker lokal, serta pemisahan auth Edge dipindahkan secara terarah.

Berkas: `.dockerignore`, `.env.example`, `.gitignore`, `Dockerfile`, `compose.yaml`, `netlify.toml`, `src/auth.config.ts`, `src/auth.ts`, `src/proxy.ts`, `src/app/layout.tsx`, `README.md`, `docs/LOCAL_DEVELOPMENT.md`, dan `docs/DEPLOYMENT.md`. Compose memakai nama proyek `kosrank-faiz` agar volume database terpisah dari checkout lama.

## Pemeriksaan

- Lulus: `docker compose config --quiet` dengan nilai lokal dummy, `prisma validate`, `git diff --check`, dan ESLint pada empat berkas kode integrasi.
- Setelah izin `npm ci`: Prisma Client berhasil digenerate; `npm test` lulus 16/16, `tsc --noEmit --incremental false` lulus, dan `npm run build` lulus dengan URL database dummy. Build perlu akses jaringan untuk Google Fonts; tidak ada query ke database v2 selama pemeriksaan ini.
- `npm run lint` seluruh repo masih gagal dengan 35 error dan 47 warning pada berkas di luar perubahan integrasi.
- SQL migrasi pada dokumen ini diuji di PostgreSQL 16 lokal sementara dari schema `winklesen/main` dan data dummy: penambahan enum, kolom, indeks, tabel, RLS, dan konversi peran berhasil. Prisma diff setelah migrasi hanya menunjukkan enum dan dua kolom lama yang sengaja dipertahankan. SQL rollback mengembalikan agregat peran awal (`SUPER_ADMIN` 1, `SELLER` 2, `USER` 1).
- `bd` tidak tersedia di PATH, sehingga status kerja belum dicatat di Beads.

## Risiko dan langkah berikutnya

Schema v2 deployment lama memakai peran `SUPER_ADMIN`/`SELLER`, sedangkan Faiz memakai `ADMIN`/`USER`, menambah `RatingKecocokan`, dan mengubah kolom `Kos` serta `User`. Pemeriksaan read-only pada 2026-11-23 mengonfirmasi satu akun `SUPER_ADMIN`, dua akun `SELLER`, satu akun `USER`, lima kos, tidak ada kode kriteria duplikat, dan belum ada tabel atau kolom baru. Jangan push ke branch yang memicu auto-deploy sebelum migrasi selesai dan diverifikasi.

Pilihan peran dari pengguna: `SUPER_ADMIN` menjadi `ADMIN`; dua `SELLER` menjadi `USER`. Kedua akun lama itu kehilangan akses pengelolaan kos pada kode Faiz. Jangan jalankan `prisma/seed.ts` pada database v2.

### Rencana migrasi v2 yang belum dijalankan

1. Catat ulang tip `winklesen/main`, status database, dan jumlah peran. Tambahkan enum `ADMIN` sebagai perubahan schema tersendiri; PostgreSQL baru dapat memakai enum baru setelah transaksi penambahannya selesai.

```sql
ALTER TYPE public."Role" ADD VALUE 'ADMIN';
```

2. Setelah langkah 1 selesai, tambahkan struktur yang diperlukan. Perubahan ini menambah objek tanpa menghapus kolom atau data lama. Jalankan sebagai satu transaksi atau satu migrasi yang tercatat.

```sql
ALTER TABLE public."User"
  ADD COLUMN "resetToken" text,
  ADD COLUMN "resetTokenExpiry" timestamp(3);

ALTER TABLE public."Kos"
  ADD COLUMN "kode" text,
  ADD COLUMN "jarakKm" double precision,
  ADD COLUMN "panjangM" double precision,
  ADD COLUMN "lebarM" double precision,
  ADD COLUMN "fasilitasLevel" integer,
  ADD COLUMN "fasilitasTeks" text,
  ADD COLUMN "dipilih" boolean NOT NULL DEFAULT true;

CREATE UNIQUE INDEX "Kos_kode_key" ON public."Kos" ("kode");
CREATE UNIQUE INDEX "Criteria_code_key" ON public."Criteria" ("code");

CREATE TABLE public."RatingKecocokan" (
  "kosId" text NOT NULL,
  "criteriaCode" text NOT NULL,
  "nilai" integer NOT NULL,
  CONSTRAINT "RatingKecocokan_pkey" PRIMARY KEY ("kosId", "criteriaCode"),
  CONSTRAINT "RatingKecocokan_kosId_fkey" FOREIGN KEY ("kosId")
    REFERENCES public."Kos" (id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT "RatingKecocokan_criteriaCode_fkey" FOREIGN KEY ("criteriaCode")
    REFERENCES public."Criteria" (code) ON UPDATE CASCADE ON DELETE CASCADE
);
ALTER TABLE public."RatingKecocokan" ENABLE ROW LEVEL SECURITY;
```

3. Tepat sebelum rilis, simpan peran lama di schema cadangan yang tidak diekspos melalui Data API, lalu ubah peran. Kode lama tidak mengenal `ADMIN`, sehingga login admin dapat terganggu sementara sampai deploy baru selesai. Jangan cetak isi tabel cadangan.

```sql
CREATE SCHEMA IF NOT EXISTS _kosrank_migration;
REVOKE ALL ON SCHEMA _kosrank_migration FROM PUBLIC;
CREATE TABLE _kosrank_migration.roles_20261123 AS
  SELECT id, role::text AS previous_role
  FROM public."User"
  WHERE role::text IN ('SUPER_ADMIN', 'SELLER');
ALTER TABLE _kosrank_migration.roles_20261123 ADD PRIMARY KEY (id);
REVOKE ALL ON TABLE _kosrank_migration.roles_20261123 FROM PUBLIC;
ALTER TABLE _kosrank_migration.roles_20261123 ENABLE ROW LEVEL SECURITY;

UPDATE public."User"
SET role = CASE role::text
  WHEN 'SUPER_ADMIN' THEN 'ADMIN'::public."Role"
  WHEN 'SELLER' THEN 'USER'::public."Role"
  ELSE role END
WHERE role::text IN ('SUPER_ADMIN', 'SELLER');
```

4. Verifikasi agregat peran (`ADMIN` 1, `USER` 3), keberadaan kolom/tabel, indeks, dan RLS sebelum merge. Setelah deploy Netlify selesai, uji halaman publik, login admin, dashboard, serta modul SPK. `RatingKecocokan` mulai kosong; skor SPK lama tidak boleh diasumsikan cocok dengan rumus Faiz dan membutuhkan peninjauan/backfill terarah.

### Rollback

Jika deploy gagal, pulihkan peran dari tabel cadangan, lalu kembalikan commit `winklesen/main` ke versi sebelumnya melalui perubahan Git yang disetujui. Kolom dan tabel tambahan dapat tetap ada karena kode lama mengabaikannya; jangan drop data saat rollback darurat. SQL pemulihan peran:

```sql
UPDATE public."User" AS u
SET role = b.previous_role::public."Role"
FROM _kosrank_migration.roles_20261123 AS b
WHERE u.id = b.id;
```

Tabel cadangan peran tidak boleh dihapus sampai rilis stabil. Penambahan nilai enum `ADMIN` dan objek schema lain dapat dibiarkan saat rollback karena kode lama mengabaikannya. Belum ada snapshot database baru atau uji migrasi pada staging; rencana ini memerlukan persetujuan eksplisit sebelum mengubah database v2.
