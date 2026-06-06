/**
 * Web Vitals Real-User Monitoring.
 *
 * Subscribes to CLS, INP, LCP, FCP, TTFB and POSTs each measurement
 * via ``navigator.sendBeacon`` so the payload survives the page
 * navigation that fires it.
 */
import { onCLS, onFCP, onINP, onLCP, onTTFB, type Metric } from "web-vitals";

const ENDPOINT = "/api/v1/rum/vitals";
const SCHEMA_VERSION = 1;

interface VitalsConfig {
  /** 0.0–1.0. Below 1.0, each metric event is independently sampled. */
  sampleRate: number;
  /** Inject ``fetch`` for tests; defaults to ``navigator.sendBeacon``. */
  transport?: (url: string, body: string) => boolean;
}

function defaultTransport(url: string, body: string): boolean {
  if (typeof navigator !== "undefined" && navigator.sendBeacon) {
    return navigator.sendBeacon(url, body);
  }
  if (typeof fetch !== "undefined") {
    fetch(url, {
      method: "POST",
      body,
      keepalive: true,
      headers: { "Content-Type": "application/json" },
    }).catch(() => {});
    return true;
  }
  return false;
}

function send(metric: Metric, transport: NonNullable<VitalsConfig["transport"]>) {
  const payload = {
    v: SCHEMA_VERSION,
    name: metric.name,
    value: metric.value,
    rating: metric.rating,
    id: metric.id,
    navigation_type: metric.navigationType,
    url: typeof window !== "undefined" ? window.location.pathname : "",
  };
  try {
    transport(ENDPOINT, JSON.stringify(payload));
  } catch {
    /* swallow — never let vitals break the page */
  }
}

export function reportWebVitals(config: VitalsConfig): void {
  const { sampleRate, transport = defaultTransport } = config;
  if (Math.random() >= sampleRate) return;

  const onMetric = (m: Metric) => send(m, transport);
  onCLS(onMetric);
  onINP(onMetric);
  onLCP(onMetric);
  onFCP(onMetric);
  onTTFB(onMetric);
}
