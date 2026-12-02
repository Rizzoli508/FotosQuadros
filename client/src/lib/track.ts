// Funil próprio: avisa o servidor cada etapa que a visitante alcança (uma vez por etapa por visita).
// Não manda dados pessoais: só um id aleatório da visita, a etapa, a página de entrada, a origem e o aparelho.

function store(): Storage | null {
  try { return window.sessionStorage; } catch { return null; }
}

function sessionInfo() {
  const s = store();
  let sid = '', path = '', src = '';
  try { sid = s?.getItem('rt_sid') || ''; path = s?.getItem('rt_path') || ''; src = s?.getItem('rt_src') || ''; } catch {}
  if (!sid) {
    sid = Math.random().toString(36).slice(2) + Date.now().toString(36);
    path = window.location.pathname;
    const q = new URLSearchParams(window.location.search);
    src = q.get('utm_content') || q.get('utm_campaign') || q.get('utm_source') || (q.get('fbclid') ? 'facebook' : '')
      || (document.referrer && !document.referrer.includes(window.location.host) ? new URL(document.referrer).hostname : '');
    try { s?.setItem('rt_sid', sid); s?.setItem('rt_path', path); s?.setItem('rt_src', src); } catch {}
    // Clique do anúncio (fbclid): guardado para a API de Conversões da Meta casar a venda com o anúncio
    const fbclid = q.get('fbclid');
    if (fbclid) { try { s?.setItem('rt_fbclid', fbclid); s?.setItem('rt_fbclid_at', String(Date.now())); } catch {} }
  }
  return { sid, path, src };
}

const sent = new Set<string>();

export function track(step: string, extra: { pack?: number } = {}) {
  try {
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') return;
    const { sid, path, src } = sessionInfo();
    const key = `${sid}:${step}`;
    let done = sent.has(key);
    try { done = done || store()?.getItem(`rt_${step}`) === '1'; } catch {}
    if (done) return;
    sent.add(key);
    try { store()?.setItem(`rt_${step}`, '1'); } catch {}
    const dev = /Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'celular' : 'computador';
    const body = JSON.stringify({ sid, step, path, src, dev, ...extra });
    const blob = new Blob([body], { type: 'application/json' });
    if (!navigator.sendBeacon?.('/api/t', blob)) {
      fetch('/api/t', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
    }
  } catch {}
}

/** Id da visita, mandado junto com o pagamento para o servidor marcar "pagou" mesmo com o site fechado. */
export function visitId(): string {
  try { return sessionInfo().sid; } catch { return ''; }
}

/** Identificadores do Facebook do navegador, mandados com o pagamento para a API de Conversões. */
export function fbIds(): { fbp?: string; fbc?: string; sourceUrl: string } {
  const cookie = (n: string) => { try { return document.cookie.split('; ').find(c => c.startsWith(n + '='))?.split('=')[1]; } catch { return undefined; } };
  let fbc = cookie('_fbc');
  if (!fbc) {
    try {
      const id = window.sessionStorage.getItem('rt_fbclid');
      const at = window.sessionStorage.getItem('rt_fbclid_at') || String(Date.now());
      if (id) fbc = `fb.1.${at}.${id}`;
    } catch {}
  }
  let path = window.location.pathname;
  try { path = window.sessionStorage.getItem('rt_path') || path; } catch {}
  return { fbp: cookie('_fbp'), fbc, sourceUrl: window.location.origin + path };
}
