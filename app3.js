const outBox = () => `
  <div class="${C}"><div id="out" class="whitespace-pre-wrap text-sm min-h-[3rem] text-slate-200">${esc(S.out) || '<span class="text-slate-500">Natija shu yerda chiqadi</span>'}</div>
  <div class="flex gap-2 flex-wrap mt-3"><button data-a="dl" data-k="copy" class="${B2}">📋 Nusxa</button><button data-a="dl" data-k="doc" class="${B2}">📄 .doc</button><button data-a="dl" data-k="txt" class="${B2}">📝 .txt</button><button data-a="dl" data-k="pdf" class="${B2}">📕 PDF</button></div></div>`;

const tabDm = () => `
  <div class="${C}"><h2 class="font-bold mb-2">Lichka javobi <span class="text-xs text-slate-400">(2 kredit)</span></h2>
  <select id="contact" class="${I}"><option>Onam</option><option>Do'stim</option><option>Mijoz</option><option>Begona</option></select>
  <textarea id="p" rows="4" placeholder="Kelgan xabarni yoki vaziyatni yozing..." class="${I}"></textarea>
  <button data-a="run" data-m="dm" class="${B} w-full">Javob yozish</button></div>${outBox()}`;

const tabSocial = () => `
  <div class="${C}"><h2 class="font-bold mb-2">Ijtimoiy tarmoq <span class="text-xs text-slate-400">(post 2, reja 8 kredit)</span></h2>
  <select id="plat" class="${I}"><option>Telegram</option><option>Instagram</option></select>
  <select id="stype" class="${I}"><option value="post">Post matni</option><option value="plan">7 kunlik kontent-reja</option></select>
  <textarea id="p" rows="4" placeholder="Mavzu, auditoriya, maqsad..." class="${I}"></textarea>
  <button data-a="run" data-m="social" class="${B} w-full">Yaratish</button></div>${outBox()}`;

const tabDocs = () => `
  <div class="${C}"><h2 class="font-bold mb-2">Hujjat va kitob <span class="text-xs text-slate-400">(bo'lim/ish 10 kredit; slayd ${S.me.slide.free} tagacha ${S.me.costs.slide}, har keyingisi +${S.me.slide.extra})</span></h2>
  <select id="dtype" class="${I}"><option value="book">Kitob bo'limO