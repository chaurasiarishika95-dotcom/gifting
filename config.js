// Gives the browser the two public Supabase values it needs to sign people in.
// The anon / publishable key is safe to expose: row level security protects the data.
function isSecretKey(key) {
  if (key.startsWith("sb_secret_")) return true;
  try {
    return JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString()).role === "service_role";
  } catch {
    return false;
  }
}

export default function handler(req, res) {
  const url = (process.env.SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const key = (process.env.SUPABASE_ANON_KEY || "").trim();
  res.setHeader("Cache-Control", "no-store");

  if (!url || !key) return res.status(200).json({ configured: false });
  if (isSecretKey(key)) {
    console.error("SUPABASE_ANON_KEY holds a secret key. Replace it with the anon / publishable key.");
    return res.status(200).json({ configured: false });
  }
  return res.status(200).json({ configured: true, url, key });
}
