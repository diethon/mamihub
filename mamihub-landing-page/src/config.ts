import { androidRelease } from "./androidRelease";

export const marketplaceUrl =
  import.meta.env.VITE_MARKETPLACE_URL?.trim() || "https://app.mamihub.shop";

export const downloadUrl =
  import.meta.env.VITE_APP_DOWNLOAD_URL?.trim() || androidRelease.url;

// Production defaults to the site's reverse proxy, never the visitor's localhost.
const apiOrigin =
  import.meta.env.VITE_API_URL?.trim().replace(/\/$/, "") ||
  (import.meta.env.DEV ? "http://localhost:3000" : "");
export const feedbackUrl = `${apiOrigin}/api/feedback`;
