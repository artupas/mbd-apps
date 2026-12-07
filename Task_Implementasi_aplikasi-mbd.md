# Task Implementasi Aplikasi Administrasi Kelas Basket

Acuan PRD v0.3. Stack Laravel, Inertia, React, dan shadcn/ui dalam satu proyek. Setiap kotak centang dapat dijadikan satu task.

| Urutan | Task | Dependensi |
|---|---|---|
| 1 | T01–T02 Fondasi | — |
| 2 | T03–T06 Siswa, KU, dan pelatih | Fondasi |
| 3 | T07–T09 Jadwal dan tautan publik | Master KU dan penugasan pelatih |
| 4 | T10–T11 Absensi | Keanggotaan, penugasan, dan sesi latihan |
| Paralel setelah tahap 2 | T12–T14 SPP | Fondasi dan data siswa |
| Terakhir | T15 Verifikasi rilis | Seluruh fitur |

## Fondasi

- [x] **T01 — Siapkan proyek dan navigasi.** Pilih database dan versi komponen. Siapkan Laravel, Inertia, React, shadcn/ui, konfigurasi lokal, migrasi, dan navigasi internal. **Selesai jika** proyek bisa dijalankan dari petunjuk lokal dan Laravel dapat merender halaman React melalui Inertia.
- [x] **T02 — Terapkan login dan hak akses.** Siapkan akun admin dan pelatih. Admin mengelola data internal. Pelatih melihat daftar siswa, mencatat absensi, dan mengubah sesi pada KU penugasannya. Pisahkan akses jadwal publik. **Selesai jika** akses langsung melalui URL tetap mengikuti hak akses dan data internal meminta login.

## Siswa, KU, dan pelatih

- [x] **T03 — Buat master KU dinamis.** Admin dapat membuat, mengubah, dan menonaktifkan KU dengan nama serta batas usia minimum dan maksimum. Validasi rentang. Pertahankan KU nonaktif pada riwayat. **Selesai jika** KU baru muncul di pilihan kelas tanpa perubahan kode dan KU nonaktif hilang dari pilihan baru.
- [x] **T04 — Buat database siswa dan saran KU.** Buat daftar, pencarian nama, filter KU, profil, tambah, dan edit. Simpan nama lengkap, panggilan, tempat dan tanggal lahir, alamat, sekolah, nama wali, dan nomor wali. Validasi tanggal lahir dan pertahankan angka nol di depan nomor. Hitung usia pada tanggal pendaftaran. Pilih otomatis jika satu KU aktif cocok. Jika nol atau lebih dari satu cocok, operator memilih. **Selesai jika** operator dapat mengganti saran KU-12 ke KU-15 lalu menyimpan siswa di KU-15.
- [x] **T05 — Buat riwayat keanggotaan bertanggal.** Simpan KU awal saat pendaftaran. Saat pindah, tutup keanggotaan lama sehari sebelum tanggal efektif dan mulai keanggotaan baru pada tanggal efektif dalam satu transaksi. Cegah periode tumpang tindih. Tampilkan KU aktif dan riwayat pada profil. Ulang tahun dan perubahan rentang KU hanya memengaruhi saran. **Selesai jika** siswa yang pindah efektif 1 Juli tercatat di KU lama pada 30 Juni dan KU baru pada 1 Juli. Alur yang sama berlaku saat ganti tahun.
- [x] **T06 — Buat daftar dan penugasan pelatih.** Admin dapat mengelola pelatih dan menentukan KU yang ditangani. Gunakan penugasan untuk pilihan pelatih sesi dan pembatasan akses. **Selesai jika** pelatih muncul pada pilihan KU yang sesuai dan tidak dapat mengelola KU di luar penugasan.

## Jadwal latihan

- [x] **T07 — Buat jadwal rutin dan sesi bertanggal.** Kelola hari, jam, lokasi, dan kontak admin per KU. Beri setiap sesi identitas tersendiri, termasuk saat ada dua sesi pada tanggal yang sama. Berlakukan perubahan jadwal rutin untuk sesi mendatang dan pertahankan identitas sesi yang sudah dipakai absensi. **Selesai jika** dua sesi pada tanggal yang sama bisa dipilih secara terpisah.
- [x] **T08 — Buat perubahan sesi.** Admin dan pelatih yang ditugaskan dapat menandai Libur atau Pindah Tempat untuk tanggal tertentu. Wajibkan lokasi pengganti saat pindah. Tampilkan status pada jadwal internal dan publik. **Selesai jika** perubahan Sabtu ini terlihat, sementara Sabtu berikutnya mengikuti jadwal rutin.
- [x] **T09 — Buat tautan jadwal tanpa login.** Buat satu URL yang bisa disalin ke grup WhatsApp. Optimalkan tampilan HP dengan pilihan KU aktif, hari dan jam, lokasi, status perubahan, dan kontak admin yang ditunjuk. **Selesai jika** tautan terbuka dari WhatsApp tanpa akun dan respons publik hanya memuat informasi jadwal serta kontak yang ditunjuk.

