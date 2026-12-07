# Penjelasan Kode & Cara Perhitungan SAW

Dokumen ini menjelaskan implementasi Sistem Pendukung Keputusan (SPK) pemilihan kos
terbaik dengan metode **Simple Additive Weighting (SAW)** pada codebase KosRank:
struktur kodenya, alur datanya, dan cara perhitungannya langkah demi langkah
dengan angka nyata dari `data_kost.xlsx`.

Sumber acuan: Kusumaningtyas, Nurullatifah, Cahyani, "Sistem Pendukung Keputusan
untuk Pemilihan Rumah Kos Terbaik di Kecamatan Mlati, Kabupaten Sleman",
Jurnal Dinamika Informatika, Vol. 9 No. 1, Feb 2020. Data dan kriteria memakai
`data_kost.xlsx` (kos wilayah Depok), bukan angka di makalah.

---

## 1. Ringkasan Sistem

Sistem menilai setiap kos (alternatif) terhadap **5 kriteria berbobot**, lalu
mengurutkannya berdasarkan **nilai preferensi (V)** terbesar:

| Kode | Kriteria | Jenis | Bobot |
| --- | --- | --- | --- |
| C1 | Harga | Cost | 0,30 |
| C2 | Fasilitas | Benefit | 0,30 |
| C3 | Jarak | Cost | 0,20 |
| C4 | Ukuran Ruangan | Benefit | 0,10 |
| C5 | Rating | Benefit | 0,10 |

Alur singkat:

```
data_kost.xlsx
   │  (npm run seed:kost)
   ▼
Database (Kos = alternatif, Criteria = kriteria+bobot,
          RatingKecocokan = matriks skor X tersimpan)
   │
   ▼
Modul SPK (fungsi SAW murni) ──▶ Halaman /kos (tanpa login)
                              └▶ Halaman /app/kos (dengan login)
   │
   └──▶ Marketplace (beranda, /explore, /saw) memakai perhitungan yang sama
```

---

## 2. Struktur Kode

### 2.1 Fungsi SAW murni, `src/features/saw/scorers.ts`

File tanpa akses database, aman dipakai di server maupun client:

| Fungsi | Tugas |
| --- | --- |
| `getC1Score(harga)` | Pemetaan harga ke skor 20-100 (tabel 4.1) |
| `facilityLevelFromCount(n)` | Jumlah fasilitas → level 1-5 |
| `getC2Score(level)` | Level → skor (level × 20) |
| `getC3Score(km)` | Pemetaan jarak ke skor |
| `getC4Score(luas)` | Pemetaan luas ke skor |
| `getC5Score(rating)` | Pemetaan rating ke skor (null = 20) |
| `parseRoomArea("3.7 x 2.7 meter")` | Ukuran teks → luas m² |
| `calculateDistance(...)` | Jarak haversine dua koordinat |
| `rankFromScoreMatrix(X, W, ...)` | Inti SAW: normalisasi + V + urutkan |

`rankFromScoreMatrix` adalah **satu-satunya tempat logika normalisasi dan
penjumlahan berbobot**. Semua halaman (marketplace maupun modul SPK) memanggil
fungsi yang sama, sehingga hasilnya dijamin konsisten.

### 2.2 Engine marketplace, `src/features/saw/engine.ts`

Fungsi dengan akses database:

- `calculateDynamicSAW(lat?, lng?)`: hitung SAW semua kos aktif langsung dari
  data mentah. Dipakai beranda (`/`), API rekomendasi, dan `/explore`.
- `calculateAndUpdateSAW()`: sama, lalu menyimpan `finalScore` + `ranking` ke
  tabel Kos (dipakai seeder dan setiap perubahan data kos).
- `getSAWCalculationDetails(ids, useSeededScores)`: menghasilkan matriks X, R,
  dan langkah W×R untuk ditampilkan. Dipakai `/admin/perhitungan` dan `/saw`.
  Parameter `useSeededScores=true` dipakai `/saw` agar 5 alternatif studi kasus
  memakai skor eksak dari sheet SAW `data_kost.xlsx`.

