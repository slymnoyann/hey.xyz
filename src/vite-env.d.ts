/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_ENABLE_CROSS_APP_HOME_FEED?: string;
  readonly VITE_FEED_LITE_FRAGMENT?: string;
  readonly VITE_SITE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_SUPABASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare const umami: {
  track: (event: string, data?: Record<string, unknown>) => void;
};

declare function gtag(command: "set", field: string, value: string): void;
declare function gtag(
  command: "config" | "event" | "js" | "set",
  targetOrName: string | Date,
  params?: Record<string, unknown>
): void;
