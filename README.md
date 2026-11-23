# KosRank

Aplikasi rekomendasi kos berbasis SAW dengan Next.js dan PostgreSQL. Kebutuhan produk dan teknis ada di [BRD](docs/BRD.md), [FSD](docs/FSD.md), dan [TSD](docs/TSD.md).

## Pengembangan lokal

Gunakan Docker Engine dan Docker Compose. Salin `.env.example` ke `.env`, lalu isi `KOSRANK_DB_PASSWORD` dan `AUTH_SECRET` dengan nilai khusus untuk lingkungan lokal. Periksa bahwa Compose mengarah ke database lokal baru sebelum menerapkan schema.

```bash
docker compose build app
docker compose up -d db
docker compose run --rm app npx prisma db push
docker compose up -d app
```

Web tersedia di <http://127.0.0.1:3101>. Panduan lengkap, termasuk batasan seeder dan penghentian stack, ada di [pengembangan lokal](docs/LOCAL_DEVELOPMENT.md).

## Deployment

Konfigurasi build Netlify ada di `netlify.toml`; catatan environment dan database ada di [panduan deployment](docs/DEPLOYMENT.md). Perubahan schema dari upstream perlu ditinjau terhadap database deployment sebelum rilis. Menyiapkan checkout ini tidak memicu deploy.
