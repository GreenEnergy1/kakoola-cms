(function (window) {
  "use strict";
  const api = window.KakoolaAPI;
  window.KakoolaAdministratorsAPI = Object.freeze({
    list: (query) => api.get("administrators", query),
    get: (id) => api.get("administrators/" + encodeURIComponent(id)),
    create: (record) => api.post("administrators", record),
    update: (id, changes) => api.patch("administrators/" + encodeURIComponent(id), changes),
    remove: (id) => api.delete("administrators/" + encodeURIComponent(id))
  });
})(window);
