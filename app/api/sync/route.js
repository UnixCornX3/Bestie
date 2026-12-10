import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";
const KEYS = ["mood", "money", "chat", "study", "due", "recipe", "glow", "profile", "weakSpots", "pantry", "briefing"];

async function handle(req, work) {
  if (!process.env.APP_PIN || req.headers.get("x-pin") !== process.env.APP_PIN) {
    await new Promise((r) => setTimeout(r, 1500));
    return Response.json({ error: "Wrong PIN" }, { status: 401 });
  }
  try {
    const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
    return await work(db.from("bestie_kv"));
  } catch (e) {
    console.error(e);
    return Response.json({ error: "Sync failed. Check your Supabase settings." }, { status: 500 });
  }
}

export const GET = (req) => handle(req, async (table) => {
  const { data, error } = await table.select("key, value, updated_at").in("key", KEYS);
  if (error) throw error;
  return Response.json({ rows: data });
});

export const POST = (req) => handle(req, async (table) => {
  const { key, value } = await req.json();
  if (!KEYS.includes(key) || value === undefined || value === null) return Response.json({ error: "Bad data" }, { status: 400 });
  const { data, error } = await table.upsert({ key, value, updated_at: new Date().toISOString() }).select("updated_at").single();
  if (error) throw error;
  return Response.json({ updated_at: data.updated_at });
});
