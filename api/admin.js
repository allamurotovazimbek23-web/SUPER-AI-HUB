const { db, PLANS, auth, isAdmin } = require('./_lib');

module.exports = async (req, res) => {
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'POST kerak' });
    const user = await auth(req);
    if (!user || !isAdmin(req, user)) return res.status(403).json({ error: 'Ruxsat yo\'q' });
    const b = req.body || {};

    if (b.action === 'list') {
      const [pr, us, pa, st] = await Promise.all([
        db.from('providers').select('*').order('priority'),
        db.from('profiles').select('id,email,credits,created_at').order('created_at', { ascending: false }).limit(200),
        db.from('payments').select('id,user_id,email,plan,amount,credits,note,status,created_at').eq('status', 'pending').order('created_at'),
        db.from('settings').select('*')
      ]);
      return res.json({
        providers: (pr.data || []).map(({ api_key, ...p }) => ({ ...p, hasKey: !!api_key, last4: api_key ? api_key.slice(-4) : '' })),
        users: us.data || [],
        payments: pa.data || [],
        settings: Object.fromEntries((st.data || []).map(r => [r.key, r.value]))
      });
    }

    if (b.action === 'image') {
      const { data: p } = await db.from('payments').select('image').eq('id', b.payment_id).single();
      return res.json({ image: (p && p.image) || '' });
    }

    if (b.action === 'saveProvider') {
      const row = {
        name: String(b.name || '').trim(), kind: b.kind, endpoint: String(b.endpoint || '').trim(),
        model: String(b.model || '').trim(), priority: parseInt(b.priority) || 10, enabled: b.enabled !== false,
        tasks: (b.tasks || []).filter(t => ['chat', 'dm', 'post', 'plan', 'book', 'slide'].includes(t))
      };
      if (!row.name || !row.model || !['openai', 'anthropic', 'gemini'].includes(row.kind)) {
        return res.status(400).json({ error: 'Nom, model va tur kerak' });
      }
      if (b.api_key) row.api_key = String(b.api_key).trim();
      const q = b.id ? db.from('providers').update(row).eq('id', b.id) : db.from('providers').insert(row);
      const { error } = await q;
      if (error) throw error;
      return res.json({ ok: true });
    }

    if (b.action === 'deleteProvider') {
      const { error } = await db.from('providers').delete().eq('id', b.id);
      if (error) throw error;
      return res.json({ ok: true });
    }

    if (b.action === 'setCredits') {
      const n = parseInt(b.credits);
      if (!(n >= 0)) return res.status(400).json({ error: "Kredit noto'g'ri" });
      const { error } = await db.from('profiles').update({ credits: n }).eq('id', b.user_id);
      if (error) throw error;
      return res.json({ ok: true });
    }

    if (b.action === 'approve' || b.action === 'reject') {
      const { data: p } = await db.from('payments').select('*').eq('id', b.payment_id).single();
      if (!p || p.status !== 'pending') return res.status(400).json({ error: "To'lov topilmada yoki ko'rib chiqilgan" });
      const { data: upd } = await db.from('payments')
        .update({ status: b.action === 'approve' ? 'approved' : 'rejected' })
        .eq('id', p.id).eq('status', 'pending').select();
      if (!upd || !upd.length) return res.status(409).json({ error: 'Allaqachon ko\'rib chiqilgan' });
      if (b.action === 'approve') await db.rpc('add_credits', { uid: p.user_id, amt: p.credits });
      return res.json({ ok: true });
    }

    if (b.action === 'saveSettings') {
      const keys = ['card', 'owner', 'phone', 'telegram'];
      const rows = keys.filter(k => b[k] !== undefined).map(k => ({ key: k, value: String(b[k] || '').trim() }));
      const { error } = await db.from('settings').upsert(rows);
      if (error) throw error;
      return res.json({ ok: true });
    }

    res.status(400).json({ error: "Noma'lum amal" });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};
