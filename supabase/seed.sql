-- ============================================================================
-- Seed Data Awal â€” Sistem Penyewaan Sepeda (Kayuh)
-- Aman dijalankan berulang kali (idempoten via ON CONFLICT DO NOTHING)
-- ============================================================================

-- 1. Categories
insert into public.categories (name, slug, code, description, sort_order)
values
  ('Mountain Bike', 'mtb', 'MTB', 'Suspensi tangguh untuk jalur menanjak dan permukaan tanah berbatu.', 1),
  ('Sepeda Lipat', 'folding', 'FLD', 'Ringkas, ringan, dan praktis untuk berkeliling area kota.', 2),
  ('City Bike', 'city', 'CTY', 'Posisi duduk tegak dan nyaman untuk perjalanan santai harian.', 3),
  ('Electric Bike', 'ebike', 'EBK', 'Bantuan kayuhan elektrik untuk rute jarak jauh tanpa cepat lelah.', 4)
on conflict (slug) do nothing;

-- 2. Bikes (Model Katalog)
insert into public.bikes (category_id, name, slug, description, specs, hourly_rate, is_active)
select
  c.id,
  v.name,
  v.slug,
  v.description,
  v.specs::jsonb,
  v.hourly_rate,
  true
from (
  values
    (
      'mtb',
      'Polygon Premier 5',
      'polygon-premier-5',
      'MTB hardtail serbaguna dengan suspensi depan 120mm dan rem cakram hidrolik.',
      '{"frame":"AL6 Alloy","gear":"16-Speed Shimano","brake":"Hydraulic Disc","wheel":"27.5 inch"}',
      25000
    ),
    (
      'mtb',
      'Thrill Cleave 3.0',
      'thrill-cleave-3',
      'Stabil di jalur semi off-road dengan geometri nyaman untuk pemula maupun rutin.',
      '{"frame":"Alloy 6061","gear":"21-Speed Shimano","brake":"Mechanical Disc","wheel":"27.5 inch"}',
      22000
    ),
    (
      'folding',
      'Element Troy X',
      'element-troy-x',
      'Sepeda lipat chromoly lincah dengan mekanisme lipat cepat di bawah 15 detik.',
      '{"frame":"Chromoly","gear":"10-Speed Sensah","brake":"Hydraulic Disc","wheel":"16 inch"}',
      20000
    ),
    (
      'city',
      'London Taxi CRB 26',
      'london-taxi-crb-26',
      'Desain klasik dengan keranjang depan dan sadel empuk untuk rute pantai atau kota.',
      '{"frame":"Hi-Ten Steel","gear":"6-Speed Shimano","brake":"V-Brake","wheel":"26 inch"}',
      18000
    ),
    (
      'ebike',
      'Polygon Kalosi Lanes Prime',
      'polygon-kalosi-lanes-prime',
      'E-bike pedal assist bertenaga dengan jangkauan hingga 60 km per pengisian daya.',
      '{"frame":"ALX Urban Alloy","motor":"250W Rear Hub","battery":"36V 10Ah","wheel":"27.5 inch"}',
      40000
    )
) as v(category_slug, name, slug, description, specs, hourly_rate)
join public.categories c on c.slug = v.category_slug
on conflict (slug) do nothing;

-- 3. Bike Units (Unit Fisik Individual)
insert into public.bike_units (bike_id, unit_code, status, notes)
select
  b.id,
  u.unit_code,
  u.status::public.unit_status,
  u.notes
from (
  values
    ('polygon-premier-5', 'MTB-001', 'available', 'Ukuran frame M, ban baru'),
    ('polygon-premier-5', 'MTB-002', 'available', 'Ukuran frame L'),
    ('thrill-cleave-3', 'MTB-003', 'available', 'Ukuran frame M'),
    ('element-troy-x', 'FLD-001', 'available', 'Warna hitam doff'),
    ('element-troy-x', 'FLD-002', 'available', 'Warna silver'),
    ('london-taxi-crb-26', 'CTY-001', 'available', 'Dilengkapi keranjang depan'),
    ('london-taxi-crb-26', 'CTY-002', 'available', 'Warna hijau botol'),
    ('polygon-kalosi-lanes-prime', 'EBK-001', 'available', 'Baterai penuh siap pakai'),
    ('polygon-kalosi-lanes-prime', 'EBK-002', 'available', 'Baterai penuh siap pakai')
) as u(bike_slug, unit_code, status, notes)
join public.bikes b on b.slug = u.bike_slug
on conflict (unit_code) do nothing;

-- 4. Payment Methods (Pembayaran Manual Bank & QRIS)
insert into public.payment_methods (code, name, type, account_number, account_holder, instructions, sort_order)
values
  ('BCA', 'Transfer Bank BCA', 'bank_transfer', '1234567890', 'Kayuh Sewa Sepeda', 'Transfer sesuai total tagihan ke rekening BCA, lalu unggah bukti transfer sebelum waktu hold habis.', 1),
  ('BRI', 'Transfer Bank BRI', 'bank_transfer', '098765432101234', 'Kayuh Sewa Sepeda', 'Transfer sesuai total tagihan ke rekening BRI, lalu unggah bukti transfer sebelum waktu hold habis.', 2),
  ('BNI', 'Transfer Bank BNI', 'bank_transfer', '1122334455', 'Kayuh Sewa Sepeda', 'Transfer sesuai total tagihan ke rekening BNI, lalu unggah bukti transfer sebelum waktu hold habis.', 3),
  ('MANDIRI', 'Transfer Bank Mandiri', 'bank_transfer', '1520012345678', 'Kayuh Sewa Sepeda', 'Transfer sesuai total tagihan ke rekening Mandiri, lalu unggah bukti transfer sebelum waktu hold habis.', 4),
  ('QRIS', 'QRIS (Semua E-Wallet & Mobile Banking)', 'qris', null, 'Kayuh Sewa Sepeda', 'Pindai kode QRIS menggunakan aplikasi pembayaran pilihan Anda, lalu unggah tangkapan layar bukti berhasil.', 5)
on conflict (code) do nothing;
