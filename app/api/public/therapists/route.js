// WordPress pages call this API from the browser; audit proxies it because the
// API only allows the nafsihealth.com origin. Responses are passed through as-is.
export const runtime = "nodejs";

const source = "https://api.nafsihealth.com/api/public/therapists";
const allowed = ["q", "type", "specialistType", "language", "focus", "page", "pageSize"];

export async function GET(request) {
  const query = new URL(request.url).searchParams;
  const upstream = new URL(source);
  for (const name of allowed) {
    const value = query.get(name);
    if (value === null) continue;
    if (value.length > 150 || (["page", "pageSize"].includes(name) && !/^[1-9]\d{0,2}$/.test(value))) {
      return Response.json({ message: "Invalid therapist filter." }, { status: 400 });
    }
    upstream.searchParams.set(name, value);
  }

  try {
    const response = await fetch(upstream, {
      signal: AbortSignal.timeout(8000),
      headers: { Accept: "application/json" },
      next: { revalidate: 120 },
    });
    if (!response.ok) throw new Error("Therapist directory returned " + response.status);
    return new Response(await response.text(), {
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  } catch {
    return Response.json({ message: "The therapist directory is temporarily unavailable." }, { status: 502 });
  }
}