### 2.3 Modul SPK, `src/features/spk/`

| File | Isi |
| --- | --- |
| `mapping.ts` | Fungsi murni: `buildDecisionX` (nilai mentah → skor C1-C5), `validateBobotTotal`, `parseRoomSize` |
| `spk.ts` | Fungsi database: `syncRatingKecocokan`, `syncAllRatingKecocokan`, `nextKode`, `nextCriteriaCode`, `getSpkRanking(tipeKos?)` |
| `actions.ts` | Server actions: CRUD kriteria, CRUD sub kriteria, CRUD alternatif, `updateBobot`, seleksi, bersihkan/pulihkan |
| `default-rubric.ts` | Konfigurasi rubrik bawaan (5 kriteria + 25 sub kriteria) dari `data_kost.xlsx`, dipakai seeder dan tombol "Pulihkan Default" |
| `src/components/spk/` | Komponen UI bersama: `SpkShell`, `AlternatifManager`, `KriteriaManager`, `SubKriteriaManager`, `BobotEditor`, `HasilTable`, `DataActions` |

### 2.4 Halaman, dua varian dengan satu set kode

| Halaman | Tanpa login | Dengan login |
| --- | --- | --- |
| Beranda modul | `/kos` | `/app/kos` |
| Alternatif Pilihan (CRUD + seleksi + filter) | `/kos/alternatif` | `/app/kos/alternatif` |
| Kriteria (edit nama/jenis/bobot, hapus, tambah) | `/kos/kriteria` | `/app/kos/kriteria` |
| Sub Kriteria (CRUD rubrik) | `/kos/sub-kriteria` | `/app/kos/sub-kriteria` |
| Bobot Tiap Kriteria | `/kos/bobot` | `/app/kos/bobot` |
| Hasil Perangkingan | `/kos/hasil` | `/app/kos/hasil` |

Kedua varian merender komponen yang sama (tidak ada salinan kode); bedanya
hanya gerbang akses (`proxy.ts` wajibkan login untuk `/app/*`).

### 2.5 Seeder

- `npm run seed:kost` (`prisma/seed_kost.ts`): katalog **233 kos asli** dari
  `data_kost.xlsx`. Saat impor juga mengisi kolom modul: `kode` (A01-A05 untuk
  5 kos studi kasus, sisanya lanjutan), `jarakKm`, `panjangM`/`lebarM`,
  `fasilitasLevel`, `fasilitasTeks`, lalu menyinkronkan `RatingKecocokan`.
- `npm run seed` (`prisma/seed.ts`): katalog demo fiktif, pola sama.

---

## 3. Model Data

Tiga entitas inti (tabel `Kos`, `Criteria`, `RatingKecocokan` di Prisma):

```
Kos (alternatif)                     Criteria (kriteria)
├─ kode        "A01".."A233"         ├─ code     "C1".."C5" (unique)
├─ name                              ├─ name
├─ price       C1                    ├─ weight   0,3 / 0,3 / 0,2 / 0,1 / 0,1
├─ jarakKm     C3                    └─ attribute COST / BENEFIT
├─ panjangM, lebarM  C4 (luas)
├─ rating      C5                    RatingKecocokan (matriks X tersimpan)
├─ fasilitasLevel  C2 (1-5)          ├─ kosId        ─┐ PK gabungan
├─ fasilitasTeks                     └─ criteriaCode ─┘ FK
└─ dipilih     ikut perangkingan?    └─ nilai       skor 20-100
```

`RatingKecocokan` menyimpan **skor hasil pemetaan 4.1** per alternatif per
kriteria. Barisnya dibuat/diperbarui otomatis setiap alternatif disimpan
(`syncRatingKecocokan`) dan saat seeder dijalankan (`syncAllRatingKecocokan`).

---

## 4. Cara Perhitungan SAW

Perhitungan berjalan 4 langkah. Contoh di bawah memakai himpunan 5 alternatif
studi kasus (sesuai sheet SAW `data_kost.xlsx`), sehingga hasilnya bisa
dibandingkan langsung dengan Excel.

