const { db, PLANS, auth } = require('./_lib');

module.exports = async (req, res) => {
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'POST kerak' });
    const u = await auth(req);
    if (!u) return res.status(401).json({ error: 'Kirish talab qilinadi' });
    const { plan, note = '', image = '' } = req.body || {};
    const p = PLANS[plan];
    if (!p || p.price === 0) return res.status(400).json({ error: "Tarif noto'g'ri" });
    if (!note.trim() && !image) return res.status(400).json({ error: "Chek rasmi yoki ma'lumotini yuboring" });
    if (image.length > 900000) return res.status(400).json({ error: 'Rasm juda katta' });
    const { error } = await db.from('payments').insert({
      user_id: u.id, email: u.email, plan, amount: p.price, credits: p.credits,
      note: note.slice(0, 500), image
    });
    if (error) throw error;
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};
