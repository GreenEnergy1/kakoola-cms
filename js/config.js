/* Kakoola CMS runtime configuration.
 * Set apiBaseUrl to the deployed Cloudflare Worker origin when available.
 * Do not put secrets, API keys, or private credentials in this file.
 */
window.KAKOOLA_CONFIG = Object.freeze({
  apiBaseUrl: "", // Example later: https://your-worker.workers.dev
  apiPrefix: "/api/v1",
  credentials: "include",
  requestTimeoutMs: 20000
});