## Absensi harian

- [x] **T10 — Buat formulir absensi.** Gunakan tanggal hari ini sebagai nilai awal. Pengguna memilih tanggal, KU, sesi, dan pelatih yang memimpin. Ambil daftar anggota dari tanggal sesi untuk absensi baru. Tampilkan nama lengkap dan panggilan, status Belum Diisi, serta tanda Libur. Blokir absensi baru untuk sesi Libur. **Selesai jika** siswa yang pindah 1 Juli muncul di sesi KU lama pada 28 Juni meski formulir dibuka 3 Juli.
- [x] **T11 — Simpan dan koreksi absensi.** Simpan satu absensi per sesi beserta pelatih, daftar peserta, dan status tiap siswa. Centang berarti Hadir dan sisanya Tidak Hadir. Saat koreksi, buka kembali daftar serta centang yang sudah tersimpan. Cegah catatan ganda saat Simpan dikirim ulang. **Selesai jika** 9 centang dari 12 peserta menghasilkan 9 Hadir dan 3 Tidak Hadir. Perpindahan KU berikutnya tidak mengubah daftar lama.

## Pembayaran SPP

- [x] **T12 — Buat tarif dan tagihan bulanan.** Admin dapat menetapkan tarif default dan menyesuaikan tagihan siswa tertentu. Simpan satu tagihan per siswa, bulan, dan tahun beserta nominalnya. **Selesai jika** tarif baru berlaku pada tagihan berikutnya dan nominal tagihan lama tetap tercatat.
- [x] **T13 — Buat formulir pembayaran dan alokasi.** Pilih siswa, isi tanggal penerimaan, pilih bulan dan tahun, lalu isi total rupiah. Sediakan pilihan cepat tiga bulan berurutan dan pilihan manual untuk bulan terpisah. Tampilkan usulan alokasi yang bisa dikoreksi. Validasi nominal positif, tagihan milik siswa terpilih, dan jumlah alokasi sama dengan total. Simpan transaksi dan alokasi secara utuh. **Selesai jika** satu transaksi bisa membayar Januari dan Maret, dan pilihan cepat Desember dapat melintasi tahun.
- [x] **T14 — Tampilkan status dan riwayat SPP.** Hitung Belum Bayar, Sebagian, dan Lunas dari total alokasi pada tiap tagihan. Tampilkan tanggal penerimaan, nominal tagihan, jumlah terbayar, sisa, dan rincian transaksi. Riwayat mengikuti siswa saat pindah KU. **Selesai jika** dua pembayaran sebagian tampil terpisah dan tagihan menjadi Lunas saat jumlahnya mencapai nominal tagihan.

## Verifikasi rilis

- [x] **T15 — Uji alur lintas fitur.** Buat KU, tetapkan pelatih, dan daftarkan siswa dengan pilihan KU berbeda dari saran sistem. Pindahkan siswa dan catat absensi sebelum serta sesudah tanggal efektif. Uji koreksi, sesi Libur, dan dua sesi pada hari yang sama. Ubah lokasi satu sesi dan buka tautan jadwal dari WhatsApp di HP. Catat pembayaran sebagian, pelunasan, dan transaksi lintas tahun. **Selesai jika** skenario tersebut lulus, akses lintas KU ditolak, dan halaman publik tidak memuat profil siswa, absensi, atau SPP.

## Keputusan sebelum task terkait

- **T01.** Pilih database dan versi stack.
- **T05.** Draf memakai satu KU aktif per siswa pada satu tanggal. Konfirmasi jika latihan rutin di dua KU sekaligus perlu masuk rilis awal.
- **T12–T13.** Tetapkan kapan tagihan dibuat, cara menghitung usulan alokasi awal, dan penanganan alokasi yang melebihi sisa tagihan.
