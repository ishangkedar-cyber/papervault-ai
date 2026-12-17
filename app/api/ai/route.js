const FALLBACK_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.0-flash",
  "gemini-3.0-flash-lite",
];

async function generateWithFallback(ai, contents, config) {
  let lastError;
  for (const model of FALLBACK_MODELS) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        return await ai.models.generateContent({
          model,
          contents,
          config,
        });
      } catch (err) {
        lastError = err;
        const msg = String(err?.message || "");
        const isRetryable =
          msg.includes("503") ||
          msg.includes("UNAVAILABLE") ||
          msg.includes("429") ||
          msg.includes("high demand") ||
          msg.includes("404") ||
          msg.includes("NOT_FOUND") ||
          msg.includes("no longer available");
        if (!isRetryable) throw err;
        if (msg.includes("404") || msg.includes("NOT_FOUND")) break; // jump straight to next model
        await new Promise((r) => setTimeout(r, 800 * attempt));
      }
    }
  }
  throw lastError;
}
