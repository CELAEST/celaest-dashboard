export const GA_MEASUREMENT_ID =
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "G-6G3ZXG8P6L";
export const GOOGLE_TAG_ID =
  process.env.NEXT_PUBLIC_GOOGLE_TAG_ID || "GTM-5K4V332D";

const UTM_COOKIE_NAME = "celaest_utm_attribution";
const OWNER_OPTOUT_KEY = "celaest_ga_optout";
const UTM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "gclid",
  "fbclid",
] as const;

export type UtmAttribution = Partial<Record<(typeof UTM_KEYS)[number], string>>;
export type AnalyticsEventParams = Record<string, string | number | boolean | undefined>;

let analyticsInitialized = false;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

function getCookieDomain(): string {
  if (typeof window === "undefined") return "";
  const host = window.location.hostname.toLowerCase();
  return host === "celaest.com" || host.endsWith(".celaest.com")
    ? "; domain=.celaest.com"
    : "";
}

function isProductionHost(): boolean {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname.toLowerCase();
  return host === "celaest.com" || host.endsWith(".celaest.com");
}

function syncOwnerOptOutFromUrl(): void {
  if (typeof window === "undefined") return;
  try {
    const val = new URLSearchParams(window.location.search)
      .get("owner_optout")
      ?.trim()
      .toLowerCase();
    const domainAttr = getCookieDomain();
    if (val === "1" || val === "true") {
      try {
        localStorage.setItem(OWNER_OPTOUT_KEY, "1");
      } catch {
        // Ignore storage errors
      }
      document.cookie = `${OWNER_OPTOUT_KEY}=1; path=/; max-age=31536000; SameSite=Lax${domainAttr}`;
    } else if (val === "0" || val === "false") {
      try {
        localStorage.removeItem(OWNER_OPTOUT_KEY);
      } catch {
        // Ignore storage errors
      }
      document.cookie = `${OWNER_OPTOUT_KEY}=; path=/; max-age=0; SameSite=Lax${domainAttr}`;
    }
  } catch {
    // Ignore URL parse errors
  }
}

/**
 * Explicitly sets or clears the cross-subdomain owner opt-out flag across localStorage and .celaest.com.
 */
export function setOwnerOptOut(enabled: boolean): void {
  if (typeof window === "undefined") return;
  const domainAttr = getCookieDomain();
  if (enabled) {
    try {
      localStorage.setItem(OWNER_OPTOUT_KEY, "1");
    } catch {
      // Ignore storage errors
    }
    document.cookie = `${OWNER_OPTOUT_KEY}=1; path=/; max-age=31536000; SameSite=Lax${domainAttr}`;
    disableTelemetryGlobals();
    return;
  }
  try {
    localStorage.removeItem(OWNER_OPTOUT_KEY);
  } catch {
    // Ignore storage errors
  }
  document.cookie = `${OWNER_OPTOUT_KEY}=; path=/; max-age=0; SameSite=Lax${domainAttr}`;
}

/**
 * Returns true if the current browser is marked as owner/internal traffic.
 */
export function isOwnerOptedOut(): boolean {
  if (typeof window === "undefined") return true;
  try {
    if (localStorage.getItem(OWNER_OPTOUT_KEY) === "1") return true;
  } catch {
    // Fallback to cookie check
  }
  try {
    return document.cookie
      .split("; ")
      .some((entry) => entry === `${OWNER_OPTOUT_KEY}=1`);
  } catch {
    return false;
  }
}

function isTelemetryBlocked(): boolean {
  if (typeof window === "undefined") return true;
  if (!isProductionHost() || Boolean(navigator.webdriver)) return true;
  try {
    if (localStorage.getItem(OWNER_OPTOUT_KEY) === "1") return true;
    if (localStorage.getItem("celaest_cookie_consent") === "essential") return true;
  } catch {
    // Fallback to cookie check
  }
  try {
    return document.cookie
      .split("; ")
      .some((entry) => entry === `${OWNER_OPTOUT_KEY}=1`);
  } catch {
    return false;
  }
}

function disableTelemetryGlobals(): void {
  const w = window as unknown as Record<string, unknown>;
  if (GA_MEASUREMENT_ID) w[`ga-disable-${GA_MEASUREMENT_ID}`] = true;
  if (GOOGLE_TAG_ID) w[`ga-disable-${GOOGLE_TAG_ID}`] = true;
}

/**
 * Captures UTM and ad click IDs into a 30-day cross-subdomain cookie (.celaest.com).
 */
export function captureUtmAttribution(): UtmAttribution {
  if (typeof window === "undefined") return {};

  const params = new URLSearchParams(window.location.search);
  const captured: UtmAttribution = {};
  let hasNewValues = false;

  for (const key of UTM_KEYS) {
    const val = params.get(key)?.trim();
    if (val) {
      captured[key] = val.slice(0, 120);
      hasNewValues = true;
    }
  }

  if (hasNewValues) {
    const serialized = JSON.stringify(captured);
    try {
      sessionStorage.setItem(UTM_COOKIE_NAME, serialized);
    } catch {
      // Ignore storage quota errors
    }
    document.cookie = `${UTM_COOKIE_NAME}=${encodeURIComponent(serialized)}; path=/; max-age=2592000; SameSite=Lax${getCookieDomain()}`;
    return captured;
  }

  return getUtmAttribution();
}

/**
 * Reads persisted campaign attribution from sessionStorage or the .celaest.com cookie.
 */
