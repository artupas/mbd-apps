# Samakan kapitalisasi status sesi

Written against: 2893c0ca1832a0c25c85cc4b3b2df0fdba991187 + perubahan lokal, termasuk berkas yang belum dilacak Git. Gunakan kondisi workspace saat audit.

## Evidence chain

- Surface: `/attendance` pada aplikasi Magetan Basketball Development.
- Problem: Sesi yang sama ditampilkan sebagai “Sudah Diisi” pada pemilih dan “Sudah diisi” pada lencana.
- Design evidence: AttendanceController.php:127–129 mengirim attendance_status ke Index.tsx:164. Lencana di Index.tsx:193–197 memakai teks lokal untuk kondisi yang sama.
- Owner: `resources/js/Pages/Attendance/Index.tsx` dan controller pengirim label.
- Scope and affected surfaces: `routes/web.php` → `app/Http/Controllers/AttendanceController.php` → `resources/js/Pages/Attendance/Index.tsx` melalui Inertia.
- Uncertainty: Audit berdasarkan kode. Tampilan di browser perlu diperiksa setelah implementasi.

## Design decision

Gunakan “Sudah diisi”, “Belum diisi”, dan “Libur” pada kedua tempat.

## Reuse

- Badge dengan varian success, warning dan danger di resources/js/components/ui/badge.tsx.
- Exemplar: `resources/js/Pages/Attendance/Index.tsx:195`.

## Changes

1. `resources/js/Pages/Attendance/Index.tsx`
   - Change: Pada baris 19, sesuaikan tipe SessionOption.attendance_status menjadi union tiga label tersebut. Pada baris 197, ganti “Belum Diisi” menjadi “Belum diisi”. Pemilih tetap membaca s.attendance_status.
   - Preserve: Pertahankan prioritas Libur, warna lencana, jam sesi dan aturan koreksi.
   - Verify: Periksa sesi kosong, sesi yang sudah diisi, dan sesi libur. Untuk setiap pilihan, teks pemilih harus sama persis dengan lencana. Cek kembali setelah menyimpan absensi.
2. `app/Http/Controllers/AttendanceController.php`
   - Change: Pada baris 129, ubah dua nilai string menjadi “Sudah diisi” dan “Belum diisi” bersamaan dengan perubahan tipe di frontend.
   - Preserve: Nama properti attendance_status dan kondisi penentuan status.
   - Verify: Periksa nilai yang diterima pemilih untuk ketiga status.

## Scope

- Inherit: Admin dan pelatih yang berhak membuka halaman ini.
- Verify: Sesi baru dan sesi dalam mode koreksi.
- Exclude: Perubahan data, hak akses, perhitungan, tema dan komponen global.

## Validation

- Product: Periksa sesi kosong, sesi yang sudah diisi, dan sesi libur. Untuk setiap pilihan, teks pemilih harus sama persis dengan lencana. Cek kembali setelah menyimpan absensi.
- Interface: Periksa lebar 375 px dan 1280 px. Pastikan label terbaca penuh dan kontrol tetap dapat dipakai.
- System: Gunakan komponen saat ini tanpa menambahkan varian atau dependensi.
- Repository: `node_modules/.bin/tsc --noEmit` dan `npm run build` harus selesai tanpa kesalahan. Jalankan `vendor/bin/pint --dirty --format agent` dan `vendor/bin/phpunit --filter=test_attendance` untuk memastikan format dan tes absensi lulus.

## Stop conditions

- Hentikan bila sumber label sudah berubah atau perubahan memerlukan perubahan makna status, data, atau perilaku di luar cakupan.

## Design documentation

- After acceptance and validation: Tidak ada pembaruan dokumentasi desain.
