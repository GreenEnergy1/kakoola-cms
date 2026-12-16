(function (window) {
  "use strict";
  const api = window.KakoolaAPI;
  window.KakoolaStaffAPI = Object.freeze({
    list: (query) => api.get("staff", query),
    get: (id) => api.get("staff/" + encodeURIComponent(id)),
    create: (record) => api.post("staff", record),
    update: (id, changes) => api.patch("staff/" + encodeURIComponent(id), changes),
    remove: (id) => api.delete("staff/" + encodeURIComponent(id))
  });
})(window);
