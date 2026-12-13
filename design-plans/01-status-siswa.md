# Samakan status siswa pada filter absensi

Written against: 2893c0ca1832a0c25c85cc4b3b2df0fdba991187 + perubahan lokal, termasuk berkas yang belum dilacak Git. Gunakan kondisi workspace saat audit.

## Evidence chain

- Surface: `/attendance` pada aplikasi Magetan Basketball Development.
- Problem: Filter menyebut “Belum hadir”, sedangkan baris dan ringkasan menyebut “Tidak hadir” untuk siswa yang sama.
- Design evidence: Index.tsx baris 84, 110, 247, 271 dan 288 memakai daftar present_student_ids yang sama. AttendanceController.php baris 216 dan 239 menyimpan status absent untuk siswa di luar daftar itu.
- Owner: `resources/js/Pages/Attendance/Index.tsx`.
- Scope and affected surfaces: `routes/web.php` → `app/Http/Controllers/AttendanceController.php` → `resources/js/Pages/Attendance/Index.tsx` melalui Inertia.
- Uncertainty: Audit berdasarkan kode. Tampilan di browser perlu diperiksa setelah implementasi.

## Design decision

Gunakan “Tidak hadir” untuk filter agar sama dengan status pada baris siswa.

## Reuse

- Button dengan varian outline dan default di resources/js/components/ui/button.tsx.
- Exemplar: `resources/js/Pages/Attendance/Index.tsx:271`.

## Changes

1. `resources/js/Pages/Attendance/Index.tsx`
   - Change: Ganti hanya teks tombol pada baris 247 menjadi “Tidak hadir (${absentCount})” dalam template literal yang sudah ada.
   - Preserve: Pertahankan “Lihat semua” ketika filter aktif, angka dinamis, pencarian dan logika penyimpanan.
   - Verify: Dengan 3 siswa tidak hadir, tombol bertuliskan “Tidak hadir (3)”. Aktifkan filter, tandai satu siswa hadir, lalu pilih “Lihat semua”. Angka kini 2. Uji juga ketika semua hadir.

## Scope

- Inherit: Admin dan pelatih yang berhak membuka halaman ini.
- Verify: Sesi baru dan sesi dalam mode koreksi.
- Exclude: Perubahan data, hak akses, perhitungan, tema dan komponen global.

## Validation

- Product: Dengan 3 siswa tidak hadir, tombol bertuliskan “Tidak hadir (3)”. Aktifkan filter, tandai satu siswa hadir, lalu pilih “Lihat semua”. Angka kini 2. Uji juga ketika semua hadir.
- Interface: Periksa lebar 375 px dan 1280 px. Pastikan label terbaca penuh dan kontrol tetap dapat dipakai.
- System: Gunakan komponen saat ini tanpa menambahkan varian atau dependensi.
- Repository: `node_modules/.bin/tsc --noEmit` dan `npm run build` harus selesai tanpa kesalahan.

## Stop conditions

- Hentikan bila sumber label sudah berubah atau perubahan memerlukan perubahan makna status, data, atau perilaku di luar cakupan.

## Design documentation

- After acceptance and validation: Tidak ada pembaruan dokumentasi desain.
