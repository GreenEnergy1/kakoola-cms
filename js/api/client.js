/* Shared API transport for the Kakoola CMS. */
(function (window) {
  "use strict";

  const config = window.KAKOOLA_CONFIG || {};
  const prefix = String(config.apiPrefix || "/api/v1").replace(/\/$/, "");

  class ApiError extends Error {
    constructor(message, status, payload) {
      super(message);
      this.name = "ApiError";
      this.status = status || 0;
      this.payload = payload || null;
    }
  }

  function buildUrl(path) {
    if (!config.apiBaseUrl) {
      throw new ApiError("The CMS API has not been configured yet. Set apiBaseUrl in js/config.js.", 0);
    }
    const base = String(config.apiBaseUrl).replace(/\/$/, "");
    const route = String(path || "").replace(/^\//, "");
    return base + prefix + (route ? "/" + route : "");
  }

  async function request(path, options) {
    const settings = options || {};
    const headers = new Headers(settings.headers || {});
    const hasBody = settings.body !== undefined && settings.body !== null;
    let body = settings.body;

    if (hasBody && !(body instanceof FormData) && typeof body !== "string") {
      headers.set("Content-Type", "application/json");
      body = JSON.stringify(body);
    }

    headers.set("Accept", "application/json");

    const controller = new AbortController();
    const timeout = Number(config.requestTimeoutMs) || 20000;
    const timeoutId = window.setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(buildUrl(path), {
        method: settings.method || "GET",
        headers,
        body,
        credentials: config.credentials || "include",
        signal: settings.signal || controller.signal,
        cache: settings.cache || "no-store"
      });

      const contentType = response.headers.get("content-type") || "";
      let payload = null;
      if (response.status !== 204) {
        if (contentType.includes("application/json")) {
          payload = await response.json();
        } else {
          const text = await response.text();
          payload = text ? { message: text } : null;
        }
      }

      if (!response.ok) {
        const message = payload && (payload.message || payload.error)
          ? (payload.message || payload.error)
          : "The request could not be completed.";
        throw new ApiError(message, response.status, payload);
      }

      return payload;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      if (error.name === "AbortError") {
        throw new ApiError("The request timed out or was cancelled.", 0);
      }
      throw new ApiError(error.message || "A network error occurred.", 0);
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  function queryString(values) {
    const params = new URLSearchParams();
    Object.entries(values || {}).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") params.set(key, value);
    });
    const result = params.toString();
    return result ? "?" + result : "";
  }

  window.KakoolaAPI = Object.freeze({
    request,
    queryString,
    get: (path, query) => request(path + queryString(query)),
    post: (path, body, options) => request(path, { ...options, method: "POST", body }),
    patch: (path, body, options) => request(path, { ...options, method: "PATCH", body }),
    delete: (path, options) => request(path, { ...options, method: "DELETE" }),
    ApiError
  });
})(window);
