-- MIGRASI KONTEN PENGUNJUNG KE ADMIN MATHVERSE
-- Jalankan setelah SQL Tahap 4A (formula_bank) dan Tahap 5 selesai. Aman dijalankan ulang.
-- Tidak menghapus/mengubah isi tabel yang sudah ada.

insert into public.references_library(id,title,author,year,reference_type,topic_slug,url,description,status,sort_order) values ('ref-mathverse-buku-xii','Matematika untuk SMA/MA/SMK/MAK Kelas XII Edisi Revisi','Mohammad Tohir; Ahmad Choirul Anam; Ibnu Taufiq; Tista Imam Riyadi',2025,'Buku','barisan-deret','https://static.sc.cloudapp.web.id/content/pdf/bukuteks/kurikulum21/Matematika_BS_KLS_XII_Rev.pdf','Referensi utama materi Barisan dan Deret.','published',1) on conflict(id) do nothing;
insert into public.references_library(id,title,author,year,reference_type,topic_slug,url,description,status,sort_order) values ('ref-uib-mtk-ti','Matematika dalam Teknologi Informasi: Teori Abstrak atau Solusi Nyata?','M. I. A. Tresnawan',2026,'Artikel','matematika-dalam-ti','https://www.uib.ac.id/matematika-dalam-teknologi-informasi-solusi-nyata/','Artikel utama presentasi Matematika dalam Teknologi Informasi.','published',2) on conflict(id) do nothing;
insert into public.references_library(id,title,author,year,reference_type,topic_slug,url,description,status,sort_order) values ('ref-rosen-discrete','Discrete Mathematics and Its Applications','Kenneth H. Rosen',2019,'Buku','matematika-dalam-ti',null,'Referensi matematika diskrit, logika, graf, dan algoritma.','published',3) on conflict(id) do nothing;
insert into public.references_library(id,title,author,year,reference_type,topic_slug,url,description,status,sort_order) values ('ref-cormen-algorithms','Introduction to Algorithms','Thomas H. Cormen; Charles E. Leiserson; Ronald L. Rivest; Clifford Stein',2022,'Buku','matematika-dalam-ti',null,'Referensi analisis dan perancangan algoritma.','published',4) on conflict(id) do nothing;
insert into public.references_library(id,title,author,year,reference_type,topic_slug,url,description,status,sort_order) values ('ref-mml-book','Mathematics for Machine Learning','Marc Peter Deisenroth; A. Aldo Faisal; Cheng Soon Ong',2020,'Buku','matematika-dalam-ti','https://mml-book.github.io/','Buku terbuka matematika untuk machine learning.','published',5) on conflict(id) do nothing;
insert into public.references_library(id,title,author,year,reference_type,topic_slug,url,description,status,sort_order) values ('ref-bishop-prml','Pattern Recognition and Machine Learning','Christopher M. Bishop',2006,'Buku','matematika-dalam-ti',null,'Referensi pemodelan statistik dan machine learning.','published',6) on conflict(id) do nothing;
insert into public.references_library(id,title,author,year,reference_type,topic_slug,url,description,status,sort_order) values ('ref-hac','Handbook of Applied Cryptography','Alfred J. Menezes; Paul C. van Oorschot; Scott A. Vanstone',2018,'Buku','matematika-dalam-ti','https://cacr.uwaterloo.ca/hac/','Buku referensi kriptografi terapan.','published',7) on conflict(id) do nothing;
insert into public.references_library(id,title,author,year,reference_type,topic_slug,url,description,status,sort_order) values ('ref-oregan-discrete','Guide to Discrete Mathematics','G. O’Regan',2021,'Buku','matematika-dalam-ti','https://link.springer.com/book/10.1007/978-3-030-81588-2','Referensi matematika diskrit.','published',8) on conflict(id) do nothing;
insert into public.references_library(id,title,author,year,reference_type,topic_slug,url,description,status,sort_order) values ('ref-openbook-crypto','Number Theory and Cryptography','Open Book Project',null,'Modul daring','matematika-dalam-ti','https://open-book-project.github.io/mathematics/discrete_mathematics/number-theory-and-cryptography.html','Materi teori bilangan dan kriptografi.','published',9) on conflict(id) do nothing;

-- Pastikan konfigurasi alat bawaan tersedia; konfigurasi yang sudah diedit tidak ditimpa.
insert into public.math_tool_configs(kind,config_key,title,description,enabled,sort_order) values
('calculator','trig','Trigonometri','Sinus, cosinus, dan tangen sudut dalam derajat.',True,1),
('calculator','arith','Barisan aritmetika','Menentukan suku ke-n barisan aritmetika.',True,2),
('calculator','arithsum','Jumlah deret aritmetika','Menghitung jumlah n suku pertama.',True,3),
('calculator','geo','Barisan geometri','Menentukan suku ke-n barisan geometri.',True,4),
('calculator','geosum','Jumlah deret geometri','Menghitung jumlah n suku geometri.',True,5),
('calculator','quadratic','Persamaan kuadrat','Menghitung diskriminan dan akar real.',True,6),
('calculator','circle','Lingkaran','Menghitung luas dan keliling lingkaran.',True,7),
('calculator','triangle','Luas segitiga','Menghitung luas dari alas dan tinggi.',True,8),
('calculator','stats','Statistika deskriptif','Mean, median, nilai minimum, dan maksimum.',True,9),
('graph','linear','Linear','Preset fungsi linear.',True,1),
('graph','quadratic','Kuadrat','Preset fungsi kuadrat.',True,2),
('graph','sin','Sinus','Preset fungsi sinus.',True,3),
('graph','cos','Kosinus','Preset fungsi kosinus.',True,4),
('graph','exp','Eksponensial','Preset fungsi eksponensial.',True,5),
('graph','log','Logaritma','Preset fungsi logaritma.',True,6)
on conflict(kind,config_key) do nothing;

