const DEFAULT_MAX_BYTES = 2 * 1024 * 1024;

// Read both successful and unsuccessful responses fully before releasing the
// upstream queue. Abort unusually slow or large responses instead of buffering
// unbounded data. Search terms are never logged or cached here.
export async function fetchTherapists(url, {
  fetchImpl = fetch,
  timeoutMs = Number(process.env.NAFSI_THERAPIST_TIMEOUT_MS) || 8000,
  maxBytes = DEFAULT_MAX_BYTES,
} = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error("Therapist request timed out")), timeoutMs);
  try {
    const response = await fetchImpl(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    let text = "";
    let size = 0;
    const decoder = new TextDecoder();
    const reader = response.body?.getReader();
    if (reader) {
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          size += value.byteLength;
          if (size > maxBytes) {
            controller.abort(new Error("Therapist response is too large"));
            await reader.cancel().catch(() => {});
            throw new Error("Therapist response is too large");
          }
          text += decoder.decode(value, { stream: true });
        }
        text += decoder.decode();
      } finally {
        reader.releaseLock();
      }
    }
    if (!response.ok) throw new Error("Therapist directory returned " + response.status);
    return text;
  } finally {
    clearTimeout(timer);
  }
}
