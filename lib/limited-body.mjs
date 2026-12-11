export class BodyTooLargeError extends Error {}

// Stop reading as soon as a chunk would take the request over the limit.
// Content-Length is only a hint: chunked requests may omit it or lie.
export async function readLimitedBody(request, maxBytes) {
  const declaredLength = request.headers.get('content-length');
  if (declaredLength && /^\d+$/.test(declaredLength) && Number(declaredLength) > maxBytes) {
    throw new BodyTooLargeError();
  }
  if (!request.body) return new Uint8Array();
  const reader = request.body.getReader();
  const parts = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        // Cancellation is best-effort and should not delay the 413 response.
        void reader.cancel().catch(() => {});
        throw new BodyTooLargeError();
      }
      parts.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const result = new Uint8Array(size);
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.byteLength;
  }
  return result;
}
