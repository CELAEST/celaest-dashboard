export const GA_MEASUREMENT_ID =
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "G-6G3ZXG8P6L";
export const GOOGLE_TAG_ID =
  process.env.NEXT_PUBLIC_GOOGLE_TAG_ID || "GTM-5K4V332D";

const UTM_COOKIE_NAME = "celaest_utm_attribution";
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
  const host = window.location.hostname;
  return host === "celaest.com" || host.endsWith(".celaest.com")
    ? "; domain=.celaest.com"
    : "";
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
export function initDashboardAnalytics(): void {
  if (typeof window === "undefined") return;
  captureUtmAttribution();

  if (analyticsInitialized) return;
  try {
    if (localStorage.getItem("celaest_cookie_consent") === "essential") return;
  } catch {
    // Proceed if storage access fails
  }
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
  if (typeof window === "undefined") return;
  try {
    if (localStorage.getItem("celaest_cookie_consent") === "essential") return;
  } catch {
    // Ignore storage errors
  }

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
}
