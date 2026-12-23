import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const ifEmpty = process.argv.includes("--if-empty");
  if (ifEmpty) {
    const existingUsers = await prisma.user.count();
    if (existingUsers > 0) {
      console.log(`Database already seeded (${existingUsers} users found). Skipping seed.`);
      return;
    }
  }

  console.log("Seeding Alphy Car Beauty database...");

  // Clear existing data in dependency order for idempotent re-seeding
  await prisma.postLike.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.post.deleteMany();
  await prisma.branchReview.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.coupon.deleteMany();
  await prisma.washBay.deleteMany();
  await prisma.service.deleteMany();
  await prisma.vehicle.deleteMany();
  await prisma.branch.deleteMany();
  await prisma.user.deleteMany();

  // 1. Users
  const adminHash = await bcrypt.hash("Admin123!", 10);
  const demoHash = await bcrypt.hash("Demo123!", 10);
  const memberHash = await bcrypt.hash("Member123!", 10);

  const admin = await prisma.user.create({
    data: {
      email: "admin@alphycarbeauty.com",
      passwordHash: adminHash,
      name: "Furkan Dinç",
      phone: "+90 555 555 55 55",
      role: "ADMIN",
      preferredLocale: "tr",
      loyaltyPoints: 1200,
    },
  });

  const demoUser = await prisma.user.create({
    data: {
      email: "demo@alphycarbeauty.com",
      passwordHash: demoHash,
      name: "Kerem Yılmaz",
      phone: "+90 532 410 88 22",
      role: "USER",
      preferredLocale: "tr",
      loyaltyPoints: 450,
    },
  });

  const member2 = await prisma.user.create({
    data: {
      email: "lukas@alphycarbeauty.com",
      passwordHash: memberHash,
      name: "Lukas Weber",
      phone: "+49 170 552 19 40",
      role: "USER",
      preferredLocale: "de",
      loyaltyPoints: 280,
    },
  });

  // 2. Branches (including HQ from Alphy Car Beauty Corporate Identity)
  const ankaraBranch = await prisma.branch.create({
    data: {
      slug: "ankara-beysukent-hq",
      city: "Ankara",
      country: "Türkiye",
      nameTr: "Alphy Ankara Beysukent (Merkez)",
      nameEn: "Alphy Ankara Beysukent (HQ)",
      nameDe: "Alphy Ankara Beysukent (Zentrale)",
      descTr:
        "Amiral gemisi detailing stüdyomuz: iklim kontrollü seramik odası, 4 adet sıcak sulu self-servis yıkama peronu ve VIP bekleme lounge alanı.",
      descEn:
        "Our flagship detailing studio featuring a climate-controlled ceramic bay, 4 heated self-wash bays, and an executive lounge.",
      descDe:
        "Unser Flaggschiff-Detailing-Studio mit klimatisierter Keramik-Kabine, 4 beheizten SB-Waschboxen und exklusiver VIP-Lounge.",
      address: "Mutlukent Mah. 1920. Cadde No: 45/A, Beysukent, Çankaya / ANKARA",
      phone: "+90 555 555 55 55",
      email: "carbeauty@alphy.com",
      openHour: 8,
      closeHour: 22,
      lat: 39.8891,
      lng: 32.7125,
      imageUrl:
        "https://images.unsplash.com/photo-1607860108855-64acf2078ed9?auto=format&fit=crop&q=80&w=1200",
    },
  });

  const kadikoyBranch = await prisma.branch.create({
    data: {
      slug: "istanbul-kadikoy",
      city: "İstanbul",
      country: "Türkiye",
      nameTr: "Alphy İstanbul Kadıköy",
      nameEn: "Alphy Istanbul Kadikoy",
      nameDe: "Alphy Istanbul Kadiköy",
      descTr:
        "Anadolu Yakası'nın en donanımlı detailing merkezi. Boya düzeltme, PPF kaplama ve 2 saatlik kendin yıka kabinleri.",
      descEn:
        "Premier detailing center on Istanbul's Anatolian side. Paint correction, PPF armor, and 2-hour self-wash booths.",
      descDe:
        "Führendes Detailing-Zentrum auf der asiatischen Seite Istanbuls. Lackkorrektur, PPF-Schutzfolie und 2-Stunden-SB-Boxen.",
      address: "Fenerbahçe Mah. Bağdat Cad. No: 184/B, Kadıköy / İSTANBUL",
      phone: "+90 216 444 25 74",
      email: "kadikoy@alphy.com",
      openHour: 8,
      closeHour: 22,
      lat: 40.9756,
      lng: 29.0486,
      imageUrl:
        "https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?auto=format&fit=crop&q=80&w=1200",
    },
  });

  const maslakBranch = await prisma.branch.create({
    data: {
      slug: "istanbul-maslak",
      city: "İstanbul",
      country: "Türkiye",
      nameTr: "Alphy İstanbul Maslak",
      nameEn: "Alphy Istanbul Maslak",
      nameDe: "Alphy Istanbul Maslak",
      descTr:
        "Spor ve lüks araçlar için yüksek tavanlı detailing stüdyosu, 3 adet profesyonel aktif köpüklü self-servis yıkama alanı.",
      descEn:
        "High-ceiling detailing studio tailored for supercars and luxury fleets, with 3 active-foam self-wash bays.",
      descDe:
        "Hochmodernes Detailing-Studio für Sport- und Luxusfahrzeuge mit 3 Aktivschaum-SB-Waschboxen.",
      address: "Atatürk Oto Sanayi Sitesi 2. Kısım 24. Sok. No: 12, Maslak / İSTANBUL",
      phone: "+90 212 444 25 74",
      email: "maslak@alphy.com",
      openHour: 8,
      closeHour: 22,
      lat: 41.1088,
      lng: 29.0205,
      imageUrl:
        "https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&q=80&w=1200",
    },
  });

  const berlinBranch = await prisma.branch.create({
    data: {
      slug: "berlin-mitte",
      city: "Berlin",
      country: "Deutschland",
      nameTr: "Alphy Berlin Mitte",
      nameEn: "Alphy Berlin Mitte",
      nameDe: "Alphy Berlin Mitte",
      descTr:
        "Avrupa standartlarında Koch Chemie ve Gtechniq onaylı detailing stüdyosu ve kapalı kendin yıka peronları.",
      descEn:
        "European-standard detailing studio certified for Koch Chemie & Gtechniq coatings, plus indoor heated self-wash bays.",
      descDe:
        "Zertifiziertes Detailing-Studio nach höchstem deutschen Standard mit Koch Chemie & Gtechniq sowie beheizten SB-Boxen.",
      address: "Torstraße 118, 10119 Berlin / DEUTSCHLAND",
      phone: "+49 30 982 44 10",
      email: "berlin@alphy.com",
      openHour: 8,
      closeHour: 22,
      lat: 52.5286,
      lng: 13.4002,
      imageUrl:
        "https://images.unsplash.com/photo-1601362840469-51e4d8d58785?auto=format&fit=crop&q=80&w=1200",
    },
  });

  // 3. Wash Bays (2-Hour Self-Wash Rentals per branch)
  const bayConfigs = [
    { branch: ankaraBranch, count: 4, basePrice: 450 },
    { branch: kadikoyBranch, count: 4, basePrice: 500 },
    { branch: maslakBranch, count: 3, basePrice: 550 },
    { branch: berlinBranch, count: 3, basePrice: 650 },
  ];

  const createdBays = [];
  for (const cfg of bayConfigs) {
    for (let i = 1; i <= cfg.count; i++) {
      const isVip = i === cfg.count;
      const bay = await prisma.washBay.create({
        data: {
          branchId: cfg.branch.id,
          code: `PERON-${i}`,
          nameTr: isVip ? `VIP Kapalı Peron ${i} (Köpük + Sıcak Su + Vakum)` : `Self-Servis Peron ${i}`,
          nameEn: isVip ? `VIP Enclosed Bay ${i} (Foam + Heated + Vacuum)` : `Self-Wash Bay ${i}`,
          nameDe: isVip ? `VIP SB-Box ${i} (Aktivschaum + Warmwasser + Sauger)` : `SB-Waschbox ${i}`,
          priceTwoHours: isVip ? cfg.basePrice + 150 : cfg.basePrice,
          hasFoamCannon: true,
          hasVacuum: true,
          hasHotWater: isVip || i <= 2,
        },
      });
      createdBays.push(bay);
    }
  }

  // 4. Detailing & Pasta-Cila Services (inspired by web2 packages + corporate identity)
  const servicesData = [
    {
      slug: "basis-glanz",
      category: "PACKAGE",
      nameTr: "Basis Glanz — Temel Işıltı",
      nameEn: "Basis Glanz — Essential Gloss",
      nameDe: "Basis Glanz — Einstiegspflege",
      descTr:
        "Çift kova pH nötr el yıkama, detaylı jant temizliği, ekspres iç bakım ve yüksek parlaklık veren karnauba wax koruma.",
      descEn:
        "Two-bucket pH-neutral hand wash, intensive wheel decontamination, express interior refresh, and high-gloss wax finish.",
      descDe:
        "Schonende Handwäsche & Trocknung, intensive Felgenreinigung, Express-Innenraumpflege und hochwertiges Wachs-Finish.",
      featuresTr: [
        "Çift kova el yıkama & mikrolif kurulama",
        "Demir tozu & yoğun jant temizliği",
        "Ekspres iç vakum ve toz alma",
        "Yüksek parlaklık Wax koruma katmanı",
      ],
      featuresEn: [
        "Two-bucket hand wash & microfiber drying",
        "Intensive wheel & brake dust cleaning",
        "Express interior vacuum & dressing",
        "High-gloss carnauba wax finish",
      ],
      featuresDe: [
        "Handwäsche & schonende Trocknung",
        "Felgenreinigung Intensiv",
        "Express Innenreinigung",
        "Hochwertiges Wachs-Finish",
      ],
      basePrice: 2400,
      durationMinutes: 120,
      isPopular: false,
      imageUrl:
        "https://images.unsplash.com/photo-1607860108855-64acf2078ed9?auto=format&fit=crop&q=80&w=900",
    },
    {
      slug: "pasta-cila-boya-duzeltme",
      category: "POLISH",
      nameTr: "Pro Detailing — Çok Aşamalı Pasta Cila",
      nameEn: "Pro Detailing — Multi-Stage Paint Correction",
      nameDe: "Pro Detailing — Mehrstufige Lackkorrektur",
      descTr:
        "Hologram, kılcal çizik ve oksidasyonu %95'e kadar gideren hassas makine polisajı, derin deri/kumaş bakımı ve motor temizliği.",
      descEn:
        "Precision machine polishing removing up to 95% of swirls, holograms, and oxidation, plus deep leather/textile care.",
      descDe:
        "Präzise Mehrstufenpolitur zur Entfernung von bis zu 95% Kratzern und Hologrammen inkl. Lederpflege und Motorraumreinigung.",
      featuresTr: [
        "Kil bar & kimyasal boya dekontaminasyonu",
        "2 aşamalı çizik & hare giderme (Pasta Cila)",
        "Yoğun deri / döşeme bakım ve koruma",
        "Motor bölmesi güvenli temizlik & koruma",
      ],
      featuresEn: [
        "Clay bar & chemical paint decontamination",
        "2-stage swirl & hologram correction",
        "Intensive leather & upholstery conditioning",
        "Safe engine bay detailing & dressing",
      ],
      featuresDe: [
        "Lackdekontamination & Kneten",
        "2-stufige Lackkorrektur & Hochglanzpolitur",
        "Intensive Leder- & Polsterpflege",
        "Motorraumreinigung & Versiegelung",
      ],
      basePrice: 7500,
      durationMinutes: 240,
      isPopular: true,
      imageUrl:
        "https://images.unsplash.com/photo-1507136566006-cfc505b114fc?auto=format&fit=crop&q=80&w=900",
    },
    {
      slug: "exklusiv-seramik-kaplama",
      category: "CERAMIC",
      nameTr: "Exklusiv — 9H Seramik Kaplama (3 Yıl)",
      nameEn: "Exklusiv — 9H Ceramic Coating (3 Years)",
      nameDe: "Exklusiv — 9H Keramikversiegelung (3 Jahre)",
      descTr:
        "Amiral gemisi koruma: 3 aşamalı boya düzeltme sonrası UV, kimyasal ve mikro çiziklere karşı hidrofobik seramik zırh.",
      descEn:
        "Flagship protection: 3-stage mirror polish topped with a chemical-resistant hydrophobic 9H ceramic shield.",
      descDe:
        "Unser Flaggschiff: 3-stufige Hochglanzpolitur kombiniert mit 9H Keramikversiegelung für extremen Lotuseffekt.",
      featuresTr: [
        "3 aşamalı ayna parlaklık boya düzeltme",
        "9H Sertifikalı Seramik Kaplama (3 yıl garanti)",
        "Jant ve tüm camlara hidrofobik kaplama",
        "Kızılötesi kürleme ve yıllık kontrol kartı",
      ],
      featuresEn: [
        "3-stage mirror paint correction",
        "Certified 9H Ceramic Coating (3-year warranty)",
        "Wheel & full glass hydrophobic coating",
        "Infrared curing & annual inspection pass",
      ],
      featuresDe: [
        "3-stufige Hochglanz-Lackpolitur",
        "Zertifizierte 9H Keramikversiegelung (3 Jahre)",
        "Felgen- & Glasversiegelung",
        "Infrarot-Aushärtung & Garantiezertifikat",
      ],
      basePrice: 14500,
      durationMinutes: 360,
      isPopular: true,
      imageUrl:
        "https://images.unsplash.com/photo-1599256621730-535171e28e50?auto=format&fit=crop&q=80&w=900",
    },
    {
      slug: "ic-detayli-hijyen",
      category: "INTERIOR",
      nameTr: "VIP İç Detaylı Temizlik & Ozon Hijyeni",
      nameEn: "VIP Deep Interior Detailing & Ozone",
      nameDe: "VIP Innenraumaufbereitung & Ozonbehandlung",
      descTr:
        "Koltuk, tavan, taban halısı, havalandırma kanalları ve deri yüzeylerde buharlı derin hijyen + koku giderici ozon sterilizasyonu.",
      descEn:
        "Steam extraction for seats, headliner, carpets, and vents, finished with matte leather balm and ozone sterilization.",
      descDe:
        "Tiefenreinigung für Sitze, Dachhimmel, Teppiche und Lüftungsschächte inkl. Lederbalsam und Ozon-Desinfektion.",
      featuresTr: [
        "Sıcak buharlı koltuk & halı ekstraksiyonu",
        "Mat OEM görünüm deri besleme",
        "Havalandırma kanalları & antibakteriyel ozon",
        "UV korumalı trim & piano black parlatma",
      ],
      featuresEn: [
        "Hot steam seat & carpet extraction",
        "Matte OEM-finish leather nourishment",
        "Air vent sanitation & ozone odor removal",
        "UV trim protection & piano black polish",
      ],
      featuresDe: [
        "Heißdampf-Tiefenreinigung für Sitze & Teppiche",
        "Matte OEM-Lederpflege",
        "Lüftungsdesinfektion & Ozon-Geruchsbeseitigung",
        "UV-Kunststoffpflege & Piano-Black Politur",
      ],
      basePrice: 4200,
      durationMinutes: 180,
      isPopular: false,
      imageUrl:
        "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&q=80&w=900",
    },
    {
      slug: "ppf-boya-koruma-filmi",
      category: "PPF",
      nameTr: "Ön Bölge PPF Şeffaf Koruma Filmi",
      nameEn: "Front-End Self-Healing PPF Armor",
      nameDe: "Front-Paket Lackschutzfolie (PPF)",
      descTr:
        "Kaput, ön tampon, çamurluklar ve aynalara taş izine karşı kendini ısıyla onaran optik şeffaf TPU koruma filmi.",
      descEn:
        "Heat-activated self-healing optical TPU film protecting hood, front bumper, fenders, and mirrors from rock chips.",
      descDe:
        "Selbstheilende optische TPU-Steinschlagschutzfolie für Motorhaube, Frontstoßstange, Kotflügel und Spiegel.",
      featuresTr: [
        "190 mikron kendini onaran TPU film",
        "Kaput, ön tampon, ön çamurluklar & aynalar",
        "Sararmaya karşı 7 yıl üretici garantisi",
        "Bilgisayarlı kalıp kesim — boyada bıçak izi yok",
      ],
      featuresEn: [
        "190-micron self-healing TPU armor",
        "Hood, front bumper, fenders & mirrors",
        "7-year anti-yellowing warranty",
        "Precision plotter cut — zero blade on paint",
      ],
      featuresDe: [
        "190 Mikron selbstheilende TPU-Folie",
        "Motorhaube, Frontschürze, Kotflügel & Spiegel",
        "7 Jahre Garantie gegen Vergilbung",
        "Passgenauer Plotter-Zuschnitt ohne Schnitt am Lack",
      ],
      basePrice: 22000,
      durationMinutes: 480,
      isPopular: false,
      imageUrl:
        "https://images.unsplash.com/photo-1544636331-e26879cd4d9b?auto=format&fit=crop&q=80&w=900",
    },
  ];

  const createdServices = [];
  for (const s of servicesData) {
    const svc = await prisma.service.create({
      data: {
        slug: s.slug,
        category: s.category,
        nameTr: s.nameTr,
        nameEn: s.nameEn,
        nameDe: s.nameDe,
        descTr: s.descTr,
        descEn: s.descEn,
        descDe: s.descDe,
        featuresTrJson: JSON.stringify(s.featuresTr),
        featuresEnJson: JSON.stringify(s.featuresEn),
        featuresDeJson: JSON.stringify(s.featuresDe),
        basePrice: s.basePrice,
        durationMinutes: s.durationMinutes,
        isPopular: s.isPopular,
        imageUrl: s.imageUrl,
      },
    });
    createdServices.push(svc);
  }

  // 5. Coupons
  const coupon10 = await prisma.coupon.create({
    data: {
      code: "ALPHY10",
      discountType: "PERCENT",
      discountValue: 10,
      minAmount: 400,
      maxUses: 500,
      usedCount: 14,
      expiresAt: new Date("2027-12-31T23:59:59Z"),
      isActive: true,
    },
  });

  await prisma.coupon.create({
    data: {
      code: "WELCOME20",
      discountType: "PERCENT",
      discountValue: 20,
      minAmount: 1500,
      maxUses: 200,
      usedCount: 8,
      expiresAt: new Date("2027-12-31T23:59:59Z"),
      isActive: true,
    },
  });

  await prisma.coupon.create({
    data: {
      code: "GOLD500",
      discountType: "FIXED",
      discountValue: 500,
      minAmount: 3000,
      maxUses: 100,
      usedCount: 3,
      expiresAt: new Date("2027-12-31T23:59:59Z"),
      isActive: true,
    },
  });

  // 6. Vehicles in Garage
  const vehicleBmw = await prisma.vehicle.create({
    data: {
      userId: demoUser.id,
      brand: "BMW",
      model: "M340i xDrive",
      year: 2024,
      plate: "06 ALP 340",
      color: "Tanzanite Blue Metallic",
      segment: "SEDAN",
      photosJson: JSON.stringify([
        "https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&q=80&w=1000",
        "https://images.unsplash.com/photo-1556189250-72ba954cfc2b?auto=format&fit=crop&q=80&w=1000",
      ]),
      notes: "Mat karbon ayna kapakları, hassas piano black sütunlar.",
    },
  });

  const vehiclePorsche = await prisma.vehicle.create({
    data: {
      userId: demoUser.id,
      brand: "Porsche",
      model: "Macan GTS",
      year: 2023,
      plate: "34 KRM 911",
      color: "Jet Black Metallic",
      segment: "SUV",
      photosJson: JSON.stringify([
        "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&q=80&w=1000",
      ]),
      notes: "Alcantara direksiyon ve seramik fren kaliperleri.",
    },
  });

  const vehicleAudi = await prisma.vehicle.create({
    data: {
      userId: member2.id,
      brand: "Audi",
      model: "RS6 Avant",
      year: 2024,
      plate: "B-AL 6000",
      color: "Nardo Grey",
      segment: "SUV",
      photosJson: JSON.stringify([
        "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&q=80&w=1000",
      ]),
      notes: "Matte satin trim accents.",
    },
  });

  // 7. Sample Bookings (Completed for maintenance history + reviews, plus Upcoming)
  const pastStart1 = new Date();
  pastStart1.setDate(pastStart1.getDate() - 18);
  pastStart1.setHours(10, 0, 0, 0);
  const pastEnd1 = new Date(pastStart1.getTime() + 240 * 60000);

  const completedBooking1 = await prisma.booking.create({
    data: {
      bookingCode: "ALPHY-2026-1042",
      userId: demoUser.id,
      branchId: ankaraBranch.id,
      vehicleId: vehicleBmw.id,
      type: "DETAILING",
      serviceId: createdServices[2].id, // Exklusiv Ceramic
      startTime: pastStart1,
      endTime: pastEnd1,
      status: "COMPLETED",
      baseAmount: 14500,
      discountAmount: 1450,
      pointsUsed: 0,
      pointsAwarded: 652,
      totalAmount: 13050,
      couponId: coupon10.id,
      notes: "Cam seramik kaplama dahil.",
      payment: {
        create: {
          provider: "MOCK",
          providerTxId: "TX-MOCK-1042-ALPHY",
          status: "PAID",
          amount: 13050,
          currency: "TRY",
          cardLast4: "4242",
          cardBrand: "VISA",
          paidAt: pastStart1,
          receiptJson: JSON.stringify({
            merchant: "Alphy Car Beauty",
            branch: ankaraBranch.nameTr,
            service: createdServices[2].nameTr,
            issuedAt: pastStart1.toISOString(),
          }),
        },
      },
    },
  });

  const pastStart2 = new Date();
  pastStart2.setDate(pastStart2.getDate() - 7);
  pastStart2.setHours(14, 0, 0, 0);
  const pastEnd2 = new Date(pastStart2.getTime() + 120 * 60000);

  const completedBooking2 = await prisma.booking.create({
    data: {
      bookingCode: "ALPHY-2026-1089",
      userId: demoUser.id,
      branchId: kadikoyBranch.id,
      vehicleId: vehiclePorsche.id,
      type: "SELF_WASH",
      washBayId: createdBays[4].id, // Kadikoy Bay 1
      startTime: pastStart2,
      endTime: pastEnd2,
      status: "COMPLETED",
      baseAmount: 500,
      discountAmount: 0,
      pointsUsed: 0,
      pointsAwarded: 25,
      totalAmount: 500,
      notes: "Hafta sonu kendi yıkama seansı.",
      payment: {
        create: {
          provider: "MOCK",
          providerTxId: "TX-MOCK-1089-ALPHY",
          status: "PAID",
          amount: 500,
          currency: "TRY",
          cardLast4: "4242",
          cardBrand: "MASTERCARD",
          paidAt: pastStart2,
          receiptJson: JSON.stringify({
            merchant: "Alphy Car Beauty",
            branch: kadikoyBranch.nameTr,
            service: "2 Saatlik Kendin Yıka",
            issuedAt: pastStart2.toISOString(),
          }),
        },
      },
    },
  });

  // Upcoming Self-Wash booking for tomorrow 10:00-12:00 at Ankara Bay 1
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(10, 0, 0, 0);
  const tomorrowEnd = new Date(tomorrow.getTime() + 120 * 60000);

  await prisma.booking.create({
    data: {
      bookingCode: "ALPHY-2026-2011",
      userId: demoUser.id,
      branchId: ankaraBranch.id,
      vehicleId: vehicleBmw.id,
      type: "SELF_WASH",
      washBayId: createdBays[0].id,
      startTime: tomorrow,
      endTime: tomorrowEnd,
      status: "CONFIRMED",
      baseAmount: 450,
      discountAmount: 0,
      pointsUsed: 0,
      pointsAwarded: 0,
      totalAmount: 450,
      notes: "Aktif köpük + demir tozu sonrası bakım yıkaması.",
      payment: {
        create: {
          provider: "MOCK",
          providerTxId: "TX-MOCK-2011-ALPHY",
          status: "PAID",
          amount: 450,
          currency: "TRY",
          cardLast4: "4242",
          cardBrand: "VISA",
          paidAt: new Date(),
          receiptJson: JSON.stringify({
            merchant: "Alphy Car Beauty",
            branch: ankaraBranch.nameTr,
            service: "Self-Servis Peron 1 (2 Saat)",
          }),
        },
      },
    },
  });

  // Berlin completed booking for Lukas
  const berlinPast = new Date();
  berlinPast.setDate(berlinPast.getDate() - 10);
  berlinPast.setHours(12, 0, 0, 0);
  const completedBerlin = await prisma.booking.create({
    data: {
      bookingCode: "ALPHY-2026-1120",
      userId: member2.id,
      branchId: berlinBranch.id,
      vehicleId: vehicleAudi.id,
      type: "DETAILING",
      serviceId: createdServices[1].id,
      startTime: berlinPast,
      endTime: new Date(berlinPast.getTime() + 240 * 60000),
      status: "COMPLETED",
      baseAmount: 9000,
      discountAmount: 0,
      pointsUsed: 0,
      pointsAwarded: 450,
      totalAmount: 9000,
      payment: {
        create: {
          provider: "MOCK",
          providerTxId: "TX-MOCK-1120-ALPHY",
          status: "PAID",
          amount: 9000,
          currency: "TRY",
          cardLast4: "1111",
          cardBrand: "VISA",
          paidAt: berlinPast,
        },
      },
    },
  });

  // 8. Branch Reviews
  await prisma.branchReview.create({
    data: {
      branchId: ankaraBranch.id,
      userId: demoUser.id,
      bookingId: completedBooking1.id,
      rating: 5,
      comment:
        "Beysukent merkez stüdyosu gerçekten showroom seviyesinde. M340i'deki tüm hareler gitti, seramik sonrası su boncuklanması inanılmaz!",
    },
  });

  await prisma.branchReview.create({
    data: {
      branchId: kadikoyBranch.id,
      userId: demoUser.id,
      bookingId: completedBooking2.id,
      rating: 5,
      comment:
        "2 saatlik kendin yıka peronu tertemizdi, aktif köpük basıncı ve sıcak su mükemmel. Acele etmeden kendi aracımı yıkamak büyük keyif.",
    },
  });

  await prisma.branchReview.create({
    data: {
      branchId: berlinBranch.id,
      userId: member2.id,
      bookingId: completedBerlin.id,
      rating: 5,
      comment:
        "Absolute Perfektion bei Alphy Berlin! Mein RS6 glänzt besser als am Auslieferungstag. Sehr empfehlenswert.",
    },
  });

  // 9. Community Forum Posts (including Before/After & Alphy Studio template showcase)
  const post1 = await prisma.post.create({
    data: {
      userId: demoUser.id,
      vehicleId: vehicleBmw.id,
      branchId: ankaraBranch.id,
      category: "BEFORE_AFTER",
      title: "BMW M340i — 9H Seramik Kaplama Öncesi & Sonrası Dönüşüm ✨",
      content:
        "Ankara Beysukent şubesinde 3 aşamalı pasta cila ve 9H seramik kaplama yaptırdım. Kaydırıcıyı sağa sola çekerek farkı görebilirsiniz. Özellikle Tanzanite Blue rengindeki derinlik bambaşka oldu!",
      mediaType: "BEFORE_AFTER",
      beforeImageUrl:
        "https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&q=80&w=1000",
      afterImageUrl:
        "https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&q=80&w=1000",
      isPinned: true,
    },
  });

  const post2 = await prisma.post.create({
    data: {
      userId: member2.id,
      vehicleId: vehicleAudi.id,
      branchId: berlinBranch.id,
      category: "SHOWCASE",
      title: "Audi RS6 Avant — Alphy Studio Cinematic Reel Şablonu",
      content:
        "Alphy Studio'daki 'Showroom Gloss Spotlight' şablonuyla hazırladığım detailing dönüşüm kartı! Berlin Mitte ekibine teşekkürler.",
      mediaType: "STUDIO_TEMPLATE",
      beforeImageUrl:
        "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&q=80&w=1000",
      afterImageUrl:
        "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&q=80&w=1000",
      templateConfigJson: JSON.stringify({
        templateId: "split-wipe",
        aspectRatio: "16:9",
        filter: "gold-luxury",
        headline: "AUDI RS6 AVANT",
        subheadline: "PRO DETAILING • BERLIN MITTE",
        badgeBefore: "BEFORE",
        badgeAfter: "AFTER",
        speed: 1,
      }),
    },
  });

  await prisma.post.create({
    data: {
      userId: admin.id,
      branchId: ankaraBranch.id,
      category: "SELF_WASH",
      title: "2 Saatlik Kendin Yıka Peronlarında Çiziksiz Yıkama Rehberi",
      content:
        "1) Önce soğuk jantlara demir tozu çözücü uygulayın. 2) Yüksek basınçlı ön durulama ile kaba kiri akıtın. 3) Aktif köpük ile 4 dakika bekleyin. 4) Çift kova tekniği ve mikrofiber eldivenle üstten alta yıkayın. Peronlarımızda pH nötr şampuan ve yumuşak kurulama havluları mevcuttur!",
      mediaType: "IMAGE",
      mediaUrl:
        "https://images.unsplash.com/photo-1607860108855-64acf2078ed9?auto=format&fit=crop&q=80&w=1000",
      isPinned: true,
    },
  });

  await prisma.comment.create({
    data: {
      postId: post1.id,
      userId: member2.id,
      content: "Unglaublicher Tiefenglanz! Tanzanite Blue + 9H Ceramic is a dream combo.",
    },
  });

  await prisma.comment.create({
    data: {
      postId: post1.id,
      userId: admin.id,
      content: "Güzel günlerde kullanın Kerem Bey, 1 yıl sonraki ücretsiz seramik bakım kontrolünde görüşmek üzere!",
    },
  });

  await prisma.postLike.createMany({
    data: [
      { postId: post1.id, userId: admin.id },
      { postId: post1.id, userId: member2.id },
      { postId: post2.id, userId: demoUser.id },
      { postId: post2.id, userId: admin.id },
    ],
  });

  console.log("Seed complete! Admin: admin@alphycarbeauty.com / Admin123! | Demo: demo@alphycarbeauty.com / Demo123!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
