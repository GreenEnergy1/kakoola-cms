function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);
}

export default async function handler(req, res) {
  const slug = String(req.query.slug || "").trim();
  if (!slug || slug.includes("/") || slug.includes(String.fromCharCode(92))) {
    return res.status(404).send("Post not found.");
  }

  const host = req.headers.host;
  const protocol = req.headers["x-forwarded-proto"] || "https";
  const origin = protocol + "://" + host;

  try {
    const pageResponse = await fetch(new URL("/post.html", origin));
    if (!pageResponse.ok) {
      return res.status(502).send("The article template could not be loaded.");
    }
    let html = await pageResponse.text();

    const supabaseUrl = process.env.SUPABASE_URL;
    const anonKey = process.env.SUPABASE_ANON_KEY;
    if (supabaseUrl && anonKey) {
      const endpoint = new URL("/rest/v1/posts", supabaseUrl);
      endpoint.search = new URLSearchParams({
        slug: "eq." + slug,
        published: "eq.true",
        select: "title,excerpt,cover_url",
        limit: "1",
      }).toString();

      const postResponse = await fetch(endpoint, {
        headers: { apikey: anonKey },
      });
      if (postResponse.ok) {
        const [post] = await postResponse.json();
        if (post) {
          const title = escapeHtml(post.title || "News");
          const description = escapeHtml(post.excerpt || "News from Kakoola High School.");
          const image = post.cover_url
            ? '<meta property="og:image" content="' + escapeHtml(post.cover_url) + '">'
            : "";
          const canonical = origin + "/blog/" + encodeURIComponent(slug);
          const tags = [
            "<title>" + title + " | Kakoola High School</title>",
            '<meta name="description" content="' + description + '">',
            '<link rel="canonical" href="' + canonical + '">',
            '<meta property="og:type" content="article">',
            '<meta property="og:title" content="' + title + '">',
            '<meta property="og:description" content="' + description + '">',
            '<meta property="og:url" content="' + canonical + '">',
            image,
            '<meta name="twitter:card" content="' + (post.cover_url ? "summary_large_image" : "summary") + '">',
          ].filter(Boolean).join("\n");

          html = html.replace("</head>", tags + "\n</head>");
        }
      }
    }

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=86400");
    return res.status(200).send(html);
  } catch (error) {
    console.error("Blog preview rendering failed:", error);
    return res.status(500).send("Unable to render this article.");
  }
}