-- 20 rumus yang sebelumnya tertanam di JavaScript pengunjung.
insert into public.formula_bank(id,topic_slug,subchapter,title,formula_latex,explanation,variables,example,material_content_id,sort_order,status,created_at,updated_at) values
('formula-seed-01','barisan-deret',null,'Suku ke-n aritmetika','U_n = a + (n-1)d','a: suku pertama; d: beda; n: nomor suku.','[]','a=3, d=2, n=5 → U₅=3+4(2)=11.',null,1,'published',now(),now()),
('formula-seed-02','barisan-deret',null,'Jumlah n suku aritmetika','S_n = n/2 (2a + (n-1)d)','Jumlah n suku pertama barisan aritmetika.','[]','a=2, d=3, n=4 → S₄=2/2(4+9)=13.',null,2,'published',now(),now()),
('formula-seed-03','barisan-deret',null,'Suku ke-n geometri','U_n = a r^{n-1}','a: suku pertama; r: rasio; n: nomor suku.','[]','a=2, r=3, n=4 → U₄=54.',null,3,'published',now(),now()),
('formula-seed-04','barisan-deret',null,'Jumlah n suku geometri','S_n = a(r^n-1)/(r-1)','Berlaku untuk r≠1. Untuk r=1, Sₙ=na.','[]','a=2,r=2,n=4 → S₄=30.',null,4,'published',now(),now()),
('formula-seed-05','barisan-deret',null,'Deret geometri tak hingga','S_∞ = a/(1-r)','Konvergen jika |r|<1.','[]','a=8,r=1/2 → S∞=16.',null,5,'published',now(),now()),
('formula-seed-06','trigonometri',null,'Identitas Pythagoras','sin² θ + cos² θ = 1','Identitas dasar yang berlaku untuk semua sudut.','[]','Jika sin θ=0,6 maka cos² θ=0,64.',null,6,'published',now(),now()),
('formula-seed-07','trigonometri',null,'Identitas tangen','tan θ = sin θ / cos θ','Berlaku ketika cos θ≠0.','[]','sin θ=3/5 dan cos θ=4/5 → tan θ=3/4.',null,7,'published',now(),now()),
('formula-seed-08','trigonometri',null,'Aturan sinus','a/sin A = b/sin B = c/sin C','Menghubungkan sisi dengan sinus sudut di depannya.','[]','Gunakan ketika diketahui pasangan sisi-sudut berhadapan.',null,8,'published',now(),now()),
('formula-seed-09','trigonometri',null,'Aturan cosinus','c² = a² + b² - 2ab cos C','Untuk mencari sisi atau sudut pada segitiga sembarang.','[]','a=3,b=4,C=90° → c=5.',null,9,'published',now(),now()),
('formula-seed-10','matriks',null,'Determinan matriks 2×2','det(A)=ad-bc','Untuk A=[[a,b],[c,d]].','[]','A=[[2,1],[3,4]] → det(A)=5.',null,10,'published',now(),now()),
('formula-seed-11','matriks',null,'Invers matriks 2×2','A^{-1}=1/(ad-bc) [[d,-b],[-c,a]]','Invers ada jika determinan tidak sama dengan nol.','[]','Untuk matriks dengan det=5, kalikan matriks adjoin dengan 1/5.',null,11,'published',now(),now()),
('formula-seed-12','matriks',null,'Perkalian skalar matriks','kA = [ka_{ij}]','Setiap elemen matriks dikalikan skalar k.','[]','2[[1,2],[3,4]]=[[2,4],[6,8]].',null,12,'published',now(),now()),
('formula-seed-13','logika-matematika',null,'Implikasi','p → q ≡ ¬p ∨ q','Implikasi salah hanya saat p benar dan q salah.','[]','Pernyataan: jika p maka q.',null,13,'published',now(),now()),
('formula-seed-14','logika-matematika',null,'Biimplikasi','p ↔ q ≡ (p→q) ∧ (q→p)','Bernilai benar jika p dan q memiliki nilai kebenaran sama.','[]','Benar jika keduanya benar atau keduanya salah.',null,14,'published',now(),now()),
('formula-seed-15','logika-matematika',null,'Hukum De Morgan','¬(p ∧ q) ≡ ¬p ∨ ¬q','Negasi konjungsi setara dengan disjungsi negasi.','[]','“Bukan (p dan q)” setara “bukan p atau bukan q”.',null,15,'published',now(),now()),
('formula-seed-16','kalkulus-dasar',null,'Turunan pangkat','d/dx (x^n)=n x^{n-1}','Untuk n real pada domain yang sesuai.','[]','d/dx(x³)=3x².',null,16,'published',now(),now()),
('formula-seed-17','kalkulus-dasar',null,'Turunan konstanta','d/dx(c)=0','Turunan konstanta adalah nol.','[]','d/dx(7)=0.',null,17,'published',now(),now()),
('formula-seed-18','kalkulus-dasar',null,'Integral pangkat','∫x^n dx = x^{n+1}/(n+1)+C','Untuk n≠−1.','[]','∫x²dx=x³/3+C.',null,18,'published',now(),now()),
('formula-seed-19','matematika-dalam-ti',null,'Rata-rata','x̄ = (Σx_i)/n','Jumlah seluruh data dibagi banyak data.','[]','Data 2,4,6 → rata-rata 4.',null,19,'published',now(),now()),
('formula-seed-20','matematika-dalam-ti',null,'Peluang kejadian','P(A)=n(A)/n(S)','Untuk ruang sampel berhingga dengan hasil sama mungkin.','[]','Peluang angka genap pada dadu = 3/6=1/2.',null,20,'published',now(),now())
on conflict(id) do nothing;
