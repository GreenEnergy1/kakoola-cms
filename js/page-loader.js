/* Set window.KAKOOLA_SUPABASE_URL and window.KAKOOLA_SUPABASE_ANON_KEY before this file in production. */
const config = {
  url: window.KAKOOLA_SUPABASE_URL,
  key: window.KAKOOLA_SUPABASE_ANON_KEY,
};
const cacheKey = `kakoola:${document.body.dataset.cmsPage || "page"}:v2`;
const fresh = new URLSearchParams(location.search).has("fresh");
const ttl = 5 * 60 * 1000;
const headers = config.key
  ? { apikey: config.key, Authorization: `Bearer ${config.key}` }
  : {};
const escape = (v) =>
  String(v ?? "").replace(
    /[&<>'"]/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[
        c
      ],
  );
function set(el, value) {
  el.textContent = value == null ? "" : String(value);
}
function renderPosts(posts) {
  const node = document.querySelector("#cms-latest-posts");
  if (!node || !posts?.length) return;
  node.innerHTML = posts
    .map(
      (p) =>
        `<article class="card post-card"><div class="media-slot"><img loading="lazy" decoding="async" alt="" src="${escape(p.cover_url || "/assets/campus-placeholder.webp")}"></div><div><p class="eyebrow">${escape(p.category || "News")}</p><h3><a href="/blog/${encodeURIComponent(p.slug)}">${escape(p.title)}</a></h3><p>${escape(p.excerpt || "")}</p><a class="button button--ghost" href="/blog/${encodeURIComponent(p.slug)}">Read story</a></div></article>`,
    )
    .join("");
}
function renderAnnouncements(items) {
  const node = document.querySelector("#cms-announcements");
  if (!node || !items?.length) return;
  set(node, items[0].message || items[0].title);
}
function renderEvents(events) {
  const node = document.querySelector("#cms-events");
  if (!node || !events?.length) return;
  node.innerHTML = events
    .map(
      (e) =>
        `<article class="card"><p class="event-date">${new Date(e.starts_at).toLocaleDateString("en-UG", { day: "numeric", month: "short", year: "numeric" })}</p><h3>${escape(e.title)}</h3><p>${escape(e.location || "Kakoola High School")}</p></article>`,
    )
    .join("");
}
function render(content) {
  content?.page_content?.forEach((i) =>
    document
      .querySelectorAll(`[data-cms="${CSS.escape(i.key)}"]`)
      .forEach((el) => set(el, i.value)),
  );
  renderAnnouncements(content?.announcements);
  renderEvents(content?.events);
  renderPosts(content?.posts);
  content?.site_images?.forEach((item) => {
    let url;
    try {
      url = new URL(item.image_url, location.href);
      if (url.protocol !== "https:" && !(url.protocol === "http:" && url.origin === location.origin)) return;
    } catch { return; }
    document.querySelectorAll(`[data-cms-image="${CSS.escape(item.slot)}"]`).forEach((img) => {
      img.src = url.href;
      img.alt = item.alt_text || "";
      img.hidden = false;
      img.onerror = () => {
        img.hidden = true;
        document.querySelectorAll(`[data-cms-image-placeholder="${CSS.escape(item.slot)}"]`).forEach((placeholder) => { placeholder.hidden = false; });
      };
      document.querySelectorAll(`[data-cms-image-placeholder="${CSS.escape(item.slot)}"]`).forEach((placeholder) => { placeholder.hidden = true; });
    });
    document.querySelectorAll(`[data-cms-caption="${CSS.escape(item.slot)}"]`).forEach((el) => set(el, item.caption || ""));
  });
}
function cached() {
  try {
    return JSON.parse(localStorage.getItem(cacheKey));
  } catch {
    return null;
  }
}
async function load() {
  const existing = cached();
  if (existing && !fresh) {
    render(existing.data);
    if (Date.now() - existing.at < ttl) return;
  }
  if (!config.url || !config.key) return;
  try {
    const paths = [
      "page_content?select=key,value",
      "announcements?select=title,message&active=eq.true&order=created_at.desc&limit=1",
      "events?select=title,starts_at,location&starts_at=gte." +
        new Date().toISOString() +
        "&order=starts_at.asc&limit=3",
      "posts?select=title,slug,excerpt,cover_url,category,published_at&published=eq.true&order=published_at.desc&limit=3",
      "site_images?select=slot,image_url,alt_text,caption,sort_order&active=eq.true&order=sort_order.asc,slot.asc",
    ];
    const results = await Promise.all(
      paths.map((p) =>
        fetch(`${config.url}/rest/v1/${p}`, { headers }).then((r) =>
          r.ok ? r.json() : [],
        ),
      ),
    );
    const data = {
      page_content: results[0],
      announcements: results[1],
      events: results[2],
      posts: results[3],
      site_images: results[4],
    };
    localStorage.setItem(cacheKey, JSON.stringify({ at: Date.now(), data }));
    render(data);
  } catch (error) {
    console.warn("CMS refresh unavailable", error);
  }
}
load();
