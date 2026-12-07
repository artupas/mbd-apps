# PRD Aplikasi Administrasi Kelas Basket

**Versi 0.3 · Draf**

## Tujuan

Admin dapat mengelola siswa dan mencatat SPP dari satu tempat. Pelatih dapat mencatat kehadiran per sesi dan memperbarui jadwal kelasnya. Orang tua dapat melihat kapan dan di mana latihan berlangsung serta siapa yang bisa dihubungi.

## Pengguna dan akses

| Pengguna | Kebutuhan |
|---|---|
| Admin | Kelola profil siswa, data pelatih, absensi, pembayaran SPP, jadwal, dan kontak jadwal. |
| Pelatih | Lihat daftar siswa kelas yang ditangani, isi absensi, dan ubah jadwal kelas yang ditangani. |
| Orang tua atau wali | Buka tautan jadwal tanpa login untuk melihat jadwal per KU, status sesi, lokasi, dan kontak admin. |

Tampilan jadwal untuk orang tua hanya memuat informasi latihan dan kontak admin. Profil anak, daftar hadir, dan pembayaran tersedia sesuai hak akses internal. Untuk mendukung pemilihan pelatih saat absensi, admin dapat mengelola daftar nama pelatih dan penugasan mereka per kelas.

## 1. Database siswa

**Alur.** Admin membuka daftar siswa, memilih Tambah Siswa, mengisi data, memeriksa saran KU, memilih KU aktif bila diperlukan, lalu menyimpan.

| Data | Perilaku |
|---|---|
| Nama lengkap dan nama panggilan | Dua kolom terpisah. Daftar kelas menampilkan nama lengkap dan panggilan agar pelatih mudah mengenali siswa. |
| Tempat dan tanggal lahir | Tempat lahir dan tanggal lahir dicatat terpisah. Tanggal lahir harus valid dan tidak boleh di masa depan. |
| Kelompok umur | Sistem menyarankan KU dari usia siswa pada tanggal pendaftaran dan rentang usia KU aktif. Operator dapat memilih KU aktif lain. |
| Alamat dan asal sekolah | Diisi oleh admin dan dapat diperbarui. |
| Nama dan nomor orang tua atau wali | Dua kolom terpisah. Nomor disimpan sebagai nomor kontak agar angka nol di depan tetap tampil. |

Admin dapat mencari siswa berdasarkan nama, menyaring berdasarkan KU, dan memperbarui profil. Admin dapat membuat dan mengelola KU serta menentukan nama, batas usia minimum, batas usia maksimum, dan status aktif. KU-9, KU-12, dan KU-15 dapat menjadi data awal. Rentang usia hanya menentukan saran. Jika satu KU cocok, sistem memilihnya sebagai nilai awal. Jika tidak ada yang cocok atau beberapa KU cocok, operator memilih sendiri.

### Riwayat keanggotaan KU

- KU yang dipilih menjadi kelas latihan siswa. Draf awal menggunakan satu keanggotaan aktif per siswa pada satu tanggal.
- Saat siswa pindah, operator menentukan tanggal efektif. Keanggotaan lama berakhir sehari sebelumnya dan keanggotaan baru mulai pada tanggal efektif. Periode satu siswa tidak boleh tumpang tindih.
- Perpindahan di tengah tahun dan pergantian tahun memakai alur yang sama. Siswa yang tetap di KU yang sama melanjutkan keanggotaannya. Ulang tahun dan perubahan rentang usia tidak memindahkan siswa otomatis.
- Profil siswa menampilkan KU aktif dan riwayat KU beserta tanggal berlaku. KU yang pernah digunakan dapat dinonaktifkan dari pilihan baru dan tetap tersedia pada riwayat.

**Kriteria penerimaan**

- Jika sistem menyarankan KU-12 dan operator memilih KU-15, siswa tercatat sebagai anggota KU-15 dan tetap dapat dipilih saat mencatat SPP.
- Perpindahan efektif 1 Juli menutup keanggotaan sebelumnya pada 30 Juni. Profil tetap menampilkan kedua periode.

## 2. Absensi harian

**Alur.** Pilih tanggal latihan dan kelas → buka sesi pada tanggal itu → pilih pelatih yang memimpin → centang siswa yang hadir → simpan.

- Tanggal awal adalah hari ini. Saat absensi pertama kali diisi, daftar siswa mengikuti keanggotaan KU pada tanggal sesi. Setelah disimpan, daftar peserta dan status hadir tersimpan bersama sesi. Perpindahan KU berikutnya tidak mengubah catatan tersebut. Jika ada dua sesi pada hari yang sama, pengguna memilih sesi yang dimaksud.
- Pelatih dipilih dari daftar pelatih untuk kelas tersebut. Pelatih yang memimpin tersimpan bersama catatan absensi.
- Sebelum disimpan, sesi berstatus Belum Diisi. Setelah disimpan, siswa yang dicentang tercatat Hadir dan siswa lainnya tercatat Tidak Hadir.
- Setiap sesi memiliki satu catatan absensi. Admin atau pelatih yang berwenang membuka catatan yang sama untuk koreksi. Sesi berstatus Libur ditandai pada daftar dan tidak menerima absensi baru.

**Kriteria penerimaan**

