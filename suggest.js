// Secure proxy to Gemini. If a model is busy or fails, it retries and then moves to the next model.
export const config = { maxDuration: 60 };

const MODELS = ["gemini-3.6-flash", "gemini-3.8-flash", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"];
const ATTEMPT_MS = 25000; // longest wait for one try
const TOTAL_MS = 45000; // longest wait overall
const wait = ms => new Promise(r => setTimeout(r, ms));

async function callGemini(model, key, prompt, maxOutputTokens, ms, extras = true) {
  const start = Date.now();
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        maxOutputTokens,
        // Every prompt in the app asks for JSON. Less thinking means faster answers that don't get cut off.
        ...(extras && { responseMimeType: "application/json", thinkingConfig: { thinkingLevel: "low" } })
      }
    }),
    signal: AbortSignal.timeout(ms)
  });
  const data = await response.json().catch(() => ({}));
  if (response.status === 400 && extras) {
    // This model may not accept the extra settings, so ask once more without them
    return callGemini(model, key, prompt, maxOutputTokens, Math.max(ms - (Date.now() - start), 1000), false);
  }
  if (!response.ok) {
    const error = new Error(data?.error?.message || `Gemini error ${response.status}`);
    error.status = response.status;
    throw error;
  }
  const candidate = data?.candidates?.[0];
  const text = (candidate?.content?.parts || []).map(p => p?.text || "").join("").trim();
  if (!text || candidate?.finishReason === "MAX_TOKENS") {
    throw new Error(`No complete answer (${candidate?.finishReason || "empty"})`);
  }
  return text;
}

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: "GEMINI_API_KEY is not configured in Vercel." });

  const { prompt, max_tokens } = req.body || {};
  if (!prompt) return res.status(400).json({ error: "Prompt is required" });

  // These models also spend tokens on thinking, so leave plenty of room for the answer
  const maxTokens = Math.min(Math.max(Number(max_tokens) || 0, 8192), 16384);
  const end = Date.now() + TOTAL_MS;
  // The main model gets two tries, each backup model gets one
  const tries = [MODELS[0], ...MODELS];
  let last;

  for (let i = 0; i < tries.length; i++) {
    const left = end - Date.now();
    if (left < 2000) break;
    try {
      const text = await callGemini(tries[i], key, prompt, maxTokens, Math.min(ATTEMPT_MS, left));
      return res.status(200).json({ text, model: tries[i] });
    } catch (error) {
      last = error;
      console.error(`Gemini ${tries[i]} failed:`, error.status || "", error.message);
      // A wrong key or a bad request fails the same way on every model
      if ([400, 401, 403].includes(error.status)) break;
      if (i === 0) {
        if (error.name === "TimeoutError" || error.status === 404) i++; // skip the second try
        else await wait(800);
      }
    }
  }
  return res.status(last?.status || 502).json({ error: last?.message || "Unable to reach Gemini." });
}
