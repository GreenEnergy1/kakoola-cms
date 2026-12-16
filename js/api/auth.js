(function (window) {
  "use strict";
  const api = window.KakoolaAPI;
  if (!api) throw new Error("Load js/api/client.js before auth.js.");
  window.KakoolaAuth = Object.freeze({
    login: (credentials) => api.post("auth/login", credentials),
    logout: () => api.post("auth/logout", {}),
    session: () => api.get("auth/me")
  });
})(window);
