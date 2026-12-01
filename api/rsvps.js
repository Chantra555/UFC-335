const { createClient } = require("@supabase/supabase-js");

function createSupabaseClient() {
  const url = process.env.SUPABASE_URL;
  const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !publishableKey) return null;

  return createClient(url, publishableKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  const supabase = createSupabaseClient();
  if (!supabase) {
    console.error("Missing SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY.");
    return res.status(503).json({ error: "RSVP service is not configured." });
  }

  if (req.method === "GET") {
    try {
      const { data, error } = await supabase
        .from("rsvps")
        .select("name, status, party_size, created_at")
        .order("created_at", { ascending: true });

      if (error) {
        console.error("Could not load RSVPs from Supabase.", error);
        return res.status(502).json({ error: "Could not load RSVPs." });
      }

      return res.status(200).json({ rsvps: data });
    } catch (error) {
      console.error("Could not load RSVPs from Supabase.", error);
      return res.status(502).json({ error: "Could not load RSVPs." });
    }
  }

  const body = req.body && typeof req.body === "object" && !Array.isArray(req.body)
    ? req.body
    : null;
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const status = body?.status;
  const partySize = body?.partySize;

  if (
    !name ||
    Array.from(name).length > 60 ||
    !["yes", "maybe", "no"].includes(status) ||
    !Number.isInteger(partySize) ||
    partySize < 1 ||
    partySize > 2147483647
  ) {
    return res.status(400).json({ error: "Enter a valid name, RSVP status, and crew size." });
  }

  try {
    const { error } = await supabase.from("rsvps").insert({
      name,
      status,
      party_size: partySize,
    });

    if (error) {
      console.error("Could not save RSVP to Supabase.", error);
      return res.status(502).json({ error: "Could not save your RSVP." });
    }

    return res.status(201).json({ ok: true });
  } catch (error) {
    console.error("Could not save RSVP to Supabase.", error);
    return res.status(502).json({ error: "Could not save your RSVP." });
  }
};
