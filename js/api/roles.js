(function (window) {
  "use strict";
  const api = window.KakoolaAPI;
  window.KakoolaRolesAPI = Object.freeze({
    list: () => api.get("roles"),
    get: (role) => api.get("roles/" + encodeURIComponent(role)),
    create: (record) => api.post("roles", record),
    update: (role, changes) => api.patch("roles/" + encodeURIComponent(role), changes),
    remove: (role) => api.delete("roles/" + encodeURIComponent(role))
  });
})(window);
