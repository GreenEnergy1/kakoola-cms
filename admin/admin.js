const cfg = { url: window.KAKOOLA_SUPABASE_URL, key: window.KAKOOLA_SUPABASE_ANON_KEY };
let token = "";
const $ = (selector) => document.querySelector(selector);
const setStatus = (message) => { $("#status").textContent = message; };
const authHeaders = () => ({
  apikey: cfg.key,
  Authorization: `Bearer ${token}`,
  "Content-Type": "application/json",
});
function show(kind) {
  const imageMode = kind === "images";
  $("#editor").hidden = imageMode;
  $("#image-manager").hidden = !imageMode;
  if (imageMode) {
    if (token) loadImages();
    return;
  }
  const page = kind === "page";
  const announcement = kind === "announcement";
  $("#form-title").textContent = page ? "Edit Page" : announcement ? "Post Announcement" : "Post to Blog";
  $("#editor [name=kind]").value = kind;
  $("#title-label").hidden = page;
  $("#slug-label").hidden = page || announcement;
  $("#category-label").hidden = page || announcement;
  $("#body-label").hidden = page;
  $("#image-label").hidden = page || announcement;
  $("#image-url-label").hidden = page || announcement;
  $("#page-key-label").hidden = !page;
  $("#page-value-label").hidden = !page;
  $("#expiry-label").hidden = !announcement;
  $("#editor [name=title]").required = !page;
  $("#editor [name=body]").required = !page;
  $("#editor [name=key]").required = page;
  $("#editor [name=value]").required = page;
}
document.querySelectorAll("[data-view]").forEach((button) => {
  button.addEventListener("click", () => show(button.dataset.view));
});
$("#login").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!cfg.url || !cfg.key) return setStatus("Missing Supabase public configuration.");
  try {
    const form = new FormData(event.currentTarget);
    const response = await fetch(`${cfg.url}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: { apikey: cfg.key, "Content-Type": "application/json" },
      body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error_description || "Unable to sign in");
    token = data.access_token;
    $("#login").hidden = true;
    $("#sign-out").hidden = false;
    $("#session").textContent = "Signed in. Changes are published immediately.";
    show("post");
  } catch (error) {
    setStatus(error.message);
  }
});
$("#sign-out").addEventListener("click", () => location.reload());

async function requestPresign(payload) {
  for (const endpoint of ["/api/r2-presign", "/.netlify/functions/r2-presign"]) {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (response.status === 404) continue;
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(result.error || result.message || "Could not create an upload link.");
    }
    return result;
  }
  throw new Error("No compatible image-upload endpoint was found.");
}

async function upload(file) {
  if (!file || !file.size) return null;
  const canvas = document.createElement("canvas");
  const image = new Image();
  const objectUrl = URL.createObjectURL(file);
  try {
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = reject;
      image.src = objectUrl;
    });
    const scale = Math.min(1, 1600 / image.width);
    canvas.width = image.width * scale;
    canvas.height = image.height * scale;
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.82));
    if (!blob) throw new Error("Could not convert the image.");
    const signed = await requestPresign({
      name: file.name.replace(/\.[^.]+$/, ".webp"),
      type: "image/webp",
    });
    const uploaded = await fetch(signed.uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": "image/webp" },
      body: blob,
    });
    if (!uploaded.ok) throw new Error("Image upload failed.");
    return signed.publicUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
$("#editor").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!token) return setStatus("Please sign in.");
  const form = new FormData(event.currentTarget);
  const kind = form.get("kind");
  try {
    let table;
    let row;
    let conflict;
    if (kind === "page") {
      table = "page_content";
      conflict = "key";
      row = { key: form.get("key"), value: form.get("value") };
    } else if (kind === "announcement") {
      table = "announcements";
      row = {
        title: form.get("title"),
        message: form.get("body"),
        active: true,
        expires_at: form.get("expires_at") || null,
      };
    } else {
      table = "posts";
      conflict = "slug";
      const title = form.get("title");
      const slug = form.get("slug") || title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
      const uploadedCover = await upload(form.get("image"));
      const coverUrl = uploadedCover || String(form.get("cover_url") || "").trim() || null;
      if (coverUrl) requireHttpsUrl(coverUrl);
      row = {
        title,
        slug,
        category: form.get("category"),
        body_html: String(form.get("body")).replace(/\n/g, "<br>"),
        excerpt: String(form.get("body")).slice(0, 180),
        published: true,
        published_at: new Date().toISOString(),
        cover_url: coverUrl,
      };
    }
    const query = conflict ? `?on_conflict=${conflict}` : "";
    const response = await fetch(`${cfg.url}/rest/v1/${table}${query}`, {
      method: "POST",
      headers: { ...authHeaders(), Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(row),
    });
    if (!response.ok) throw new Error(await response.text());
    setStatus("Published successfully.");
    event.currentTarget.reset();
    show(kind);
  } catch (error) {
    setStatus(`Could not publish: ${error.message}`);
  }
});

function requireHttpsUrl(value) {
  const url = new URL(value);
  if (url.protocol !== "https:") throw new Error("Use a secure HTTPS image URL.");
  return url.href;
}
function resetImageForm() {
  $("#site-image-form").reset();
  $("#site-image-form [name=sort_order]").value = "0";
  $("#site-image-form [name=active]").checked = true;
}
function renderImageList(rows) {
  const list = $("#image-list");
  list.replaceChildren();
  if (!rows.length) {
    const empty = document.createElement("p");
    empty.textContent = "No image slots are saved yet. Choose a slot and add its remote URL above.";
    list.append(empty);
    return;
  }
  for (const item of rows) {
    const card = document.createElement("article");
    card.className = "image-record";
    const preview = document.createElement("img");
    preview.className = "image-record__preview";
    preview.src = item.image_url;
    preview.alt = item.alt_text || "";
    preview.loading = "lazy";
    preview.onerror = () => { preview.hidden = true; };
    const details = document.createElement("div");
    details.className = "image-record__details";
    const slot = document.createElement("strong");
    slot.textContent = item.slot;
    const caption = document.createElement("span");
    caption.textContent = item.caption || item.alt_text || item.image_url;
    const state = document.createElement("small");
    state.textContent = item.active ? "Visible" : "Hidden";
    const edit = document.createElement("button");
    edit.type = "button";
    edit.textContent = "Edit";
    edit.addEventListener("click", () => {
      const form = $("#site-image-form");
      form.elements.slot.value = item.slot;
      form.elements.image_url.value = item.image_url;
      form.elements.alt_text.value = item.alt_text || "";
      form.elements.caption.value = item.caption || "";
      form.elements.sort_order.value = item.sort_order ?? 0;
      form.elements.active.checked = item.active;
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    details.append(slot, caption, state, edit);
    card.append(preview, details);
    list.append(card);
  }
}
async function loadImages() {
  if (!cfg.url || !cfg.key) return setStatus("Missing Supabase public configuration.");
  if (!token) return setStatus("Please sign in to manage images.");
  try {
    const response = await fetch(
      `${cfg.url}/rest/v1/site_images?select=slot,image_url,alt_text,caption,sort_order,active&order=sort_order.asc,slot.asc`,
      { headers: authHeaders() },
    );
    if (!response.ok) throw new Error("Image table unavailable. Apply the site-images database migration first.");
    renderImageList(await response.json());
  } catch (error) {
    setStatus(error.message);
  }
}
$("#site-image-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!token) return setStatus("Please sign in.");
  const form = new FormData(event.currentTarget);
  try {
    const slot = String(form.get("slot") || "").trim();
    const imageUrl = requireHttpsUrl(String(form.get("image_url") || "").trim());
    const row = {
      slot,
      image_url: imageUrl,
      alt_text: String(form.get("alt_text") || "").trim(),
      caption: String(form.get("caption") || "").trim() || null,
      sort_order: Number.parseInt(form.get("sort_order") || "0", 10) || 0,
      active: form.get("active") === "on",
    };
    const response = await fetch(`${cfg.url}/rest/v1/site_images?on_conflict=slot`, {
      method: "POST",
      headers: { ...authHeaders(), Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(row),
    });
    if (!response.ok) throw new Error(await response.text());
    setStatus("Image saved.");
    resetImageForm();
    await loadImages();
  } catch (error) {
    setStatus(`Could not save image: ${error.message}`);
  }
});
$("#image-reset").addEventListener("click", resetImageForm);
