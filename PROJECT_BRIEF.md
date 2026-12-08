# Project Brief: TERMA

Tanggal: 25 Oktober 2026  
Nama lengkap: Thermal Exposure Risk Management Assistant  
Kategori: aplikasi web pengelolaan paparan panas kerja  
Fokus: simulasi pekerjaan HSE harian di proyek Engineering & Construction  
Status: demo frontend interaktif dengan data sintetis, belum untuk penggunaan operasional nyata

## 1. Ringkasan proyek

TERMA membantu tim HSE (Health, Safety, and Environment) mengubah data pekerja, penugasan, riwayat adaptasi terhadap panas, dan pengukuran lingkungan menjadi rencana kerja-istirahat yang dapat ditinjau dan ditindaklanjuti.

Produk menghubungkan tiga tahap utama: HSE meninjau dan menyetujui rencana, mandor menerima instruksi dan melaporkan pelaksanaan, lalu HSE memverifikasi hasilnya. Setiap tahap memiliki konteks, status, dan riwayat yang dapat ditelusuri.

Versi saat ini dirancang untuk memperagakan alur tersebut secara menyeluruh pada satu lokasi proyek. Seluruh identitas, pengukuran, prakiraan, dan catatan operasional yang disediakan adalah data simulasi.

**Pesan utama:** dari data paparan panas menjadi rencana kerja dan tindak lanjut yang jelas, dalam satu ruang kerja.

## 2. Masalah yang ingin diselesaikan

TERMA berangkat dari kebutuhan untuk menyatukan informasi dan tindak lanjut yang berpotensi terpisah antara HSE dan mandor:

- Data pekerja, penugasan, kehadiran, dan pengukuran lingkungan perlu dibaca bersama sebelum menyusun rencana.
- Kondisi setiap zona dan kebutuhan adaptasi pekerja tidak selalu sama.
- Data yang belum tersedia atau sudah kedaluwarsa harus terlihat, bukan dianggap aman.
- Instruksi yang telah disampaikan belum tentu sudah diakui, dilaksanakan, atau diverifikasi.
- Tim membutuhkan jejak keputusan untuk mengetahui dasar rencana dan hasil tindak lanjutnya.

Poin-poin ini merupakan konteks masalah produk, bukan klaim hasil riset pengguna atau bukti dampak lapangan.

## 3. Tujuan dan nilai produk

- Membantu HSE menentukan prioritas pekerjaan hari ini.
- Menampilkan alasan di balik status dan rencana, bukan hanya angka atau indikator warna.
- Memisahkan kualitas data lingkungan dari status tindakan yang diperlukan.
- Memperjelas pembagian tanggung jawab antara HSE, mandor, dan petugas data.
- Menghubungkan persetujuan, instruksi, laporan pelaksanaan, dan verifikasi dalam satu alur.
- Menyediakan simulasi yang mudah dipahami, dicoba ulang, dan digunakan untuk evaluasi produk.

TERMA bukan alat diagnosis, prediksi kesehatan personal, pengganti penilaian HSE, atau pemberi izin medis untuk bekerja. Manfaat operasionalnya masih perlu divalidasi sebelum penerapan nyata.

## 4. Pengguna dan tanggung jawab

### HSE

Meninjau kondisi zona, kelengkapan data, dan kebutuhan adaptasi pekerja; menyusun serta menyetujui rencana; kemudian memverifikasi laporan tindakan. Pengguna contoh: Ratna.

### Mandor

Mengakses instruksi untuk regunya, memberikan pengakuan penerimaan, melaporkan pelaksanaan dan hambatan, serta mencatat tindak lanjut. Pengguna contoh: Budi untuk Regu Cor dan Sari untuk Regu Bekisting.

### Petugas data

Memasukkan dan memvalidasi data pendukung melalui alur yang sesuai dengan kewenangannya. Pengguna contoh: Tono.

Pemilih pengguna memungkinkan seluruh peran dicoba dalam satu browser. Fitur ini adalah sarana simulasi, bukan mekanisme login atau autentikasi.

## 5. Alur kerja utama

1. **Memahami produk.** Pengguna membuka landing page untuk mengenal tujuan TERMA dan pembagian peran.
2. **Meninjau hari kerja.** HSE membuka dashboard, memilih tanggal, zona, dan interval untuk melihat kondisi serta pekerjaan yang membutuhkan perhatian.
3. **Melengkapi data.** Pengguna yang berwenang meninjau data pekerja, penugasan, kehadiran, adaptasi, dan pengukuran WBGT/ISBB.
4. **Menyusun rencana.** Sistem menggunakan aturan deterministik untuk menghasilkan rencana dan alasan pembatasannya. Batas harian dan batas interval diperiksa secara terpisah.
5. **Memberikan persetujuan.** HSE meninjau rencana sebelum instruksi dibagikan kepada mandor.
6. **Menyampaikan instruksi.** Ringkasan per regu dapat dipratinjau dan disalin. Pencatatan pembagian instruksi tidak berarti pesan benar-benar terkirim melalui layanan eksternal.
7. **Melaporkan pelaksanaan.** Mandor mengakui instruksi dan mencatat tindakan atau hambatan regunya.
8. **Memverifikasi dan melaporkan.** HSE meninjau hasil pelaksanaan, melakukan verifikasi, dan membuka laporan untuk dokumentasi.

