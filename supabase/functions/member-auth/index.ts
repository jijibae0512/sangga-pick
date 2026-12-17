import { createClient } from "npm:@supabase/supabase-js@2.120.1";

const api = Deno.env.get("SUPABASE_URL")!;
const options = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
};
const admin = createClient(
  api,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  options,
);
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "apikey, content-type, authorization, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};
const reply = (status: number, body: object) =>
  Response.json(body, { status, headers });
const fail = (status: number, code: string) => reply(status, { code });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS")
    return new Response(null, { headers, status: 204 });
  if (req.method !== "POST") return fail(405, "method_not_allowed");
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return fail(415, "invalid_input");
  try {
    const body = await req.json().catch(() => null);
    if (!body || !["signup", "login"].includes(body.action))
      return fail(400, "invalid_input");
    const { password, phone } = body;
    const signup = body.action === "signup";
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (
      typeof phone !== "string" ||
      !/^\+8210\d{8}$/.test(phone) ||
      (signup && (!name || name.length > 50))
    )
      return fail(400, "invalid_input");
    if (
      typeof password !== "string" ||
      password.length < 8 ||
      new TextEncoder().encode(password).length > 72
    )
      return fail(400, "weak_password");

    const contact = phone.slice(1);
    const ip =
      req.headers.get("cf-connecting-ip") ||
      req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ||
      "unknown";
    const { data: lookup, error: dbError } = await admin.rpc(
      "sangga_auth_lookup",
      { contact, client_ip: ip, registering: signup },
    );
    if (dbError || !lookup) return fail(503, "unavailable");
    if (lookup.limited) return fail(429, "rate_limited");
    // The random address has no mailbox. Never mark the contact number verified.
    const email = lookup.email || crypto.randomUUID() + "@members.invalid";
    let id = lookup.id;
    if (signup) {
      // Admin provisioning must still respect the project signup switch.
      const settings = await fetch(api + "/auth/v1/settings", {
        headers: { apikey: Deno.env.get("SUPABASE_ANON_KEY")! },
        signal: AbortSignal.timeout(6000),
      });
      if (!settings.ok) return fail(503, "unavailable");
      const config = await settings.json();
      if (config.disable_signup !== false || !config.external?.email)
        return fail(403, "signup_disabled");
      if (id) return fail(409, "phone_exists");
      const { data, error } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        phone,
        phone_confirm: false,
        app_metadata: { sangga_login: "v1", contact },
        user_metadata: { name },
      });
      if (error || !data.user)
        return fail(
          400,
          error?.code === "weak_password" ? "weak_password" : "signup_failed",
        );
      id = data.user.id;
    }
    // A separate, unprivileged client handles each password grant.
    const auth = createClient(
      api,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      options,
    ).auth;
    const { data, error } = await auth.signInWithPassword({ email, password });
    if (error?.status === 429) return fail(429, "rate_limited");
    if (!data.session || !id || data.user?.id !== id)
      return signup
        ? fail(503, "login_required")
        : fail(401, "invalid_credentials");
    const { access_token, refresh_token } = data.session;
    return reply(200, { access_token, refresh_token });
  } catch {
    return fail(503, "unavailable");
  }
});