### Langkah 0: Nilai mentah → skor (pemetaan 4.1)

Setiap nilai mentah dikonversi menjadi skor 20-100:

| Kriteria | Nilai mentah | Aturan skor |
| --- | --- | --- |
| C1 Harga | Rp per bulan | <1jt = 100, <2jt = 80, <3jt = 60, <4jt = 40, ≥4jt = 20 |
| C2 Fasilitas | jumlah fasilitas → level | ≤5 → L1, 6-7 → L2, 8-10 → L3, 11-13 → L4, ≥14 → L5; skor = level × 20 |
| C3 Jarak | km | ≤1 = 100, ≤5 = 80, ≤10 = 60, ≤15 = 40, >15 = 20 |
| C4 Ukuran | panjang × lebar (m²) | ≤6 = 20, ≤9 = 40, ≤12 = 60, ≤15 = 80, >15 = 100 |
| C5 Rating | 0-5 atau kosong | kosong = 20, <2 = 40, <3 = 60, <4 = 80, ≥4 = 100 |

Contoh A04 (Kost Singgahsini DFlory Tipe B): harga Rp 2.025.000 → **60**;
fasilitas level 4 (Lengkap) → **80**; jarak 7,7 km → **60**; luas 3,7 × 2,7 =
9,99 m² → **60**; rating 5,0 → **100**.

Hasilnya **matriks keputusan X**:

| Kode | C1 | C2 | C3 | C4 | C5 |
| --- | --- | --- | --- | --- | --- |
| A01 | 80 | 60 | 60 | 40 | 40 |
| A02 | 80 | 60 | 100 | 40 | 80 |
| A03 | 60 | 80 | 80 | 60 | 100 |
| A04 | 60 | 80 | 60 | 60 | 100 |
| A05 | 80 | 80 | 40 | 60 | 20 |

### Langkah 1: Normalisasi menjadi matriks R

Rumus bergantung jenis kriteria (tabel `Criteria.attribute`):

- **Benefit** (C2, C4, C5): `R = X / max(X)`  (nilai terbesar jadi 1)
- **Cost** (C1, C3): `R = min(X) / X`  (nilai terkecil jadi 1)

Pembagi dihitung **atas himpunan alternatif yang sedang dirangking**:

- min C1 = 60 (dari A03/A04), max C2 = 80, min C3 = 40 (dari A05),
  max C4 = 60, max C5 = 100.

Contoh A04: C1 = 60/60 = 1, C2 = 80/80 = 1, C3 = 40/60 = 0,6667,
C4 = 60/60 = 1, C5 = 100/100 = 1.

Matriks R lengkap:

| Kode | C1 | C2 | C3 | C4 | C5 |
| --- | --- | --- | --- | --- | --- |
| A01 | 0,75 | 0,75 | 0,6667 | 0,6667 | 0,40 |
| A02 | 0,75 | 0,75 | 0,40 | 0,6667 | 0,80 |
| A03 | 1 | 1 | 0,50 | 1 | 1 |
| A04 | 1 | 1 | 0,6667 | 1 | 1 |
| A05 | 0,75 | 1 | 1 | 1 | 0,20 |

### Langkah 2: Nilai preferensi V

`V = Σ (bobot × R)` per alternatif. Contoh A04:

```
V = 0,3×1      + 0,3×1      + 0,2×0,6667 + 0,1×1 + 0,1×1
  = 0,3        + 0,3        + 0,13334    + 0,1   + 0,1
  = 0,93334  →  disimpan 0,9333  →  ditampilkan 0,93
```

### Langkah 3: Perangkingan

Urutkan V dari terbesar. Hasil himpunan 5 alternatif:

| Peringkat | Kode | Nama | V (tampil) |
| --- | --- | --- | --- |
| 1 | A04 | Kost Singgahsini DFlory Tipe B Cinere Depok | 0,93 |
| 2 | A03 | Kost Singgahsini Taman Bunga Tipe C Cimanggis Depok | 0,90 |
| 3 | A05 | Kost Rumah Nimas Sawangan Depok | 0,85 |
| 4 | A01 | Kost Noeks Cinere Depok | 0,69 |
| 5 | A02 | Kost Pondok Rindang Tipe C Beji Depok | 0,68 |

