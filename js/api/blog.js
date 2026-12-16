(function (window) {
  "use strict";
  const api = window.KakoolaAPI;
  window.KakoolaBlogAPI = Object.freeze({
    list: (query) => api.get("blog", query),
    get: (id) => api.get("blog/" + encodeURIComponent(id)),
    create: (record) => api.post("blog", record),
    update: (id, changes) => api.patch("blog/" + encodeURIComponent(id), changes),
    remove: (id) => api.delete("blog/" + encodeURIComponent(id)),
    publish: (id) => api.post("blog/" + encodeURIComponent(id) + "/publish", {})
  });
})(window);
