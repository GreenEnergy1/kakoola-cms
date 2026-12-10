import { randomUUID } from "node:crypto";
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

function json(res, status, body) {
  res.status(status).setHeader("Content-Type", "application/json; charset=utf-8");
  res.send(JSON.stringify(body));
}

function getClient() {
  const required = [
    "R2_ENDPOINT",
    "R2_ACCESS_KEY_ID",
    "R2_SECRET_ACCESS_KEY",
    "R2_BUCKET",
    "R2_PUBLIC_URL",
  ];
  const missing = required.filter((name) => !process.env[name]);
  if (missing.length) throw new Error(`Missing R2 configuration: ${missing.join(", ")}`);

  return new S3Client({
    region: "auto",
    endpoint: process.env.R2_ENDPOINT,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
    },
  });
}

async function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") return JSON.parse(req.body || "{}");
  return {};
}

export default async function handler(req, res) {
  if (req.method !== "POST" && req.method !== "DELETE") {
    res.setHeader("Allow", "POST, DELETE");
    return json(res, 405, { error: "Method not allowed." });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) {
    return json(res, 500, { error: "Supabase server configuration is missing." });
  }

  const authorization = req.headers.authorization || "";
  if (!authorization.startsWith("Bearer ")) {
    return json(res, 401, { error: "Authentication required." });
  }

  try {
    const userResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { apikey: anonKey, authorization },
    });
    const user = userResponse.ok ? await userResponse.json() : null;
    if (user?.app_metadata?.role !== "admin") {
      return json(res, 403, { error: "Forbidden." });
    }

    const data = await readBody(req);
    const client = getClient();

    if (req.method === "DELETE") {
      const key = String(data.key || "");
      if (!key.startsWith("uploads/") || key.includes("..")) {
        return json(res, 400, { error: "Invalid upload key." });
      }
      await client.send(
        new DeleteObjectCommand({
          Bucket: process.env.R2_BUCKET,
          Key: key,
        }),
      );
      return json(res, 200, { ok: true });
    }

    const safeName = String(data.name || "image.webp")
      .replace(/[^a-zA-Z0-9._-]/g, "-")
      .slice(0, 120);
    const contentType = String(data.type || "");
    if (contentType !== "image/webp") {
      return json(res, 415, { error: "Only WebP image uploads are accepted." });
    }

    const key = `uploads/${randomUUID()}-${safeName}`;
    const uploadUrl = await getSignedUrl(
      client,
      new PutObjectCommand({
        Bucket: process.env.R2_BUCKET,
        Key: key,
        ContentType: contentType,
        CacheControl: "public, max-age=31536000, immutable",
      }),
      { expiresIn: 300 },
    );

    const publicBase = process.env.R2_PUBLIC_URL.replace(/\\/$/, "");
    return json(res, 200, {
      key,
      uploadUrl,
      publicUrl: `${publicBase}/${key}`,
    });
  } catch (error) {
    console.error("R2 presign request failed:", error);
    return json(res, 500, { error: "Unable to process the image request." });
  }
}
