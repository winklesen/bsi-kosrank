# Pengembangan lokal KosRank

Status: konfigurasi Docker dari `winklesen/bsi-kosrank` disesuaikan untuk kode `MuhammadFaiz10/kosrank` pada 2026-11-23. Stack hasil integrasi ini belum dijalankan atau diuji dengan database lokal.

## Prasyarat

- Docker Engine dan Docker Compose.
- Port host `3101` untuk web dan `55439` untuk PostgreSQL tersedia, atau ubah melalui `KOSRANK_APP_PORT` dan `KOSRANK_DB_PORT` di `.env`.
- Image aplikasi memakai Node 24 dan database memakai PostgreSQL 16. Kedua port hanya diterbitkan pada loopback host. Nama proyek Compose `kosrank-faiz` memisahkan volume database dari checkout lama; port host tetap perlu diperiksa jika stack lama sedang berjalan.

## Pertama kali

1. Salin `.env.example` ke `.env`. Isi `KOSRANK_DB_PASSWORD` dan `AUTH_SECRET` dengan nilai acak yang hanya dipakai lokal. `.env` diabaikan Git. Password database yang membutuhkan URL encoding perlu dihindari karena nilai ini disisipkan ke `DATABASE_URL`.
2. Bangun image aplikasi: `docker compose build app`.
3. Jalankan database: `docker compose up -d db`.
4. **Hanya untuk database KosRank lokal yang baru dibuat oleh Compose ini**, terapkan schema: `docker compose run --rm app npx prisma db push`. Periksa target database jika `.env` atau Compose pernah diubah.
5. Jalankan web: `docker compose up -d app` dan buka `http://127.0.0.1:3101/`.

Database awal kosong. `prisma/seed.ts` tidak dijalankan otomatis karena menghapus beberapa tabel lalu membuat data dan akun contoh. Jalankan hanya pada database lokal yang memang boleh diisi ulang. Jangan gunakan akun contoh pada deployment bersama atau publik.

Perubahan di `src/`, `public/`, dan `prisma/` terlihat di container. Jika lockfile atau konfigurasi root berubah, bangun ulang image dengan `docker compose up -d --build app`. Untuk perubahan schema, ulangi `prisma db push` hanya sesudah memastikan targetnya database lokal yang benar.

## Cek dan hentikan

```bash
docker compose ps
curl -I http://127.0.0.1:3101/
docker compose down
```

`docker compose down` mempertahankan volume database. `docker compose down -v` menghapus data volume dan tidak diperlukan untuk stop harian. Stack yang sudah disiapkan dapat dinyalakan kembali dengan `docker compose up -d db app` selama schema dan data tidak perlu diubah.
