/**
 * End-to-End API verification script for Alphy Car Beauty.
 * Runs against a live server at http://localhost:3000.
 */
const BASE = "http://localhost:3000";

async function req(path, opts = {}, cookie = "") {
  const headers = { ...(opts.headers || {}) };
  if (cookie) headers["Cookie"] = cookie;
  if (opts.body && typeof opts.body === "object" && !(opts.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(opts.body);
  }
  const res = await fetch(`${BASE}${path}`, { ...opts, headers });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  const setCookie = res.headers.get("set-cookie");
  return { status: res.status, json, setCookie };
}

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
  console.log(`  ✓ ${msg}`);
}

async function run() {
  console.log("Running Alphy Car Beauty E2E API verification...");

  // 0. Self-Registration -> Profile Read -> Account Cleanup
  const uniqueEmail = `testuser-${Date.now()}@alphycarbeauty.com`;
  const reg = await req("/api/auth/register", {
    method: "POST",
    body: {
      name: "Test Kullanıcı",
      email: uniqueEmail,
      phone: "+90 555 123 45 67",
      password: "MyPassword123!",
      preferredLocale: "tr",
    },
  });
  assert(
    reg.status === 201 && reg.json.user.loyaltyPoints === 100 && reg.setCookie,
    "Self-registration creates account with 100 welcome points and session cookie"
  );
  const newCookie = reg.setCookie.split(";")[0];
  const profCheck = await req("/api/profile", {}, newCookie);
  assert(profCheck.status === 200 && profCheck.json.user.email === uniqueEmail, "Newly registered user profile loads cleanly");
  const delAcc = await req("/api/profile", { method: "DELETE" }, newCookie);
  assert(delAcc.status === 200, "Test registered account cleans up cleanly");

  // 1. Login as Demo User
  const login = await req("/api/auth/login", {
    method: "POST",
    body: { email: "demo@alphycarbeauty.com", password: "Demo123!" },
  });
  assert(login.status === 200 && login.setCookie, "Demo user login succeeds with session cookie");
  const userCookie = login.setCookie.split(";")[0];

  // 2. Public Read: Branches & Services
  const branches = await req("/api/branches");
  assert(branches.status === 200 && branches.json.branches.length >= 4, "Branches list returns 4+ branches");
  const branch = branches.json.branches[0];
  const bay = branch.washBays[0];

  const services = await req("/api/services");
  assert(services.status === 200 && services.json.services.length >= 5, "Services list returns 5+ packages");

  // 3. Vehicle CRUD (Create -> Read -> Update -> Delete)
  const vCreate = await req(
    "/api/vehicles",
    {
      method: "POST",
      body: {
        brand: "Mercedes-Benz",
        model: "AMG GT 63",
        year: 2025,
        plate: "06 TST 999",
        color: "Graphite Grey",
        segment: "COUPE",
        photos: [],
      },
    },
    userCookie
  );
  assert(vCreate.status === 201, "Vehicle CREATE returns 201");
  const vehicleId = vCreate.json.vehicle.id;

  const vPatch = await req(
    `/api/vehicles/${vehicleId}`,
    { method: "PATCH", body: { color: "Obsidian Black" } },
    userCookie
  );
  assert(vPatch.status === 200 && vPatch.json.vehicle.color === "Obsidian Black", "Vehicle UPDATE persists");

  // 4. Availability & 2-Hour Self-Wash Booking + Double-Booking Conflict (409) + Payment Decline (402)
  const testDate = new Date();
  testDate.setDate(testDate.getDate() + 5);
  const dateStr = testDate.toISOString().slice(0, 10);

  const avail1 = await req(`/api/availability?branchId=${branch.id}&date=${dateStr}&type=SELF_WASH`);
  assert(avail1.status === 200 && avail1.json.bays.length > 0, "2-hour self-wash availability returns bays & slots");
  const slotIso = avail1.json.bays[0].slots[1].startIso;

  // Test Payment Decline (402)
  const declined = await req(
    "/api/bookings",
    {
      method: "POST",
      body: {
        branchId: branch.id,
        type: "SELF_WASH",
        washBayId: bay.id,
        vehicleId,
        startTime: slotIso,
        card: {
          cardHolder: "Kerem Yilmaz",
          cardNumber: "4000000000000002",
          expiry: "12/29",
          cvv: "123",
        },
      },
    },
    userCookie
  );
  assert(declined.status === 402, "Mock payment provider declines test decline card with 402");

  // Test Valid Booking + Coupon
  const booked = await req(
    "/api/bookings",
    {
      method: "POST",
      body: {
        branchId: branch.id,
        type: "SELF_WASH",
        washBayId: bay.id,
        vehicleId,
        startTime: slotIso,
        couponCode: "ALPHY10",
        card: {
          cardHolder: "Kerem Yilmaz",
          cardNumber: "4242424242424242",
          expiry: "12/29",
          cvv: "424",
        },
      },
    },
    userCookie
  );
  assert(booked.status === 201 && booked.json.booking.payment.status === "PAID", "Booking + Mock Payment succeeds (201 PAID)");
  const bookingId = booked.json.booking.id;

  // Test Double-Booking Prevention (409)
  const duplicate = await req(
    "/api/bookings",
    {
      method: "POST",
      body: {
        branchId: branch.id,
        type: "SELF_WASH",
        washBayId: bay.id,
        startTime: slotIso,
        card: {
          cardHolder: "Kerem Yilmaz",
          cardNumber: "4242424242424242",
          expiry: "12/29",
          cvv: "424",
        },
      },
    },
    userCookie
  );
  assert(duplicate.status === 409, "Double-booking on same bay & 2-hour slot is blocked with 409 Conflict");

  // Test Duplicate Vehicle Active Booking Warning (409 VEHICLE_HAS_ACTIVE_BOOKING -> 201 with confirmDuplicateVehicle: true)
  const slot2Iso = avail1.json.bays[0].slots[2].startIso;
  const dupVehicleBlocked = await req(
    "/api/bookings",
    {
      method: "POST",
      body: {
        branchId: branch.id,
        type: "SELF_WASH",
        washBayId: bay.id,
        vehicleId,
        startTime: slot2Iso,
        card: {
          cardHolder: "Kerem Yilmaz",
          cardNumber: "4242424242424242",
          expiry: "12/29",
          cvv: "424",
        },
      },
    },
    userCookie
  );
  assert(
    dupVehicleBlocked.status === 409 && dupVehicleBlocked.json.code === "VEHICLE_HAS_ACTIVE_BOOKING",
    "Booking a vehicle that already has an active appointment triggers 409 VEHICLE_HAS_ACTIVE_BOOKING"
  );

  const dupVehicleConfirmed = await req(
    "/api/bookings",
    {
      method: "POST",
      body: {
        branchId: branch.id,
        type: "SELF_WASH",
        washBayId: bay.id,
        vehicleId,
        confirmDuplicateVehicle: true,
        startTime: slot2Iso,
        card: {
          cardHolder: "Kerem Yilmaz",
          cardNumber: "4242424242424242",
          expiry: "12/29",
          cvv: "424",
        },
      },
    },
    userCookie
  );
  assert(dupVehicleConfirmed.status === 201, "Duplicate vehicle booking proceeds when confirmDuplicateVehicle=true");
  await req(`/api/bookings/${dupVehicleConfirmed.json.booking.id}`, { method: "DELETE" }, userCookie);

  // Test Self-Wash WITHOUT any vehicle (optional) succeeds
  const slot3Iso = avail1.json.bays[0].slots[3].startIso;
  const selfNoVehicle = await req(
    "/api/bookings",
    {
      method: "POST",
      body: {
        branchId: branch.id,
        type: "SELF_WASH",
        washBayId: bay.id,
        startTime: slot3Iso,
        card: {
          cardHolder: "Kerem Yilmaz",
          cardNumber: "4242424242424242",
          expiry: "12/29",
          cvv: "424",
        },
      },
    },
    userCookie
  );
  assert(selfNoVehicle.status === 201, "Self-wash booking WITHOUT a vehicle succeeds (optional)");
  await req(`/api/bookings/${selfNoVehicle.json.booking.id}`, { method: "DELETE" }, userCookie);

  // Test Detailing WITHOUT vehicle & WITHOUT body type fails (400), WITH TICARI succeeds (1.4x)
  const svc = services.json.services[0];
  const detNoBody = await req(
    "/api/bookings",
    {
      method: "POST",
      body: {
        branchId: branch.id,
        type: "DETAILING",
        serviceId: svc.id,
        startTime: slot3Iso,
        card: {
          cardHolder: "Kerem Yilmaz",
          cardNumber: "4242424242424242",
          expiry: "12/29",
          cvv: "424",
        },
      },
    },
    userCookie
  );
  assert(detNoBody.status === 400, "Detailing without vehicle or body type is rejected with 400");

  const detTicari = await req(
    "/api/bookings",
    {
      method: "POST",
      body: {
        branchId: branch.id,
        type: "DETAILING",
        serviceId: svc.id,
        vehicleSegment: "TICARI",
        startTime: slot3Iso,
        card: {
          cardHolder: "Kerem Yilmaz",
          cardNumber: "4242424242424242",
          expiry: "12/29",
          cvv: "424",
        },
      },
    },
    userCookie
  );
  assert(
    detTicari.status === 201 &&
      detTicari.json.booking.vehicleSegment === "TICARI" &&
      detTicari.json.booking.baseAmount === Math.round(svc.basePrice * 1.4),
    "Detailing with TICARI body type succeeds with 1.4x pricing"
  );
  await req(`/api/bookings/${detTicari.json.booking.id}`, { method: "DELETE" }, userCookie);

  // Cleanup test booking & vehicle
  const delBook = await req(`/api/bookings/${bookingId}`, { method: "DELETE" }, userCookie);
  assert(delBook.status === 200, "Booking DELETE succeeds");

  const vDel = await req(`/api/vehicles/${vehicleId}`, { method: "DELETE" }, userCookie);
  assert(vDel.status === 200, "Vehicle DELETE succeeds");

  // 5. Forum Post & Comment CRUD + Like
  const pCreate = await req(
    "/api/posts",
    {
      method: "POST",
      body: {
        category: "SHOWCASE",
        title: "E2E Test Studio Reel",
        content: "Testing full CRUD on community posts.",
        mediaType: "NONE",
      },
    },
    userCookie
  );
  assert(pCreate.status === 201, "Forum Post CREATE returns 201");
  const postId = pCreate.json.post.id;

  const pLike = await req(`/api/posts/${postId}/like`, { method: "POST" }, userCookie);
  assert(pLike.status === 200 && pLike.json.likeCount === 1, "Forum Post LIKE toggles cleanly");

  const cCreate = await req(
    `/api/posts/${postId}/comments`,
    { method: "POST", body: { content: "Harika parlaklık!" } },
    userCookie
  );
  assert(cCreate.status === 201, "Forum Comment CREATE returns 201");
  const commentId = cCreate.json.comment.id;

  const cPatch = await req(
    `/api/comments/${commentId}`,
    { method: "PATCH", body: { content: "Güncellenmiş yorum!" } },
    userCookie
  );
  assert(cPatch.status === 200, "Forum Comment UPDATE succeeds");

  const cDel = await req(`/api/comments/${commentId}`, { method: "DELETE" }, userCookie);
  assert(cDel.status === 200, "Forum Comment DELETE succeeds");

  const pPatch = await req(
    `/api/posts/${postId}`,
    { method: "PATCH", body: { title: "Updated E2E Post" } },
    userCookie
  );
  assert(pPatch.status === 200, "Forum Post UPDATE succeeds");

  const pDel = await req(`/api/posts/${postId}`, { method: "DELETE" }, userCookie);
  assert(pDel.status === 200, "Forum Post DELETE succeeds");

  // 6. Admin Login & Dashboard KPIs
  const adminLogin = await req("/api/auth/login", {
    method: "POST",
    body: { email: "admin@alphycarbeauty.com", password: "Admin123!" },
  });
  assert(adminLogin.status === 200 && adminLogin.setCookie, "Admin login succeeds");
  const adminCookie = adminLogin.setCookie.split(";")[0];

  const dash = await req("/api/admin/dashboard", {}, adminCookie);
  assert(dash.status === 200 && typeof dash.json.kpis.totalRevenue === "number", "Admin KPI dashboard returns revenue & counts");

  console.log("\nALL E2E API TESTS PASSED! ✓");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
