(function (window) {
  "use strict";
  const api = window.KakoolaAPI;
  window.KakoolaEventsAPI = Object.freeze({
    list: (query) => api.get("events", query),
    get: (id) => api.get("events/" + encodeURIComponent(id)),
    create: (record) => api.post("events", record),
    update: (id, changes) => api.patch("events/" + encodeURIComponent(id), changes),
    remove: (id) => api.delete("events/" + encodeURIComponent(id))
  });
})(window);
