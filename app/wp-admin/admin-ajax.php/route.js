import { randomBytes, timingSafeEqual } from "node:crypto";
import { requestUrl } from "../../../lib/request-url.mjs";
import { subscribe } from "../../../lib/subscriptions.mjs";
import { BodyTooLargeError, readLimitedBody } from "../../../lib/limited-body.mjs";

export const runtime = "nodejs";

const confirmation = "Thanks! We’ve received your submission and will get back to you shortly.";
const forms = {
  "1584": { invalid: "Please enter a valid email address.", success: confirmation },
  "2425": { invalid: "يرجى إدخال عنوان بريد إلكتروني صالح.", success: confirmation },
};
const actionName = "forminator_submit_form_custom-forms";
const nonceName = "nafsi_signup";

function json(payload, options) {
  return Response.json(payload, options);
}

function validNonce(request, nonce) {
  const match = request.headers.get("cookie")?.match(/(?:^|;\s*)nafsi_signup=([0-9a-f]{32})(?:;|$)/);
  return typeof nonce === "string" && /^[0-9a-f]{32}$/.test(nonce)
    && !!match && timingSafeEqual(Buffer.from(match[1], "hex"), Buffer.from(nonce, "hex"));
}

export async function POST(request) {
  const origin = request.headers.get("origin");
  const requestOrigin = requestUrl(request).origin;
  if (origin && origin !== requestOrigin) return json({ success: false }, { status: 403 });
  let data;
  try {
    const bytes = await readLimitedBody(request, 8192);
    data = await new Response(bytes, { headers: request.headers }).formData();
  } catch (error) {
    return json({ success: false }, { status: error instanceof BodyTooLargeError ? 413 : 400 });
  }

  const action = data.get("action");
  const id = String(data.get("form_id") ?? "");
  const form = Object.hasOwn(forms, id) ? forms[id] : undefined;
  if (!form) return json({ success: false }, { status: 404 });
  if (action === "forminator_get_nonce") {
    const nonce = randomBytes(16).toString("hex");
    const secure = requestOrigin.startsWith("https:") ? "; Secure" : "";
    return json({ success: true, data: nonce }, {
      headers: { "Set-Cookie": `${nonceName}=${nonce}; Path=/; HttpOnly; SameSite=Lax; Max-Age=3600${secure}` },
    });
  }
  if (action !== actionName || !validNonce(request, data.get("forminator_nonce"))) {
    return json({ success: false, data: { message: "Please refresh the page and try again." } }, { status: 403 });
  }

  const email = String(data.get("email-1") ?? "").trim();
  // Empty domain labels and labels beginning or ending in a hyphen cannot
  // address a mail host. Reject them before storing a false success.
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.split("@")[1].split(".").some(label => !label || label.startsWith("-") || label.endsWith("-"))) {
    return json({ success: false, data: { message: form.invalid, errors: [{ "email-1": form.invalid }] } });
  }
  await subscribe(id, email);
  return json({ success: true, data: { message: form.success, behavior: "behaviour-thankyou" } });
}
