(function (window) {
  "use strict";
  const api = window.KakoolaAPI;
  window.KakoolaGalleryAPI = Object.freeze({
    list: (query) => api.get("gallery", query),
    get: (id) => api.get("gallery/" + encodeURIComponent(id)),
    upload: (formData) => api.post("gallery", formData),
    update: (id, changes) => api.patch("gallery/" + encodeURIComponent(id), changes),
    remove: (id) => api.delete("gallery/" + encodeURIComponent(id))
  });
})(window);
