const { db, COSTS, SLIDE, slideCost, auth, isAdmin } = require('./_lib');

const TONES = {
  Onam: "Onasiga yozayotgandek: hurmatli, mehribon, iliq, 'onajon' kabi so'zlar bilan, soddaligicha.",
  "Do'stim": "Yaqin do'stga: samimiy, norasmiy, hazil va kinoyani tushunib, mos hazil bilan javob ber.",
  Mijoz: "Mijozga: professional, xushmuomala, aniq, foydali va sotuvga yo'naltirilgan.",
  Begona: "Begona odamga: ehtiyotkor, qisqa, xushmuomala, shaxsiy ma'lumot bermasdan."
};
const HUMAN = "Tabiiy insoniy uslubda yoz: gap uzunliklari xilma-xil, shablon va sun'iy iboralardan qoch, aniq misollar va o'z fikringni qo'sh, mavzuni takrorlama.";

function system(task, contact, platform) {
  const base = "Sen SUPER-AI HUB yordamchisisan. Foydalanuvchi qaysi tilda yozsa, shu tilda (asosan o'zbekcha) javob ber. ";
  if (task === 'dm') {
    return base + "Kelgan xabarga javob matnini yoz. Xabardagi hazil, kinoya yoki hissiyotni aniqla va unga mos javob ber. " +
      (TONES[contact] || TONES.Begona) + " Faqat tayyor javob matnini ber.";
  }
  if (task === 'post') return base + `${platform || 'Telegram'} uchun jozibali post matni yoz (sarlavha, asosiy matn, mos hashtag/emoji). ` + HUMAN;
  if (task === 'plan') return base + `${platform || 'Telegram'} uchun 7 kunlik kontent-reja tuz: har kun uchun g'oya, format va qisqa matn yo'nalishi.`;
  if (task === 'slide') return base + "Taqdimot uchun slaydma-slayd reja yoz: har slaydga sarlavha, 3-5 ta tezis va ma'ruzachi uchun qisqa izoh.";
  if (task === 'book') return base + "Ilmiy-badiiy hujjat bo'limini to'liq yoz (kitob bo'limi yoki mustaqil ish). " + HUMAN;
  return base + 'Aniq va foydali javob ber.';
}

async function call(p, sys, prompt) {
  let url = p.endpoint, headers = { 'Content-Type': 'application/json' }, body;
  if (p.kind === 'anthropic') {
    url = url || 'https://api.anthropic.com/v1/messages';
    headers['x-api-key'] = p.api_key;
    headers['anthropic-version'] = '2023-06-01';
    body = { model: p.model, max_tokens: 4096, system: sys, messages: [{ role: 'user', content: prompt }] };
  } else if (p.kind === 'gemini') {
    url = (url || `https://generativelanguage.googleapis.com/v1beta/models/${p.model}:generateContent`) + `?key=${encodeURIComponent(p.api_key)}`;
    body = { systemInstruction: { parts: [{ text: sys }] }, contents: [{ role: 'user', parts: [{ text: prompt }] }] };
  } else {
    headers.Authorization = 'Bearer ' + p.api_key;
    body = { model: p.model, messages: [{ role: 'system', content: sys }, { role: 'user', content: prompt }] };
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 40000);
  let r, j;
  try {
    r = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body), signal: ctrl.signal });
    j = await r.json().catch(() => ({}));
  } catch (e) {
    throw new Error(`${p.name}: javob kelmadi (40 soniya kutildi)`);
  } finally { clearTimeout(timer); }
  if (!r.ok) throw new Error(`${p.name}: ${(j.error && (j.error.message || j.error)) || r.status}`);
  const text = p.kind === 'anthropic' ? j.content && j.content[0] && j.content[0].text
    : p.kind === 'gemini' ? j.candidates && j.candidates[0] && j.candidates[0].content.parts.map(x => x.text).join('')
    : j.choices && j.choices[0] && j.choices[0].message.content;
  if (!text) throw new Error(`${p.name}: bo'sh javob`);
  return text;
}

module.exports = async (req, res) => {
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'POST kerak' });
    const user = await auth(req);
    if (!user) return res.status(401).json({ error: 'Kirish talab qilinadi' });
    const { task = 'chat', contact = '', platform = '' } = req.body || {};
    const prompt = String((req.body || {}).prompt || '');
    if (!COSTS[task]) return res.status(400).json({ error: "Noma'lum vazifa" });
    const slides = Math.min(SLIDE.max, Math.max(1, parseInt(req.body.slides) || SLIDE.free));
    let cost = task === 'slide' ? slideCost(slides) : COSTS[task];
    if (isAdmin(req, user)) cost = 0;
    const full = task === 'slide' ? `Slaydlar soni: ${slides} ta.\n${prompt}` : prompt;
    if (!prompt.trim() || prompt.length > 12000) return res.status(400).json({ error: "Matn bo'sh yoki juda uzun" });

    let bal = user.credits;
    if (cost > 0) {
      const { data } = await db.rpc('spend_credits', { uid: user.id, amt: cost });
      bal = data;
      if (bal === null || bal < 0) return res.status(402).json({ error: 'Kredit yetarli emas', needCredits: true });
    }

    const { data: list } = await db.from('providers').select('*')
      .eq('enabled', true).neq('api_key', '').contains('tasks', [task]).order('priority');

    if (!list || !list.length) {
      if (cost > 0) await db.rpc('add_credits', { uid: user.id, amt: cost });
      return res.json({
        credits: cost > 0 ? user.credits : bal, provider: 'demo',
        text: `[DEMO REZIM] Hali API kalit kiritilmagan.\n\nVazifa: ${task}${contact ? ' (' + contact + ')' : ''}\nSo'rov: ${prompt.slice(0, 300)}\n\nAdmin paneldan kalit kiritilsa, bu yerda real SI javobi chiqadi.`
      });
    }

    const sys = system(task, contact, platform);
    let lastErr = '';
    for (const p of list) {
      try {
        const text = await call(p, sys, full);
        return res.json({ text, credits: bal, provider: p.name });
      } catch (e) { lastErr = e.message; }
    }
    if (cost > 0) {
      const { data: back } = await db.rpc('add_credits', { uid: user.id, amt: cost });
      res.status(502).json({ error: 'SI javob bermadi: ' + lastErr + ` (kredit qaytarildi: ${back})` });
    } else {
      res.status(502).json({ error: 'SI javob bermadi: ' + lastErr });
    }
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};
