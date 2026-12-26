PANDUAN INFOGRAFIS MATHVERSE

Alur Admin terbaru:
1. Buka Admin MathVerse melalui XAMPP (jangan membuka admin/index.html dengan file://).
2. Pilih menu Infografis > Tambah Infografis.
3. Pilih topik, isi judul dan deskripsi, lalu pilih gambar JPG, PNG, atau WebP (maksimal 10 MB).
4. Pratinjau gambar akan muncul. Klik Simpan Konten.
5. File diunggah ke Supabase Storage bucket `infografis` dan URL publiknya disimpan pada record `contents` dengan content_type `infographics`.
6. Setelah diperiksa, klik Publikasikan pada kartu infografis.

Persyaratan Supabase:
- Bucket Storage harus bernama persis `infografis`.
- Bucket harus Public agar gambar dapat dilihat pengunjung tanpa login.
- Upload dari Admin tetap memerlukan sesi Admin yang aktif dan kebijakan Storage INSERT yang sesuai.
- Jangan pernah menaruh service_role/secret key di browser atau assets/supabase-config.js.

Jika upload dari Admin mendapat pesan RLS/policy/permission, buka Supabase > Storage > Policies dan pastikan hanya akun Admin yang diizinkan mengunggah ke bucket infografis. Jangan menonaktifkan RLS atau memberi izin upload publik.

Format yang diterima: image/jpeg, image/png, image/webp. Batas ukuran antarmuka: 10 MB.

Catatan: Mengganti gambar akan mengunggah file baru. File lama di Storage tidak otomatis dihapus agar tidak merusak gambar yang mungkin masih dipakai konten lain. Hapus file lama secara manual setelah memastikan tidak digunakan.
