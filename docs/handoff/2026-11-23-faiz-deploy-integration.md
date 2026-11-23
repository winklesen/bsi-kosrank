# Handoff: Integrasi Faiz terbaru dengan konfigurasi deploy KosRank

Status: integrasi pada cabang kerja untuk review; validasi penuh tertunda. Belum ada migrasi database, merge ke `winklesen/main`, atau deploy.

## Sasaran dan posisi kerja

- Checkout: `/home/pliskin/src/personal/kuliah/kosrank-latest`, cabang `chore/kosrank-latest`.
- Basis: `MuhammadFaiz10/kosrank` `main` @ `03b7ad5cbc5ca846b9b99291159566e11ed3d1bd`.
- Sumber pengaturan deploy: `winklesen/bsi-kosrank` `main` @ `b183d7c1d5e6297ae4284d92e31764d633dc9209`.
- Penulis aktif: satu agen pada checkout ini; checkout `kosrank` lama dan `kosrank-legacy-saw-ui` tidak diubah.

## Keputusan dan berkas

Merge penuh dibatalkan sebelum commit karena kedua cabang memiliki model SAW dan schema Prisma yang berbeda. Kode aplikasi, SAW, dan schema tetap dari Faiz. Konfigurasi Netlify, Docker lokal, serta pemisahan auth Edge dipindahkan secara terarah.

Berkas: `.dockerignore`, `.env.example`, `.gitignore`, `Dockerfile`, `compose.yaml`, `netlify.toml`, `src/auth.config.ts`, `src/auth.ts`, `src/proxy.ts`, `src/app/layout.tsx`, `README.md`, `docs/LOCAL_DEVELOPMENT.md`, dan `docs/DEPLOYMENT.md`. Compose memakai nama proyek `kosrank-faiz` agar volume database terpisah dari checkout lama.

## Pemeriksaan

- Lulus: `docker compose config --quiet` dengan nilai lokal dummy, `prisma validate` dengan URL database dummy, ESLint pada empat berkas kode yang berubah, serta `git diff --check`.
- `npm run lint` seluruh repo gagal dengan 38 error dan 47 warning pada kode yang sebagian besar berasal dari Faiz; ESLint pada berkas yang diubah lulus.
- `tsc --noEmit --incremental false` dengan `node_modules` checkout lama gagal karena Prisma Client belum digenerate untuk schema Faiz dan beberapa paket baru belum tersedia. Symlink sementara ke `node_modules` lama sudah dilepas.
- Build dan tes belum dijalankan dengan dependensi checkout ini. `node:24-alpine` tidak tersedia sebagai image lokal. `bd` tidak tersedia di PATH, sehingga status kerja belum dicatat di Beads.

## Risiko dan langkah berikutnya

Schema v2 deployment lama memakai peran `SUPER_ADMIN`/`SELLER`, sedangkan Faiz memakai `ADMIN`/`USER`, menambah `RatingKecocokan`, dan mengubah kolom `Kos` serta `User`. Jangan push ke branch yang memicu auto-deploy sebelum menyiapkan dan menguji migrasi data dengan rollback.

Setelah ada izin eksplisit untuk pemasangan dependensi sesuai AGENTS.md, jalankan `npm ci`, pemeriksaan tipe, tes, dan build pada checkout ini. Jika hasilnya layak, tinjau diff akhir dan rencanakan migrasi database v2. Merge ke `winklesen/main` dan deploy perlu otorisasi terpisah setelah migrasi siap.
