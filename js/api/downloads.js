(function (window) {
  "use strict";
  const api = window.KakoolaAPI;
  window.KakoolaDownloadsAPI = Object.freeze({
    list: (query) => api.get("downloads", query),
    get: (id) => api.get("downloads/" + encodeURIComponent(id)),
    upload: (formData) => api.post("downloads", formData),
    update: (id, changes) => api.patch("downloads/" + encodeURIComponent(id), changes),
    remove: (id) => api.delete("downloads/" + encodeURIComponent(id))
  });
})(window);