- Pada sesi dengan 12 siswa, mencentang 9 siswa lalu menyimpan menghasilkan 9 Hadir dan 3 Tidak Hadir, dengan tanggal, kelas, dan pelatih yang sesuai.
- Siswa yang pindah dari KU-12 ke KU-15 efektif 1 Juli tetap muncul di daftar KU-12 pada sesi 28 Juni walaupun absensinya diisi 3 Juli.
- Membuka sesi yang sudah dicatat menampilkan centang sebelumnya. Menyimpan koreksi memperbarui catatan sesi yang sama.

## 3. Pembayaran SPP

**Alur.** Pilih siswa → isi tanggal pembayaran → pilih bulan dan tahun yang dibayar → isi total pembayaran → periksa alokasi per bulan → simpan.

- SPP dicatat sebagai tagihan per siswa per bulan. Pilihan cepat mengisi tiga bulan berurutan dari bulan awal. Operator dapat memilih satu bulan atau beberapa bulan, termasuk bulan yang tidak berurutan dan periode lintas tahun.
- Admin menetapkan tarif default dan dapat menyesuaikan tagihan siswa tertentu. Setiap tagihan yang sudah tercatat menyimpan nominalnya sendiri. Perubahan tarif default berlaku untuk tagihan berikutnya.
- Tanggal pembayaran mencatat kapan uang diterima. Total pembayaran dicatat dalam rupiah dan wajib lebih dari nol. Sebelum menyimpan, tampilkan pembagian pembayaran per bulan dan izinkan operator menyesuaikannya. Jumlah alokasi harus sama dengan total pembayaran.
- Beberapa transaksi dapat dialokasikan ke tagihan yang sama. Status Belum Bayar, Sebagian, dan Lunas dihitung dari total alokasi terhadap nominal tagihan. Riwayat siswa menampilkan tanggal bayar, transaksi, dan rincian per bulan.

**Kriteria penerimaan**

- Satu pembayaran dapat mencakup Januari dan Maret meski Februari sudah lunas. Alokasi tercatat pada dua tagihan yang dipilih.
- Dua pembayaran sebagian untuk tagihan yang sama terakumulasi. Ketika jumlahnya mencapai nominal tagihan, status menjadi Lunas dan kedua transaksi tetap tampil.
- Pembayaran untuk Desember hingga Februari menampilkan bulan dan tahun yang tepat pada tiap alokasi.

## 4. Jadwal kelas dan tempat latihan

**Alur melihat jadwal.** Buka tautan jadwal dari grup WhatsApp tanpa login → pilih KU aktif → lihat hari, jam, lokasi latihan, status sesi jika ada perubahan, dan kontak admin.

**Alur memperbarui jadwal.** Admin atau pelatih kelas memilih sesi berdasarkan tanggal, memilih Libur atau Pindah Tempat, mengisi lokasi baru jika pindah, lalu menyimpan. Jadwal yang ditampilkan kepada orang tua langsung mengikuti perubahan yang tersimpan.

- Satu tautan jadwal dapat disalin dan dibagikan melalui grup WhatsApp. Halaman bisa dibuka dari ponsel tanpa akun dan hanya menampilkan jadwal serta kontak admin yang ditunjuk.
- Admin mengelola jadwal rutin tiap kelas, termasuk hari latihan, jam, lokasi, nama kontak admin, dan nomor yang bisa dihubungi.
- Perubahan satu sesi berlaku pada tanggal yang dipilih. Untuk sesi libur, tampilkan label Libur pada jadwal. Untuk sesi pindah, tampilkan label Pindah Tempat beserta lokasi pengganti.
- Admin dapat mengubah jadwal rutin bila perubahan berlaku untuk sesi mendatang secara permanen. Pelatih dapat mengubah sesi kelas yang ditangani.

**Kriteria penerimaan**

- Orang tua dapat membuka tautan dari WhatsApp, memilih KU, dan melihat jadwal tanpa login. Profil siswa, daftar peserta, absensi, dan SPP hanya dapat diakses melalui halaman internal sesuai hak akses.
- Jika latihan KU-12 hari Sabtu dipindah untuk satu tanggal, orang tua melihat lokasi baru pada tanggal itu. Sabtu berikutnya mengikuti lokasi rutin.
- Jika sesi KU-15 ditandai Libur, statusnya terlihat di jadwal orang tua beserta kontak admin. Pelatih KU-9 tidak dapat mengubah sesi KU-15 tanpa penugasan.

## Asumsi versi awal

- Satu keanggotaan KU aktif per siswa pada satu tanggal. Kebutuhan latihan rutin di dua KU sekaligus masih terbuka.
- Usia pada tanggal pendaftaran dipakai untuk menghitung saran awal KU.

## Stack dan arsitektur

| Komponen | Peran |
|---|---|
| Laravel | Routing, autentikasi, hak akses, validasi, dan aturan bisnis siswa, absensi, SPP, serta jadwal. |
| Inertia | Menghubungkan route dan controller Laravel dengan halaman React dalam satu proyek. |
| React | Halaman dan interaksi untuk admin, pelatih, dan tampilan jadwal orang tua. |
| shadcn/ui | Komponen antarmuka untuk formulir, tabel, dialog, serta tampilan status. |

Pilihan database dan versi tiap komponen masih terbuka.
