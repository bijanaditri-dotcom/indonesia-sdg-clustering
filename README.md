# NusaCluster

**Klastering Profil Ketenagakerjaan dan Pembangunan Inklusif 38 Provinsi di Indonesia Tahun 2024 Menggunakan Pendekatan PCA-Based Clustering (Integrasi SDG 8, SDG 1, SDG 4, dan SDG 5)**

Provinsi mana yang mirip dalam hal partisipasi kerja, kemiskinan, pendidikan, dan kesetaraan gender? NusaCluster membandingkan 38 provinsi dengan tiga metode pengelompokan. Setiap provinsi berbobot sama. Rata-rata kelompok menggambarkan provinsi anggotanya dan dapat berbeda dari angka nasional berbobot penduduk.

[Seluruh tabel penelitian](analysis/hasil.md) · [Skrip analisis R](analysis/run.R) · [Hasil numerik lengkap](public/results.json)

## Cara membaca dashboard

Buka [halaman pengantar](https://bijanaditri-dotcom.github.io/indonesia-sdg-clustering/) untuk melihat ringkasan penelitian dan identitas tim. Pilih **Open Dashboard** untuk masuk ke peta atau **Open Report** untuk membaca [draf laporan di Google Docs](https://docs.google.com/document/d/183eFH313s5Mx8-69bA27m2qRzdPwdXXB6lHKmtYAbYM/edit?tab=t.0).

1. Pilih metode di Ringkasan. Klik warna atau baris legenda untuk menyorot kelompok, lalu klik lagi untuk menampilkan semua. Nomor klaster mengikuti keluaran metode yang aktif.
2. Pilih provinsi dari peta atau daftar. Bandingkan sembilan nilai dengan rerata klasternya. Gunakan tombol + dan − untuk wilayah kecil. Tampilan PCA memperlihatkan kedekatan profil, sedangkan peta memperlihatkan kedekatan geografis.
3. Di [Eksplorasi](https://bijanaditri-dotcom.github.io/indonesia-sdg-clustering/#eksplorasi), pilih boxplot untuk melihat pencilan dan membuka profil provinsinya. Garis di dalam kotak menandai median. Ujung garis luar menunjukkan nilai terjauh yang masih dalam batas 1,5 × IQR. Grafik MSA dan matriks Pearson menggunakan 38 provinsi, sama seperti boxplot. Pilih sel matriks untuk melihat nama lengkap kedua indikator, koefisien, dan arah hubungan.
4. Pada peringkat, pilih indikator dan urutan. Unduhan CSV mengikuti cakupan provinsi dan urutan yang tampil. CSV memuat sembilan indikator, nomor klaster ketiga metode, dan dua skor PCA.
5. Di Analisis, buka tabel profil dan uji beda. Uji Dunn mengikuti pilihan indikator. Evaluasi metode dan pengujian selalu memakai semua 38 provinsi karena model dihitung sekali pada data lengkap.
6. [About](https://bijanaditri-dotcom.github.io/indonesia-sdg-clustering/#about) memuat judul penelitian, anggota kelompok, dan dosen pengampu. Identitas tim dan pilihan visual eksplorasi mengacu pada [dashboard Kelompok 1 Kelas C](https://datamining-kelompok1-c.netlify.app/#sec-eksplorasi).

### Membaca grafik tambahan

- **Pola wilayah** membandingkan proporsi anggota klaster di enam gugus kepulauan. Pilih peta mini untuk mewarnai peta besar menurut indikator. Posisi lingkaran pada peta titik mengikuti pusat geometris wilayah dan ukurannya mengikuti nilai indikator.
- **[Statistik deskriptif](https://bijanaditri-dotcom.github.io/indonesia-sdg-clustering/#statistik)** memuat sembilan indikator. Histogram menggunakan tujuh interval sama lebar. Violin memakai estimasi kepadatan Gaussian dengan lebar pita 1,06 × SD seluruh provinsi × n klaster pangkat −0,2. Untuk kelompok berisi dua atau tiga provinsi, periksa titik individual sebelum menafsirkan bentuk kurva.
- **Hubungan indikator** menampilkan korelasi Pearson dan regresi linear sederhana. Hubungan antarprovinsi tidak membuktikan sebab akibat.
- **Komponen utama** menampilkan scree plot, biplot dan lingkaran korelasi. Kontribusi per komponen adalah kuadrat koefisien rotasi dikali 100%. Kontribusi gabungan dibobot dengan nilai eigen. Koordinat lingkaran korelasi diperoleh dari koefisien rotasi dikali akar nilai eigen.
- **Perbandingan metode** mencakup evaluasi k = 2–6, aliran anggota, matriks kesesuaian, Silhouette per provinsi dan dendrogram. Silhouette memakai jarak Euclidean pada PC1 dan PC2. Skrip R menyimpan struktur dendrogram Ward.D2 di [ward.json](ward.json).
- **Profil klaster** membandingkan skor Z lewat heatmap, rentang antarklaster, radar dan koordinat paralel. Skor Z dihitung dengan mengurangi nilai indikator dengan rerata 38 provinsi lalu membaginya dengan simpangan baku sampel. Tabel data lengkap dapat diurutkan lewat judul kolom.

## Temuan penelitian

**Partisipasi kerja yang tinggi dapat berdampingan dengan kemiskinan tinggi.** Papua Tengah dan Papua Pegunungan membentuk satu kelompok di ketiga metode. Rerata TPAK keduanya 80,67% dan TPT 2,04%. Pada saat yang sama, 91,39% pekerjaan bersifat informal dan 28,63% penduduk tergolong miskin secara rata-rata antarprovinsi. Untuk memahami situasi ini lebih jauh dibutuhkan data upah, jam kerja, dan perlindungan sosial.

**Pengangguran terbuka dan pekerjaan informal memberi gambaran berbeda.** Klaster 1 K-Means mencatat TPT tertinggi (5,44%), tetapi proporsi kerja informal terendah (51,50%). Rata-rata lama sekolahnya mencapai 9,60 tahun. TPT saja kurang memadai untuk menggambarkan akses ke pekerjaan layak.

**Dua provinsi sensitif terhadap metode.** Setelah menyelaraskan label, K-Means dan K-Medoids sepakat atas semua keanggotaan. Ward memindahkan Kalimantan Barat dan Kalimantan Selatan dari kelompok berisi 18 provinsi ke kelompok berisi 15 provinsi. Kedua kelompok tersebut menjadi 16 dan 17 provinsi. Persetujuan antarmetode ini hanya berlaku pada data yang dianalisis. Kestabilan terhadap perubahan sampel belum diuji.

### Profil empat kelompok

Nomor berikut mengikuti K-Means. Semua angka adalah rerata sederhana atas nilai provinsi.

| Klaster | Provinsi | TPAK | TPT | Informal | Miskin | GK (Rp) | HLS | RLS | IPG | IDG |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | 15 | 68,00 | 5,44 | 51,50 | 7,71 | 732.313 | 13,45 | 9,60 | 91,40 | 68,77 |
| 2 | 3 | 70,24 | 4,89 | 62,22 | 19,13 | 718.943 | 13,24 | 8,21 | 83,43 | 60,35 |
| 3 | 2 | 80,67 | 2,04 | 91,39 | 28,63 | 938.747 | 9,80 | 5,17 | 84,33 | 58,63 |
| 4 | 18 | 71,96 | 3,67 | 62,08 | 9,72 | 559.859 | 13,38 | 8,72 | 92,12 | 74,78 |

Klaster 2 memuat Papua Barat, Papua Barat Daya, dan Papua Selatan. Rerata harapan lama sekolahnya dekat dengan klaster 4, tetapi rata-rata lama sekolah yang sudah ditempuh lebih rendah. Klaster 4 mencatat IPG dan IDG tertinggi di antara empat kelompok, sekaligus mencakup hampir separuh provinsi. Variasi di dalam kelompok tetap perlu dilihat melalui profil individual.

Warna konsisten berdasarkan irisan anggota terbesar. Urutan label K-Means 1, 2, 3, 4 berpadanan dengan label 1, 3, 4, 2 pada K-Medoids dan Ward. Angka tersebut berfungsi sebagai penanda kelompok. Urutan kualitas pembangunan tidak ditetapkan dalam penelitian.

## Data dan kaitan dengan SDG

Sembilan workbook BPS 2024 yang digunakan dalam penelitian memuat satu lembar per berkas. Nama berkas persis tercantum di [bagian input](analysis/run.R). Pemetaan SDG berikut bersifat tematik. Studi ini tidak menghitung skor pencapaian SDG.

| Tujuan | Variabel di CSV | Arti dan periode |
|---|---|---|
| SDG 8 · Pekerjaan layak | tpak_agt24 | Angkatan kerja sebagai persentase penduduk usia kerja, Agustus |
| SDG 8 | tpt_agt24 | Penganggur sebagai persentase angkatan kerja, Agustus |
| SDG 8 | informal_24 | Proporsi lapangan kerja informal, persen, 2024 |
| SDG 1 · Tanpa kemiskinan | p0_sep24 | Penduduk di bawah garis kemiskinan, perkotaan dan perdesaan gabungan, persen, September |
| SDG 1 | gk_sep24 | Garis kemiskinan dalam rupiah per kapita per bulan, September |
| SDG 4 · Pendidikan berkualitas | hls_24 | Harapan lama sekolah, tahun |
| SDG 4 | rls_24 | Rata-rata lama sekolah, tahun |
| SDG 5 · Kesetaraan gender | ipg_24 | Indeks Pembangunan Gender |
| SDG 5 | idg_24 | Indeks Pemberdayaan Gender |

Batas provinsi memakai [GeoJSON 38 provinsi dari denyherianto](https://github.com/denyherianto/indonesia-geojson-topojson-maps-with-38-provinces). Nama DI Yogyakarta disetarakan dengan Daerah Istimewa Yogyakarta. Semua fitur dipasangkan satu per satu dengan provinsi hasil analisis.

## Dari Excel ke empat klaster

### Pemeriksaan data

Nama provinsi diseragamkan, singkatan Kepulauan dan DI Yogyakarta dinormalisasi, lalu baris nasional dan kabupaten/kota dikeluarkan. Pada tabel IDG, provinsi Gorontalo (70,45) mengawali blok sebelum Boalemo, sedangkan Kabupaten Gorontalo (57,53) berada setelahnya. Pembaca memeriksa struktur ini dan menghentikan proses apabila baris provinsi tidak bisa dipastikan.

Terdapat 342 nilai numerik lengkap. P0 September dan TPAK Agustus masing-masing cocok di dua tabel untuk seluruh provinsi. Kolom jumlah penduduk miskin September memiliki tanda elipsis di Papua Selatan, Papua Tengah, dan Papua Pegunungan. Analisis memakai persentase dan garis kemiskinan yang tersedia.

Aturan di bawah Q1 − 1,5 × IQR atau di atas Q3 + 1,5 × IQR menandai 16 nilai pada tujuh provinsi. Sebelas nilai berada di Papua Tengah dan Papua Pegunungan. Seluruh observasi dipertahankan karena perbedaan wilayah merupakan bagian dari pertanyaan penelitian. Nilai ekstrem dapat memengaruhi PCA dan jarak antartitik. Korelasi P0 dengan informalitas mencapai 0,778 dan dengan RLS −0,666. Hubungan ini dihitung antarprovinsi dalam satu tahun.

### Reduksi dimensi

Setiap kolom dikurangi reratanya lalu dibagi simpangan baku sampel agar satuan rupiah tidak mendominasi. KMO 0,645 menunjukkan kecukupan sedang dengan MSA garis kemiskinan sekitar 0,51. Uji Bartlett menghasilkan χ²(36) = 228,102 dengan p sekitar 9,06 × 10⁻³⁰. Matriks korelasi berbeda dari matriks identitas.

Dashboard menampilkan statistik Hopkins **0,6518872** sesuai nilai acuan tim peneliti (`hopkins`). Penghitungan ulang dengan factoextra 2.2.0 dan 37 titik menghasilkan 0,864683 (`hopkins_recomputed`). Penyebab selisih ini belum terkonfirmasi. Statistik ini digunakan untuk eksplorasi kecenderungan pengelompokan. Pembentukan klaster menggunakan skor PCA.

PCA menggunakan prcomp atas data yang sudah distandardisasi. Kriteria Kaiser mempertahankan dua eigenvalue di atas satu, yaitu 4,482 dan 1,852. PC1 menjelaskan 49,80% variasi dan PC2 menjelaskan 20,58%. Sekitar 29,62% variasi tersisa di luar ruang pengelompokan.

- PC1 memperlihatkan kontras antara RLS (+0,438) dengan informalitas (−0,394) dan kemiskinan (−0,392).
- PC2 terutama membedakan garis kemiskinan (−0,517) dan TPT (−0,418) dari IDG (+0,486) dan IPG (+0,376).

Koefisien tersebut berasal dari matriks rotasi. Tanda sumbu bisa terbalik saat dihitung pada lingkungan lain tanpa mengubah jarak antarprovinsi.

### Pemilihan model

Ketiga metode menggunakan jarak Euclidean dari dua skor PC. K-Means memakai seed 123, 100 inisialisasi, dan maksimal 100 iterasi. K-Medoids menggunakan PAM dengan observasi nyata sebagai pusat. Ward.D2 menggabungkan kelompok secara hierarkis berdasarkan kenaikan keragaman dalam kelompok. Setiap metode diuji untuk k dari 2 sampai 6.

Silhouette mengukur kedekatan terhadap kelompok sendiri relatif terhadap kelompok lain. DBI mengukur kemiripan kelompok dengan kelompok terdekat berdasarkan sebaran dan jarak pusat. CHI membandingkan variasi antar- dan dalam kelompok. Silhouette dan CHI lebih tinggi lebih baik, DBI lebih rendah lebih baik.

Pada k = 2, K-Means dan Ward mencapai Silhouette 0,6862 dan DBI 0,3904 dengan ukuran 2 dan 36. Pada k = 6 keduanya mencapai CHI tertinggi, 44,8715. Pilihan k = 4 mengikuti rancangan skrip untuk memerinci profil, dengan ketiga indeks lebih baik daripada k = 3 pada setiap metode. Kelompok terkecil tetap hanya dua provinsi. Hasil ini perlu diperiksa kembali bila periode atau indikator berubah.

### Perbedaan profil

Kruskal–Wallis membandingkan peringkat nilai antargrup. Koreksi Benjamini–Hochberg diterapkan pada sembilan indikator per metode. Delapan indikator memiliki p terkoreksi di bawah 0,05 pada ketiga metode. Harapan lama sekolah menghasilkan p terkoreksi 0,1111 pada K-Means dan K-Medoids serta 0,1225 pada Ward. Bukti perbedaan HLS antargrup masih terbatas.

Uji Dunn membandingkan enam pasangan per indikator dan metode, dengan koreksi BH dalam setiap keluarga enam pasangan. Contohnya, pada K-Means perbedaan P0 terdeteksi untuk klaster 1 dengan 2 dan 1 dengan 3. Seluruh 162 perbandingan tersedia di lampiran. Karena pengelompokan dan pengujian memakai indikator yang sama, p-value bersifat eksploratif. Ukuran kelompok kecil juga membatasi ketepatan inferensi.

## Menjalankan proyek

Untuk menampilkan hasil yang sudah dihitung, gunakan Node.js dan npm. Build lokal diuji pada Node 26.13.0.

```sh
npm ci
npm run dev
```

Buka alamat yang dicetak Vite. Untuk memeriksa versi produksi, jalankan `npm run build` lalu `npm run preview`. Pada Vercel atau Netlify, gunakan perintah build `npm run build` dan direktori keluaran `dist`. Font dan data tersedia lokal dalam build.

### Mengulang analisis

Gunakan R 4.5.1 atau lingkungan yang kompatibel. Letakkan sembilan workbook di folder `data/` atau arahkan variabel lingkungan `DATA_DIR` ke folder sumber. Berkas Excel asli tetap di komputer peneliti. Dari direktori utama, jalankan di R:

```r
install.packages(c("dplyr", "tidyr", "cluster", "factoextra", "readxl",
                   "stringr", "tibble", "psych", "FSA", "jsonlite"))
source("analysis/run.R")
```

Skrip memeriksa cakupan, kelengkapan, jumlah model, varians kumulatif, dan kesetaraan kelompok terhadap acuan 2024 sebelum menulis `public/results.json`. Jika data atau algoritme berubah, tinjau ulang pemeriksaan dan narasi bersama hasil baru. Jalankan build lagi setelah pembaruan. Lampiran berikut adalah rekaman hasil penelitian 2024.

Kesimpulan di sini disusun dari sembilan tabel dan hasil eksekusi skrip. Naskah laporan akhir belum tersedia untuk pencocokan redaksi dan penamaan profil.
