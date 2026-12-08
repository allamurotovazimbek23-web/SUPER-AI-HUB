const { createClient } = require('@supabase/supabase-js');

const db = createClient(
  process.env.SUPABASE_URL || 'https://placeholder.supabase.co',
  process.env.SUPABASE_SERVICE_KEY || 'placeholder-key',
  { auth: { persistSession: false, autoRefreshToken: false } }
);

function envOk() {
  return !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_KEY);
}

const COSTS = { chat: 2, dm: 2, post: 2, plan: 8, slide: 8, book: 10 };
const SLIDE = { free: 8, extra: 2, max: 30 };
function slideCost(n) { return n <= SLIDE.free ? 0 : COSTS.slide + (n - SLIDE.free) * SLIDE.extra; }
const PLANS = {
  free: { name: 'Bepul', price: 0, credits: 50 },
  standard: { name: 'Standart', price: 29000, credits: 250 },
  pro: { name: 'Pro', price: 79000, credits: 800 }
};

async function auth(req) {
  const t = (req.headers.authorization || '').replace('Bearer ', '');
  if (!t) return null;
  const { data, error } = await db.auth.getUser(t);
  if (error || !data.user) return null;
  const { data: p } = await db.from('profiles').select('*').eq('id', data.user.id).maybeSingle();
  if (p) return p;
  const email = String(data.user.email || '').toLowerCase();
  if (!email) return null;
  const { data: created } = await db.from('profiles')
    .upsert({ id: data.user.id, email, credits: PLANS.free.credits }, { onConflict: 'id' })
    .select().maybeSingle();
  return created || null;
}

function isAdmin(req, user) {
  const s = req.headers['x-admin-secret'];
  if (s && process.env.ADMIN_SECRET && s === process.env.ADMIN_SECRET) return true;
  return !!(user && process.env.ADMIN_EMAIL && user.email.toLowerCase() === process.env.ADMIN_EMAIL.toLowerCase());
}

module.exports = { db, envOk, COSTS, PLANS, SLIDE, slideCost, auth, isAdmin };
