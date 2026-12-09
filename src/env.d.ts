/// <reference path="../.astro/types.d.ts" />
/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly PUBLIC_GA_ID: string;
  readonly PUBLIC_SITE_URL: string;
  readonly CONTACT_WHATSAPP: string;
  readonly PUBLIC_LEAD_API_URL?: string;
  readonly PUBLIC_LEAD_SITE_ORIGIN?: string;
  readonly PUBLIC_TURNSTILE_SITE_KEY?: string;
  readonly PUBLIC_TURNSTILE_SCRIPT_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

interface Window {
  gtag: (...args: unknown[]) => void;
  dataLayer: unknown[];
  trackEvent: (name: string, params?: Record<string, unknown>) => void;
}