## 6. Fitur dan halaman yang tersedia

- **Landing page (`/`):** pengantar produk, ilustrasi proyek, penjelasan fitur, alur peran, dan akses menuju demo.
- **Dashboard (`/ringkasan`):** prioritas kerja harian, pemantauan zona, pilihan interval, bacaan lingkungan, navigasi sidebar, dan tur opsional Driver.js.
- **Pekerja & data (`/impor`):** pengelolaan data contoh dan impor CSV dengan validasi, serta akses ke profil pekerja.
- **Adaptasi dan paparan (`/paparan`):** konteks riwayat paparan dan kebutuhan peninjauan adaptasi pekerja.
- **Pengukuran (`/pengukuran`):** bacaan WBGT/ISBB beserta sumber, waktu, dan kualitas datanya.
- **Rencana (`/rencana`):** rencana kerja-istirahat, alasan keputusan, dan alur persetujuan HSE.
- **Instruksi (`/instruksi`):** ringkasan per regu, pratinjau pesan, salin instruksi, dan pencatatan pembagian.
- **Tindakan (`/tindakan`):** pengakuan instruksi, laporan mandor, dan verifikasi HSE.
- **Laporan (`/laporan`):** ringkasan hasil dan dokumentasi yang dapat dicetak melalui browser.
- **Panduan (`/panduan`):** penjelasan penggunaan dan konteks peran dalam simulasi.
- **Detail pekerja dan regu (`/pekerja/[kode]`, `/regu/[kode]`):** informasi terfokus sesuai objek yang dipilih.

Fitur pendukung mencakup pencarian global, penyimpanan lokal, navigasi responsif, dan skema zona interaktif. Peta Mapbox bersifat opsional; tanpa token, skema simulasi tetap dapat digunakan.

## 7. Prinsip keputusan dan penyajian data

Mesin aturan menggunakan logika yang dapat dijelaskan, bukan model machine learning. Empat status tindakan utama adalah:

- **Rencana tersedia:** tersedia alokasi yang memenuhi batas pada aturan simulasi.
- **Adaptasi diperlukan:** pekerja memerlukan pengaturan paparan sesuai proses adaptasi yang ditinjau.
- **Tinjau HSE:** data atau konteks belum memadai untuk melanjutkan keputusan.
- **Batasi atau pindahkan pekerjaan:** kondisi memerlukan pembatasan atau perubahan rencana.

Status tersebut bukan pernyataan bahwa pekerja sehat atau bebas risiko. Kualitas sumber, seperti replay, prakiraan saja, kedaluwarsa, atau tidak tersedia, ditampilkan secara terpisah. Kekurangan data tidak boleh menghasilkan kesan siap bekerja tanpa peninjauan.

Aturan ambang yang ada di kode masih berupa fixture untuk demonstrasi dan belum disahkan untuk operasi nyata. Brief ini tidak menetapkan batas keselamatan atau panduan medis.

## 8. Data dan skenario demo

Data contoh tersedia otomatis pada kunjungan pertama dan mengikuti tanggal awal demo. Cakupannya meliputi:

- Satu lokasi proyek, dua regu, dan tiga zona kerja.
- Delapan pekerja fiktif dan empat pengguna contoh dengan tiga jenis peran.
- Riwayat kehadiran, penugasan, dan contoh konfirmasi adaptasi.
- Bacaan WBGT replay sintetis dan prakiraan simulasi, bukan cuaca langsung.
- Contoh rencana, persetujuan, instruksi, laporan, serta verifikasi.

Zona Bekisting sengaja tidak memiliki bacaan WBGT dalam seed untuk memperlihatkan respons terhadap data yang belum tersedia. Koordinat peta juga fiktif dan tidak menunjukkan lokasi pekerja sebenarnya.

Untuk presentasi, gunakan satu rangkaian sederhana: buka dashboard sebagai Ratna, tinjau rencana, lanjutkan instruksi untuk satu regu, ganti ke mandor terkait untuk melaporkan tindakan, lalu kembali ke Ratna untuk verifikasi dan laporan.

## 9. Arah UI dan UX

Antarmuka diarahkan menjadi aplikasi profesional yang mudah dipahami oleh pengguna operasional:

