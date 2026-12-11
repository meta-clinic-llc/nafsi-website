// WordPress pages call this API from the browser; audit proxies it because the
// API only allows the nafsihealth.com origin. Responses are passed through as-is.
export const runtime = "nodejs";

import { getTherapists } from "../../../../lib/therapist-upstream.mjs";

const source = "https://api.nafsihealth.com/api/public/therapists";
const allowed = ["q", "type", "specialistType", "language", "focus", "page", "pageSize"];
const noStore = { "Cache-Control": "no-store" };

export async function GET(request) {
  const query = new URL(request.url).searchParams;
  const upstream = new URL(source);
  for (const name of allowed) {
    const value = query.get(name);
    if (value === null) continue;
    if (value.length > 150 || (["page", "pageSize"].includes(name) && !/^[1-9]\d{0,2}$/.test(value))) {
      return Response.json({ message: "Invalid therapist filter." }, { status: 400, headers: noStore });
    }
    upstream.searchParams.set(name, value);
  }

  try {
    const body = await getTherapists(upstream);
    return new Response(body, {
      headers: { ...noStore, "Content-Type": "application/json; charset=utf-8" },
    });
  } catch {
    return Response.json({ message: "The therapist directory is temporarily unavailable." }, { status: 502, headers: noStore });
  }
}
