import { mkdir, writeFile } from "node:fs/promises";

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

const config = [
  "/* Generated at build time. Do not commit this file. */",
  "window.KAKOOLA_SUPABASE_URL = " + JSON.stringify(url.replace(/\/+$/, "")) + ";",
  "window.KAKOOLA_SUPABASE_ANON_KEY = " + JSON.stringify(anonKey) + ";",
  "",
].join("\n");

await mkdir("js", { recursive: true });
await writeFile("js/config.js", config, "utf8");
console.log("Generated js/config.js from deployment environment variables.");
