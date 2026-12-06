
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const I = 'w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-sm mb-2 outline-none focus:border-indigo-500';
const B = 'rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-sm font-semibold';
const B2 = 'rounded-lg bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs';
const C = 'rounded-2xl bg-slate-900 border border-slate-800 p-4 mb-3';
const S = { t: localStorage.getItem('t'), r: localStorage.getItem('r'), me: null, tab: 'dm', mode: 'login', as: sessionStorage.getItem('as') || '', out: '', taps: 0, ad: null, plan: 'standard' };

function setSess(j) { S.t = j.access_token; S.r = j.refresh_token; localStorage.setItem('t', S.t); localStorage.setItem('r', S.r); }
function logout() { localStorage.clear(); sessionStorage.clear(); S.t = S.r = null; S.me = null; S.as = ''; S.out = ''; render(); }
function raw(p, b) {
  const h = { 'Content-Type': 'application/json' };
  if (S.t) h.Authorization = 'Bearer ' + S.t;
  if (S.as) h['x-admin-secret'] = S.as;
  return fetch('/api/' + p, { method: b ? 'POST' : 'GET', headers: h, body: b ? JSON.stringify(b) : undefined });
}
async function api(p, b) {
  let r = await raw(p, b);
  if (r.status === 401 && S.r && p !== 'auth') {
    const x = await fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'refresh', refresh_token: S.r }) });
    if (x.ok) { setSess(await x.json()); r = await raw(p, b); }
    else { logout(); throw new Error('Sessiya tugadi, qayta kiring'); }
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error || 'Xatolik'); e.status = r.status; e.data = j; throw e; }
  return j;
}

