(function (window) {
  "use strict";
  const api = window.KakoolaAPI;
  window.KakoolaApplicationsAPI = Object.freeze({
    list: (query) => api.get("applications", query),
    get: (id) => api.get("applications/" + encodeURIComponent(id)),
    update: (id, changes) => api.patch("applications/" + encodeURIComponent(id), changes)
  });
})(window);
