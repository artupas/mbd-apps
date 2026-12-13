# Tampilkan nama lengkap peran pelatih di ponsel

Written against: 2893c0ca1832a0c25c85cc4b3b2df0fdba991187 + perubahan lokal, termasuk berkas yang belum dilacak Git. Gunakan kondisi workspace saat audit.

## Evidence chain

- Surface: `/rekap-absensi` pada aplikasi Magetan Basketball Development.
- Problem: Ringkasan ponsel menulis “head” dan “asisten”, sedangkan judul kolom desktop dan rincian sesi memakai nama lengkap.
- Design evidence: Report.tsx baris 146–147 dan 156–172 menampilkan row.head dan row.assistant melalui dua cabang responsif. AttendanceReportController.php:74 mengirim nama lengkap ke dialog di Report.tsx:200.
- Owner: `resources/js/Pages/Attendance/Report.tsx`.
- Scope and affected surfaces: `routes/web.php` → `app/Http/Controllers/AttendanceReportController.php` → `resources/js/Pages/Attendance/Report.tsx` melalui Inertia.
- Uncertainty: Audit berdasarkan kode. Tampilan di browser perlu diperiksa setelah implementasi.

## Design decision

Gunakan “Head Coach” dan “Asisten Coach” untuk kedua jumlah sesi di tab Pelatih pada layar kecil.

## Reuse

- Cabang sm:hidden dalam DataTable di resources/js/components/ui/data-table.tsx dan kolom hidden sm:table-cell yang ada.
- Exemplar: `resources/js/Pages/Attendance/Report.tsx:146`.

## Changes

1. `resources/js/Pages/Attendance/Report.tsx`
   - Change: Di baris 168, ubah hanya cabang pelatih menjadi “${first} Head Coach · ${second} Asisten Coach”. Biarkan teks membungkus secara alami dalam sel nama.
   - Preserve: Pertahankan urutan angka, tab Siswa, rincian sesi, total, pencarian dan paginasi 10 baris.
   - Verify: Bandingkan pelatih dengan 2 sesi utama dan 1 sesi asisten di ponsel, desktop dan dialog. Cek nama panjang, nilai nol, angka dua digit, serta tidak adanya label ganda saat melewati breakpoint sm.

## Scope

- Inherit: Admin dan pelatih yang berhak membuka halaman ini.
- Verify: Tab Pelatih, tab Siswa dan dialog sesi.
- Exclude: Perubahan data, hak akses, perhitungan, tema dan komponen global.

## Validation

- Product: Bandingkan pelatih dengan 2 sesi utama dan 1 sesi asisten di ponsel, desktop dan dialog. Cek nama panjang, nilai nol, angka dua digit, serta tidak adanya label ganda saat melewati breakpoint sm.
- Interface: Periksa lebar 375 px dan 1280 px. Pastikan label terbaca penuh dan kontrol tetap dapat dipakai.
- System: Gunakan komponen saat ini tanpa menambahkan varian atau dependensi.
- Repository: `node_modules/.bin/tsc --noEmit` dan `npm run build` harus selesai tanpa kesalahan.

## Stop conditions

- Hentikan bila sumber label sudah berubah atau perubahan memerlukan perubahan makna status, data, atau perilaku di luar cakupan.

## Design documentation

- After acceptance and validation: Tidak ada pembaruan dokumentasi desain.