export function getUtmAttribution(): UtmAttribution {
  if (typeof window === "undefined") return {};

  try {
    const fromSession = sessionStorage.getItem(UTM_COOKIE_NAME);
    if (fromSession) {
      return JSON.parse(fromSession) as UtmAttribution;
    }
  } catch {
    // Fallback to cookie
  }

  const prefix = `${UTM_COOKIE_NAME}=`;
  const match = document.cookie
    .split("; ")
    .find((entry) => entry.startsWith(prefix));

  if (!match) return {};
  try {
    return JSON.parse(decodeURIComponent(match.slice(prefix.length))) as UtmAttribution;
  } catch {
    return {};
  }
}

/**
 * Initializes GA4 and Google Tag Manager once on the client.
 */
function emitFirstPartyTelemetry(
  eventType: string,
  ctaName?: string,
  options?: { registered?: boolean; userEmail?: string; path?: string },
): void {
  if (typeof window === "undefined" || isTelemetryBlocked()) return;
  const endpoint = isProductionHost()
    ? "/api/telemetry/ingest"
    : `${(process.env.NEXT_PUBLIC_CELAEST_API_URL || "https://celaest-back.onrender.com").replace(/\/+$/, "")}/api/v1/public/telemetry/ingest`;
  const utm = getUtmAttribution();
  const path = options?.path || window.location.pathname || "/";
  const sid = sessionStorage.getItem("celaest_vt_sid") || `s_${Date.now().toString(36)}`;
  const vid = localStorage.getItem("celaest_vt_vid") || sid;
  try {
    sessionStorage.setItem("celaest_vt_sid", sid);
    localStorage.setItem("celaest_vt_vid", vid);
  } catch {
    // Ignore storage quota errors
  }
  const body = JSON.stringify({
    session_id: sid,
    visitor_id: vid,
    surface: window.location.hostname || "dashboard.celaest.com",
    path,
    utm_source: utm.utm_source,
    utm_medium: utm.utm_medium,
    utm_campaign: utm.utm_campaign,
    device_type: window.innerWidth < 768 ? "mobile" : window.innerWidth < 1024 ? "tablet" : "desktop",
    registered: Boolean(options?.registered),
    user_email: options?.userEmail,
    events: [{ event_type: eventType, path, cta_name: ctaName }],
  });
  void fetch(endpoint, {
    method: "POST",
    body,
    keepalive: true,
    credentials: "omit",
    headers: { "Content-Type": "text/plain;charset=UTF-8" },
  }).catch(() => {});
}

export function trackDashboardRouteView(pathname: string): void {
  if (!pathname) return;
  emitFirstPartyTelemetry("page_view", undefined, { path: pathname });
}

export function initDashboardAnalytics(): void {
  if (typeof window === "undefined") return;
  syncOwnerOptOutFromUrl();
  if (isTelemetryBlocked()) {
    disableTelemetryGlobals();
    return;
  }
  captureUtmAttribution();
  emitFirstPartyTelemetry("page_view");

  if (analyticsInitialized) return;
  analyticsInitialized = true;

  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== "function") {
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    };
  }

  window.gtag("js", new Date());
  if (!GOOGLE_TAG_ID && GA_MEASUREMENT_ID) {
    window.gtag("config", GA_MEASUREMENT_ID, {
      anonymize_ip: true,
      linker: {
        domains: ["celaest.com", "dashboard.celaest.com", "lingua.celaest.com"],
      },
    });
    const gaScript = document.createElement("script");
    gaScript.async = true;
    gaScript.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
    document.head.appendChild(gaScript);
  }

  if (GOOGLE_TAG_ID) {
    window.gtag("config", GA_MEASUREMENT_ID, {
      anonymize_ip: true,
      linker: {
        domains: ["celaest.com", "dashboard.celaest.com", "lingua.celaest.com"],
      },
    });
    window.dataLayer.push({
      "gtm.start": new Date().getTime(),
      event: "gtm.js",
    });
    const gtmScript = document.createElement("script");
    gtmScript.async = true;
    gtmScript.src = `https://www.googletagmanager.com/gtm.js?id=${GOOGLE_TAG_ID}`;
    document.head.appendChild(gtmScript);
  }
}

/**
 * Emits a structured conversion event to GA4 and GTM dataLayer with UTM attribution.
 */
export function trackConversionEvent(
  eventName: string,
  params: AnalyticsEventParams = {},
): void {
  if (isTelemetryBlocked()) return;

  if (eventName === "purchase" && params.transaction_id) {
    const dedupeKey = `celaest_tx_tracked_${String(params.transaction_id)}`;
    try {
      if (sessionStorage.getItem(dedupeKey)) return;
      sessionStorage.setItem(dedupeKey, "1");
    } catch {
      // Ignore storage errors
    }
  }

  if (eventName === "sign_up" && params.user_id) {
    const dedupeKey = `celaest_signup_tracked_${String(params.user_id)}`;
    try {
      if (localStorage.getItem(dedupeKey)) return;
      localStorage.setItem(dedupeKey, "1");
    } catch {
      // Ignore storage errors
    }
  }

  const payload: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries({ ...getUtmAttribution(), ...params })) {
    if (v !== undefined && v !== "") {
      payload[k] = v;
    }
  }

  if (typeof window.gtag === "function") {
    window.gtag("event", eventName, payload);
  }
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: eventName, ...payload });
  const emailVal = typeof params.email === "string" ? params.email : typeof params.user_email === "string" ? params.user_email : undefined;
  emitFirstPartyTelemetry(
    eventName === "sign_up" ? "sign_up" : "cta_click",
    eventName,
    { registered: eventName === "sign_up", userEmail: emailVal },
  );
}
