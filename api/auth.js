const { createClient } = require('@supabase/supabase-js');
const { db, envOk } = require('./_lib');

module.exports = async (req, res) => {
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'POST kerak' });
    if (!envOk()) return res.status(500).json({ error: "SUPABASE_URL va SUPABASE_SERVICE_KEY Vercel'da sozlanmagan. Vercel → Settings → Environment Variables'da qo'shing va qayta deploy qiling." });
    const { action, password = '', refresh_token } = req.body || {};
    const email = String(req.body.email || '').trim().toLowerCase();
    const authKey = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_KEY;
    const anon = createClient(process.env.SUPABASE_URL, authKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });

    if (action === 'refresh') {
      const { data, error } = await anon.auth.refreshSession({ refresh_token });
      if (error || !data.session) return res.status(401).json({ error: 'Sessiya tugadi' });
      return res.json({ access_token: data.session.access_token, refresh_token: data.session.refresh_token });
    }

    if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: "Email noto'g'ri" });
    if (password.length < 6) return res.status(400).json({ error: "Parol kamida 6 belgi bo'lsin" });

    if (action === 'signup') {
      const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
      if (error) return res.status(400).json({ error: "Ro'yxatdan o'tib bo'lmadi: " + error.message });
      const { error: e2 } = await db.from('profiles').insert({ id: data.user.id, email, credits: 50 });
      if (e2) {
        await db.auth.admin.deleteUser(data.user.id);
        return res.status(500).json({ error: "Profil yaratib bo'lmadi (supabase.sql ishlatilganmi?): " + e2.message });
      }
    } else if (action !== 'login') {
      return res.status(400).json({ error: "Noma'lum amal" });
    }

    const { data, error } = await anon.auth.signInWithPassword({ email, password });
    if (error || !data.session) return res.status(401).json({ error: "Email yoki parol noto'g'ri" });
    res.json({ access_token: data.session.access_token, refresh_token: data.session.refresh_token });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};