- Tema biru dengan sidebar navy, latar ruang kerja putih, dan panel netral.
- Biru utama `#285EA8` untuk identitas dan tindakan utama; warna peringatan serta pembatasan tetap dibedakan sesuai maknanya.
- Tipografi Manrope dan Inter dengan hierarki judul, informasi utama, dan penjelasan pendukung yang jelas.
- Landing page menjelaskan konteks produk; dashboard berfokus pada pekerjaan yang perlu dilakukan.
- Visual zona membantu memahami lokasi kerja tanpa memberi kesan adanya pelacakan langsung.
- Label, alasan keputusan, dan status data menyertai warna sehingga informasi tidak bergantung pada warna saja.
- Navigasi responsif, dukungan keyboard, dan tur yang dapat dilewati atau diulang membantu proses pengenalan.

Rincian token dan aturan visual terdapat di [DESIGN.md](DESIGN.md).

## 10. Implementasi teknis saat ini

- **Frontend:** Next.js 15 App Router, React 19, dan TypeScript.
- **Antarmuka:** Tailwind CSS 4, shadcn/ui, Radix UI, dan Lucide.
- **Tur dashboard:** Driver.js.
- **Peta opsional:** Mapbox GL dengan fallback skema zona.
- **Logika aplikasi:** mesin aturan dan alur simulasi berjalan di frontend.
- **Penyimpanan:** localStorage browser dengan ruang data demo `terma-demo-v2`.
- **Pengujian:** Vitest untuk logika dan skrip smoke test browser untuk alur serta antarmuka.

Dokumen arsitektur menjelaskan rencana backend FastAPI dan PostgreSQL. Skema SQL sudah tersedia di repository, tetapi belum terhubung ke frontend. Rencana arsitektur tidak boleh disamakan dengan fitur produksi yang sudah berjalan.

## 11. Batasan dan kebutuhan menuju produksi

Demo saat ini belum menyediakan autentikasi nyata, otorisasi server, sinkronisasi antarperangkat, atau audit log yang terlindungi dari perubahan di browser. Tidak ada integrasi sensor langsung, data cuaca langsung, pelacakan pekerja, maupun pengiriman pesan otomatis.

Sebelum digunakan dengan data pekerja nyata, pengembangan lanjutan perlu mencakup:

1. Validasi kebutuhan dan uji kegunaan bersama HSE serta mandor.
2. Peninjauan dan pengesahan aturan oleh pihak yang berwenang.
3. Integrasi API, database, autentikasi, dan otorisasi per lokasi serta regu.
4. Perlindungan data, kebijakan akses dan retensi, backup, serta audit server.
5. Integrasi sumber pengukuran dan kanal komunikasi dengan bukti status yang dapat diverifikasi.
6. Pengujian keamanan, reliabilitas, aksesibilitas, dan operasional sebelum pilot lapangan.

Daftar ini adalah usulan tahap berikutnya, bukan komitmen jadwal atau fitur yang sudah selesai. Jangan memasukkan data operasional nyata ke ruang demo.

## 12. Kriteria keberhasilan demo

- Pengguna memahami tujuan TERMA dan peran masing-masing sebelum memulai simulasi.
- HSE dapat menemukan prioritas, memahami alasan status, dan meninjau rencana.
- Alur persetujuan, instruksi, laporan mandor, dan verifikasi dapat dicoba secara berurutan.
- Kondisi data hilang atau kedaluwarsa terlihat jelas dan memicu peninjauan.
- Data simulasi tetap tersedia setelah refresh pada browser yang sama selama penyimpanan lokal tersedia.
- Label demo dan batasan integrasi terlihat, tanpa klaim pengiriman, lokasi, atau pengukuran langsung yang tidak terjadi.
- Navigasi dan kontrol utama dapat digunakan pada desktop serta perangkat seluler.

Kriteria tersebut merupakan acuan evaluasi produk. Belum ada klaim penurunan insiden atau peningkatan produktivitas yang terukur di lapangan.

## 13. Menjalankan proyek

Jalankan dari direktori utama repository:

```bash
cd web
npm install
npm run dev -- --hostname 127.0.0.1 --port 3001
```

Buka `http://127.0.0.1:3001` untuk landing page atau `http://127.0.0.1:3001/ringkasan` untuk dashboard. Token Mapbox tidak diperlukan untuk mencoba skema zona.

## 14. Referensi internal

- [README.md](README.md): arsitektur yang direncanakan dan catatan penggunaan frontend.
- [PRODUCT.md](PRODUCT.md): tujuan, batasan, dan prinsip produk.
- [DESIGN.md](DESIGN.md): sistem desain dan token visual terkini.
- [web/README.md](web/README.md): menjalankan frontend serta konfigurasi peta.
- [web/src/lib/config.ts](web/src/lib/config.ts): peran, regu, zona, tugas, dan aturan fixture.
- [web/src/lib/seed-data.ts](web/src/lib/seed-data.ts): sumber data sintetis demo.
- [web/src/lib/rules.ts](web/src/lib/rules.ts): logika keputusan simulasi.
- [web/src/lib/store.tsx](web/src/lib/store.tsx): alur tindakan dan penyimpanan browser.
- [db/schema.sql](db/schema.sql): rancangan struktur database.
