import { cp, mkdir, rm, writeFile } from "node:fs/promises";

const url = process.env.SUPABASE_URL || "";
const anonKey = process.env.SUPABASE_ANON_KEY || "";

if (!url || !anonKey) {
  throw new Error(
    "Missing SUPABASE_URL or SUPABASE_ANON_KEY. Set both in your Netlify and Vercel environment variables before building.",
  );
}

const parsedUrl = new URL(url);
if (parsedUrl.protocol !== "https:") {
  throw new Error("SUPABASE_URL must use HTTPS.");
}

const publicPaths = [
  "index.html",
  "about.html",
  "academics.html",
  "admissions-guidelines.html",
  "admissions.html",
  "blog.html",
  "contact.html",
  "facilities.html",
  "post.html",
  "privacy-policy.html",
  "terms-of-service.html",
  "404.html",
  "_redirects",
  "admin",
  "assets",
  "css",
  "js",
];

await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });

for (const path of publicPaths) {
  await cp(path, "dist/" + path, { recursive: true, force: true });
}

const config = [
  "/* Generated at build time. Do not commit this file. */",
  "window.KAKOOLA_SUPABASE_URL = " + JSON.stringify(url.replace(/\/+$/, "")) + ";",
  "window.KAKOOLA_SUPABASE_ANON_KEY = " + JSON.stringify(anonKey) + ";",
  "",
].join("\n");

await writeFile("dist/js/config.js", config, "utf8");
console.log("Built static site into dist/ and generated browser configuration.");