Nilai V disimpan tanpa pembulatan (0,9333), ditampilkan 4 desimal di data
dan 2 desimal di tabel ringkas (pembulatan half-up agar 0,845 tetap 0,85).

---

## 5. Dua Jalur Perhitungan di Aplikasi

1. **Jalur modul SPK** (`/kos/hasil` dan `/app/kos/hasil`):
   membaca matriks X dari tabel `RatingKecocokan` + bobot dari `Criteria`,
   lalu `rankFromScoreMatrix`. Himpunan yang dirangking = alternatif yang
   **diceklis** (`dipilih = true`) dan sesuai filter tipe. Dengan seleksi tepat
   5 alternatif studi kasus, hasilnya identik dengan Excel di atas.

2. **Jalur marketplace** (beranda, `/explore`, `finalScore` di DB):
   `calculateDynamicSAW` menghitung semua kos aktif langsung dari data mentah
   setiap ada perubahan. Nilai per alternatif bisa berbeda dari tabel Excel
   karena min/max normalisasi dihitung atas seluruh 233 kos (sesuai §8
   spesifikasi: min/max atas himpunan yang sedang dirangking).

Halaman `/saw` menampilkan jalur modul untuk 5 alternatif studi kasus dengan
skor eksak sheet SAW, sehingga angkanya bisa dibandingkan langsung dengan Excel.

---

## 6. Catatan Metodologi (penting dipahami)

Metode di `data_kost.xlsx` menormalisasi kriteria **Cost** dengan `min/skor`,
padahal skor rubriknya sudah "makin murah/makin dekat = makin tinggi".
Akibatnya ada **pembalikan ganda**: kos paling mahal dan paling jauh justru
memperoleh R = 1 (terbaik) pada C1/C3. Implementasi mengikuti Excel secara
setia (test oracle membuktikan identik). Jika suatu saat ingin hasil yang
ekonomis berbalik arah, ubah normalisasi C1/C3 menjadi `x/max` di
`rankFromScoreMatrix` dan perbarui tabel oracle di test, lalu angka `/saw`
tidak lagi identik dengan sheet SAW.

---

## 7. Fitur Pendukung Modul

- **Seleksi alternatif**: checkbox per baris + pilih semua di
  `/kos/alternatif`; tersimpan di kolom `Kos.dipilih`; preview chip terpilih
  tampil di atas; `/kos/hasil` hanya merangking yang dipilih.
- **Filter pencarian**: lokasi (mengandung kata), tipe, harga min/maks,
  jarak maks (km), rating minimum; client-side, instan.
- **CRUD kriteria & sub kriteria**: halaman terpisah; kriteria bisa ditambah
  (kode lanjutan C6, C7, ... mulai skor 20 seragam), diubah, dihapus (cascade);
  sub kriteria bebas CRUD. Peringatan otomatis bila total bobot ≠ 1,00.
- **Bersihkan / Pulihkan**: tombol di tab Kriteria, Sub Kriteria, Bobot, dan
  kartu "Data Perhitungan" di beranda modul; "Pulihkan Default" membangun
  ulang rubrik bawaan dari `DEFAULT_CRITERIA` (`features/spk/default-rubric.ts`).

---

## 8. Menjalankan dan Menguji

```bash
npm run seed:kost   # isi database dengan 233 kos asli dari data_kost.xlsx
npm run seed        # alternatif: katalog demo fiktif
npm test            # 16 test, termasuk oracle SAW (±0 dari tabel di atas)
npm run build       # build produksi
env -u NODE_ENV npm run dev   # jalankan dev server (NODE_ENV global di
                              # mesini harus dibersihkan agar auth jalan)
```

Halaman untuk memeriksa perhitungan: `/saw` (studi kasus, publik),
`/kos/hasil` (modul, publik), `/admin/perhitungan` (admin).
