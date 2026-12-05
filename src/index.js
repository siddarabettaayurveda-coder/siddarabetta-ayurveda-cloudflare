const STORE_KEY = "unavailable-dates-and-times";

function emptySettings() {
  return {
    dates: [],
    times: {},
    paymentButtonHidden: false,
    paymentLinksHidden: { bhim: false, gpay: false, phonepe: false },
    paymentControls: {
      main: { hidden: false, masked: false, locked: false },
      bhim: { hidden: false, masked: false, locked: false },
      gpay: { hidden: false, masked: false, locked: false },
      phonepe: { hidden: false, masked: false, locked: false },
    },
  };
}

function normalizePaymentSettings(value) {
  const incoming = value && typeof value === "object" ? value : {};
  const controls = incoming.paymentControls && typeof incoming.paymentControls === "object"
    ? incoming.paymentControls : null;
  const paymentControls = {};
  for (const key of ["main", "bhim", "gpay", "phonepe"]) {
    paymentControls[key] = {};
    for (const flag of ["hidden", "masked", "locked"]) {
      paymentControls[key][flag] = controls
        ? controls[key]?.[flag] === true
        : (flag === "hidden" && (key === "main"
          ? incoming.paymentButtonHidden === true
          : incoming.paymentLinksHidden?.[key] === true));
    }
  }
  return {
    paymentButtonHidden: paymentControls.main.hidden,
    paymentLinksHidden: {
      bhim: paymentControls.bhim.hidden,
      gpay: paymentControls.gpay.hidden,
      phonepe: paymentControls.phonepe.hidden,
    },
    paymentControls,
  };
}

function timeExpiry(date, label) {
  const match = /^(ಬೆಳಿಗ್ಗೆ|ಮಧ್ಯಾಹ್ನ|ಸಂಜೆ|ರಾತ್ರಿ)\s*(\d{1,2}):(\d{2})$/.exec(label);
  if (!match) return Date.parse(`${date}T23:59:59+05:30`);
  const [, period, rawHour, rawMinute] = match;
  let hour = Number(rawHour);
  const minute = Number(rawMinute);
  if (period === "ಮಧ್ಯಾಹ್ನ" || period === "ಸಂಜೆ") hour = hour === 12 ? 12 : hour + 12;
  else if (period === "ರಾತ್ರಿ") hour = hour === 12 ? 0 : hour + 12;
  return Date.parse(`${date}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00+05:30`);
}

function cleanExpiredBlocks(value) {
  const now = Date.now();
  const dates = Array.isArray(value?.dates)
    ? value.dates.filter((date) => Date.parse(`${date}T23:59:59+05:30`) >= now)
    : [];
  const times = {};
  for (const [date, slots] of Object.entries(value?.times || {})) {
    if (!Array.isArray(slots)) continue;
    const remaining = slots.filter((label) => timeExpiry(date, label) >= now);
    if (remaining.length) times[date] = [...new Set(remaining)];
  }
  return { ...value, dates: [...new Set(dates)], times };
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, max-age=0",
    },
  });
}

function passwordMatches(candidate, expected) {
  if (typeof candidate !== "string" || typeof expected !== "string") return false;
  const encoder = new TextEncoder();
  const a = encoder.encode(candidate);
  const b = encoder.encode(expected);
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a[i] ^ b[i];
  return difference === 0;
}

function validSettings(value) {
  if (!value || !Array.isArray(value.dates) || !value.times ||
      typeof value.times !== "object" || Array.isArray(value.times)) return false;
  const dateOK = value.dates.every((date) =>
    typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date));
  const timesOK = Object.entries(value.times).every(([date, slots]) =>
    /^\d{4}-\d{2}-\d{2}$/.test(date) && Array.isArray(slots) &&
    slots.length <= 100 && slots.every((slot) => typeof slot === "string" && slot.length <= 80));
  if (!dateOK || !timesOK || value.dates.length > 500) return false;

  if (value.paymentControls !== undefined) {
    if (!value.paymentControls || typeof value.paymentControls !== "object" ||
        Array.isArray(value.paymentControls)) return false;
    for (const key of ["main", "bhim", "gpay", "phonepe"]) {
      const item = value.paymentControls[key];
      if (item !== undefined && (!item || typeof item !== "object" || Array.isArray(item))) return false;
      for (const flag of ["hidden", "masked", "locked"]) {
        if (item?.[flag] !== undefined && typeof item[flag] !== "boolean") return false;
      }
    }
  }
  if (value.paymentButtonHidden !== undefined && typeof value.paymentButtonHidden !== "boolean") return false;
  if (value.paymentLinksHidden !== undefined) {
    if (!value.paymentLinksHidden || typeof value.paymentLinksHidden !== "object" ||
        Array.isArray(value.paymentLinksHidden)) return false;
    for (const key of ["bhim", "gpay", "phonepe"]) {
      if (value.paymentLinksHidden[key] !== undefined && typeof value.paymentLinksHidden[key] !== "boolean") return false;
    }
  }
  return true;
}

async function readSettings(env) {
  return await env.AVAILABILITY_KV.get(STORE_KEY, "json") || emptySettings();
}

async function handleAvailability(request, env) {
  if (!env.AVAILABILITY_KV) return json({ error: "AVAILABILITY_KV binding is not configured." }, 503);

  if (request.method === "GET") {
    const stored = await readSettings(env);
    const cleaned = cleanExpiredBlocks(stored);
    if (JSON.stringify(cleaned.dates) !== JSON.stringify(stored.dates || []) ||
        JSON.stringify(cleaned.times) !== JSON.stringify(stored.times || {})) {
      await env.AVAILABILITY_KV.put(STORE_KEY, JSON.stringify({
        ...cleaned,
        ...normalizePaymentSettings(cleaned),
      }));
    }
    return json({ ...cleaned, ...normalizePaymentSettings(cleaned) });
  }

  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const expected = env.ADMIN_PASSWORD;
  if (!expected || expected.length < 12) {
    return json({ error: "Admin password is not configured. Set ADMIN_PASSWORD in Cloudflare Variables and Secrets." }, 503);
  }
  const supplied = request.headers.get("x-admin-password") || "";
  if (!passwordMatches(supplied, expected)) return json({ error: "Unauthorized" }, 401);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  if (body.action === "verify") {
    const stored = await readSettings(env);
    const cleaned = cleanExpiredBlocks(stored);
    if (JSON.stringify(cleaned.dates) !== JSON.stringify(stored.dates || []) ||
        JSON.stringify(cleaned.times) !== JSON.stringify(stored.times || {})) {
      await env.AVAILABILITY_KV.put(STORE_KEY, JSON.stringify({
        ...cleaned,
        ...normalizePaymentSettings(cleaned),
      }));
    }
    return json({ ok: true, settings: { ...cleaned, ...normalizePaymentSettings(cleaned) } });
  }

  if (body.action !== "save" || !validSettings(body.settings)) {
    return json({ error: "Invalid settings" }, 400);
  }

  const paymentSettings = normalizePaymentSettings(body.settings);
  const cleaned = cleanExpiredBlocks({
    dates: [...new Set(body.settings.dates)],
    times: body.settings.times,
    ...paymentSettings,
  });
  await env.AVAILABILITY_KV.put(STORE_KEY, JSON.stringify(cleaned));
  return json({ ok: true, settings: { ...cleaned, ...normalizePaymentSettings(cleaned) } });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/availability") {
      try {
        return await handleAvailability(request, env);
      } catch (error) {
        console.error("availability Worker error", error);
        return json({ error: "Server error. Please try again." }, 500);
      }
    }
    return new Response("Not found", { status: 404 });
  },
};
