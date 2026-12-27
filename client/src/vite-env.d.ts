/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_USE_MOCKS?: string;
  readonly VITE_FEATURE_RECORD_VERSIONS?: string;
  readonly VITE_FEATURE_AMENDMENTS?: string;
  readonly VITE_FEATURE_PRE_VISIT?: string;
  readonly VITE_FEATURE_HEALTH_PACKAGES?: string;
  readonly VITE_FEATURE_ADMIN_ARTICLES?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
