# Alphy Car Beauty

> **“ Elegance in Every Detail ”**

Premium oto yıkama, 2 saatlik self-servis (kendin yıka) peron rezervasyonu, profesyonel pasta-cila & 9H seramik detailing randevuları, kişisel araç garajı ve bakım geçmişi, CapCut tarzı **Alphy Studio** Before/After & Reel şablon oluşturucusu, topluluk forumu ve admin paneli içeren Full-Stack **Next.js + TypeScript + Prisma + PostgreSQL** web uygulaması.

## Özellikler

- **Kurumsal Kimlik Uyumu:** Alphy Car Beauty resmi renk paleti (`#151515` Deep Black, `#141726` Navy Black, `#2B2A2A` Dark Grey, `#F8F5F0` Background Natural, Gilded Gold) ve font ailesi (`League Gothic`, `Bahnschrift`, `Bodoni MT Poster Compressed`).
- **3 Dil Desteği (TR / EN / DE):** Anlık dil değiştirici, yerel para birimi (`₺ / $ / €`) ve veritabanı kaynaklı çok dilli şube/peron/hizmet içerikleri.
- **Tam CRUD Mimarisi:** Kullanıcı/Profil, Garajım (Araçlar + Çoklu Fotoğraf + Bakım Geçmişi), 2 Saatlik Kendin Yıka & Detailing Randevuları, Forum Gönderi & Yorumları, Doğrulanmış Şube Değerlendirmeleri, Admin Şube/Peron/Paket/Kupon Yönetimi.
- **Çakışma Önleyici Randevu Motoru:** Peron bazlı 2 saatlik slot matrisi (self-serviste opsiyonel araç seçimi), pasta cila & detailing için zorunlu kasa tipi fiyatlandırması (`Binek 1.0x`, `SUV +20%`, `Pickup +30%`, `Ticari +40%`), aynı araç için aktif randevu "Emin misiniz?" koruması, kupon (`ALPHY10`, `WELCOME20`, `GOLD500`) ve sadakat puanı (`10 Puan = 1 ₺`) entegrasyonu.
- **Değiştirilebilir Ödeme Adaptörü (`src/lib/payments/`):**
  - Varsayılan: `MockSandboxPaymentProvider` (Luhn doğrulama, test kartlarıyla onay/red simülasyonu, dijital makbuz).
  - Gerçek Stripe Test Modu: `.env` dosyasında `PAYMENT_PROVIDER="stripe"` ve `STRIPE_SECRET_KEY="sk_test_..."` tanımlayarak kod değişikliği olmadan aktif edilir.
- **Alphy Studio (`/studio`):** 4 hazır animasyonlu Before/After & araç reel şablonu, canlı HTML5 Canvas önizleme, tarayıcı içi `.webm` video dışa aktarma (`MediaRecorder`) ve tek tıkla topluluk akışında paylaşım.

## Kurulum ve Çalıştırma

```bash
# 1. Ortam değişkenlerini hazırlayın (Windows CMD: copy .env.example .env)
#    ve .env içindeki DATABASE_URL alanına PostgreSQL (ör. Neon/Supabase) adresinizi yazın
cp .env.example .env

# 2. Bağımlılıkları kurun ve veritabanını oluşturun
npm install
npx prisma generate
npx prisma db push
npx tsx prisma/seed.ts

# 3. Uygulamayı başlatın
npm run dev
```

Uygulama `http://localhost:3000` adresinde çalışacaktır.

## Vercel'e Tek Tıkla Deploy

1. Repoyu [Vercel](https://vercel.com) üzerinde **Import Project** ile bağlayın.
2. **Storage → Create Database → Neon (PostgreSQL)** seçerek ücretsiz veritabanı ekleyin (`DATABASE_URL` otomatik tanımlanır).
3. **Environment Variables** içine `JWT_SECRET` (rastgele uzun metin) ve `PAYMENT_PROVIDER="mock"` ekleyin.
4. **Deploy** edin: [vercel.json](vercel.json) ve `scripts/vercel-build.mjs` sayesinde `prisma generate`, `prisma db push`, ilk kurulum demo verileri (`seed --if-empty`) ve `next build` otomatik çalışır.

## Hazır Test Hesapları

- **Admin:** `admin@alphycarbeauty.com` / `Admin123!`
- **Demo Müşteri:** `demo@alphycarbeauty.com` / `Demo123!`
- **Test Kartları (Sandbox):**
  - Onaylanan kart: `4242 4242 4242 4242` (herhangi gelecek `AA/YY`, 3 haneli CVV)
  - Yetersiz bakiye simülasyonu: `4000 0000 0000 0002`

## Test ve Derleme

```bash
npm test
npm run build
```
