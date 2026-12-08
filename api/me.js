const { db, COSTS, PLANS, SLIDE, auth, isAdmin } = require('./_lib');

module.exports = async (req, res) => {
  try {
    const u = await auth(req);
    if (!u) return res.status(401).json({ error: 'Kirish talab qilinadi' });
    const { data } = await db.from('settings').select('*').in('key', ['card', 'owner', 'phone', 'telegram']);
    const s = Object.fromEntries((data || []).map(r => [r.key, r.value]));
    res.json({
      email: u.email,
      credits: u.credits,
      isAdmin: isAdmin(req, u),
      plans: PLANS,
      costs: COSTS,
      slide: SLIDE,
      payment: { card: s.card || '', owner: s.owner || '', phone: s.phone || '', telegram: s.telegram || '' }
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};
