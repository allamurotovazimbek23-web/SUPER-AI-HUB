function render() {
  if (!S.me) return renderAuth();
  const tabs = [['dm', '💬', 'Lichka'], ['social', '📣', 'Tarmoq'], ['docs', '📚', 'Hujjat'], ['credit', '💳', 'Kredit']];
  if (S.me.isAdmin) tabs.push(['admin', '⚙️', 'Admin']);
  const body = { dm: tabDm, social: tabSocial, docs: tabDocs, credit: tabCredit, admin: () => '<div id="adm" class="text-sm text-slate-400">Yuklanmoqda...</div>' }[S.tab]();
  $('#root').innerHTML = `
  <header class="flex items-center justify-between p-4 sticky top-0 bg-slate-950/90 backdrop-blur z-10" style="padding-top:max(1rem,env(safe-area-inset-top))">
    <div data-a="tap" class="font-extrabold text-lg select-none">⚡ SUPER-AI HUB</div>
    <div class="flex items-center gap-2"><span class="bg-indigo-600/20 text-indigo-300 rounded-full px-3 py-1 text-xs font-semibold">💎 <span id="bal">${S.me.credits}</span></span><button data-a="logout" class="${B2}">Chiqish</button></div>
  </header>
  <main class="px-4">${body}</main>
  <nav class="fixed bottom-0 inset-x-0 bg-slate-900 border-t border-slate-800 flex justify-around" style="padding-bottom: env(safe-area-inset-bottom)">
      ${tabs.map(t => `<button data-a="tab" data-t="${t[0]}" class="flex-1 py-2 text-xs ${S.tab === t[0] ? 'text-indigo-400' : 'text-slate-400'}"><div class="text-xl">${t[1]}</div>${t[2]}</button>`).join('')}
  </nav>`;
  if (S.tab === 'admin') loadAdmin();
  if (S.tab === 'docs') slideHint();
}

function renderAuth() {
  const su = S.mode === 'signup';
  $('#root').innerHTML = `
  <div class="p-6 pt-16">
    <h1 class="text-3xl font-extrabold text-center">⚡ SUPER-AI HUB</h1>
    <p class="text-center text-slate-400 text-sm mt-2 mb-8">Barcha sun'iy intellektlar bitta ilovada</p>
    <div class="${C}">
      <h2 class="font-bold mb-3">${su ? "Ro'yxatdan o'tish (+50 kredit sovg'a)" : 'Kirish'}</h2>
      <input id="em" type="email" autocomplete="email" placeholder="Elektron pochta" class="${I}">
      <input id="pw" type="password" autocomplete="${su ? 'new-password' : 'current-password'}" placeholder="Parol (kamida 6 belgi)" class="${I}">
      ${su ? '' : `<input id="as" type="password" placeholder="Admin kalit (ixtiyoriy)" class="${I}">`}
      <button data-a="auth" class="${B} w-full">${su ? "Ro'yxatdan o'tish" : 'Kirish'}</button>
      <button data-a="mode" class="w-full text-xs text-indigo-400 mt-3">${su ? 'Akkauntim bor — kirish' : "Akkaunt yo'q — ro'yxatdan o'tish"}</button>
    </div>
  </div>`;
}

