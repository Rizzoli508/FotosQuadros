import { useEffect, useState } from 'react';
import Financeiro from './PainelFinanceiro';

type Step = { id: string; label: string };
type Group = { name: string; funnel: number[] };
type Data = {
  range: { from: string; to: string };
  steps: Step[];
  total: number[];
  byPath: Group[];
  bySource: Group[];
  byDevice: Group[];
  extras: Record<string, number>;
  recent: { at: number; mins: number; path?: string; src?: string; dev?: string; reached?: string; erro: boolean }[];
};

function getKey(): string {
  const fromHash = new URLSearchParams(window.location.hash.slice(1)).get('k');
  try {
    if (fromHash) { localStorage.setItem('painel_k', fromHash); history.replaceState(null, '', '/painel'); return fromHash; }
    return localStorage.getItem('painel_k') || '';
  } catch { return fromHash || ''; }
}

const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '—');
const PERIODS = [{ d: 1, o: 0, l: 'Hoje' }, { d: 1, o: 1, l: 'Ontem' }, { d: 2, o: 0, l: 'Ontem e hoje' }, { d: 7, o: 0, l: '7 dias' }, { d: 30, o: 0, l: '30 dias' }];

export default function Painel() {
  const [key, setKey] = useState(getKey);
  const [input, setInput] = useState('');
  const [days, setDays] = useState(1);
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const load = async () => {
    if (!key) return;
    setLoading(true); setErr('');
    try {
      const r = await fetch(`/api/painel/funil?days=${days}&offset=${offset}&k=${encodeURIComponent(key)}`);
      if (r.status === 401) { setErr('Chave inválida.'); setKey(''); try { localStorage.removeItem('painel_k'); } catch {} return; }
      if (!r.ok) throw new Error();
      setData(await r.json());
    } catch { setErr('Não consegui carregar agora. Tente de novo.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); const t = setInterval(load, 60_000); return () => clearInterval(t); }, [key, days, offset]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!key) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center p-4">
        <form className="bg-white rounded-xl shadow p-6 w-full max-w-sm space-y-3" onSubmit={e => { e.preventDefault(); try { localStorage.setItem('painel_k', input); } catch {} setKey(input); }}>
          <h1 className="text-lg font-semibold">Painel Retravium</h1>
          <input className="w-full border rounded-lg px-3 py-2" placeholder="Chave de acesso" value={input} onChange={e => setInput(e.target.value)} />
          {err && <p className="text-sm text-red-600">{err}</p>}
          <button className="w-full bg-stone-900 text-white rounded-lg py-2">Entrar</button>
        </form>
      </div>
    );
  }

  // Maior queda entre uma etapa e a seguinte
  let worst = -1, worstRate = 2;
  if (data) data.total.forEach((n, i) => { if (i > 0 && data.total[i - 1] >= 3) { const r = n / data.total[i - 1]; if (r < worstRate) { worstRate = r; worst = i; } } });

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-semibold">Painel Retravium</h1>
          <div className="flex flex-wrap gap-1">
            {PERIODS.map(p => (
              <button key={p.l} onClick={() => { setDays(p.d); setOffset(p.o); }}
                className={`px-3 py-1.5 rounded-lg text-sm border ${days === p.d && offset === p.o ? 'bg-stone-900 text-white border-stone-900' : 'bg-white'}`}>{p.l}</button>
            ))}
            <button onClick={load} className="px-3 py-1.5 rounded-lg text-sm border bg-white">{loading ? '…' : 'Atualizar'}</button>
          </div>
        </div>
        {err && <p className="text-sm text-red-600">{err}</p>}
        <Financeiro k={key} days={days} offset={offset} />
        {data && (
          <>
            <section className="bg-white rounded-xl shadow-sm p-4 space-y-2">
              <p className="text-xs text-stone-500">Cada linha conta as visitas que chegaram até aquela etapa. Atualiza sozinho a cada minuto (os dados chegam com até 5 min de atraso).</p>
              {data.steps.map((s, i) => {
                const n = data.total[i]; const top = data.total[0] || 1;
                return (
                  <div key={s.id} className={`rounded-lg p-2 ${i === worst ? 'bg-red-50 ring-1 ring-red-200' : ''}`}>
                    <div className="flex justify-between text-sm mb-1 gap-2">
                      <span className="font-medium">{s.label}</span>
                      <span className="tabular-nums whitespace-nowrap">
                        <b>{n}</b>
                        {i > 0 && <span className="text-stone-500"> · {pct(n, data.total[i - 1])} da etapa anterior</span>}
                      </span>
                    </div>
                    <div className="h-3 bg-stone-100 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${i === worst ? 'bg-red-400' : 'bg-stone-800'}`} style={{ width: `${(n / top) * 100}%` }} />
                    </div>
                    {i === worst && <p className="text-xs text-red-700 mt-1">Maior queda: {data.total[i - 1] - n} de {data.total[i - 1]} pararam antes desta etapa.</p>}
                  </div>
                );
              })}
              <p className="text-xs text-stone-500 pt-1">Enviaram todas as fotos: {data.extras.fotos_ok ?? 0} · Copiaram o código Pix: {data.extras.pix_copiado ?? 0} · Erro ao pagar: {data.extras.pagamento_erro ?? 0}</p>
            </section>

            <Table title="Por página de entrada (anúncio)" steps={data.steps} groups={data.byPath} />
            <Table title="Por aparelho" steps={data.steps} groups={data.byDevice} />
            <Table title="Por origem" steps={data.steps} groups={data.bySource} />

            <section className="bg-white rounded-xl shadow-sm p-4">
              <h2 className="font-semibold mb-2">Últimas visitas</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-stone-500"><th className="py-1 pr-3">Hora</th><th className="pr-3">Entrada</th><th className="pr-3">Aparelho</th><th className="pr-3">Tempo</th><th>Parou em</th></tr></thead>
                  <tbody>
                    {data.recent.map((r, i) => (
                      <tr key={i} className="border-t">
                        <td className="py-1 pr-3 whitespace-nowrap">{new Date(r.at).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</td>
                        <td className="pr-3">{r.path}</td>
                        <td className="pr-3">{r.dev}</td>
                        <td className="pr-3 whitespace-nowrap">{r.mins < 1 ? '< 1 min' : `${r.mins} min`}</td>
                        <td>{r.reached}{r.erro && <span className="text-red-600"> (erro no pagamento)</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}

function Table({ title, steps, groups }: { title: string; steps: Step[]; groups: Group[] }) {
  if (!groups.length) return null;
  // Colunas resumidas: entrou, prévia, checkout, pagou
  const cols = ['visita', 'foto', 'previa', 'oferta', 'pacotes', 'checkout', 'pagou'].map(id => steps.findIndex(s => s.id === id)).filter(i => i >= 0);
  return (
    <section className="bg-white rounded-xl shadow-sm p-4">
      <h2 className="font-semibold mb-2">{title}</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-stone-500"><th className="py-1 pr-3"></th>{cols.map(i => <th key={i} className="pr-3 font-normal">{steps[i].label}</th>)}</tr></thead>
          <tbody>
            {groups.map(g => (
              <tr key={g.name} className="border-t">
                <td className="py-1 pr-3 font-medium whitespace-nowrap">{g.name}</td>
                {cols.map((i, k) => (
                  <td key={i} className="pr-3 tabular-nums whitespace-nowrap">
                    {g.funnel[i]}{k > 0 && <span className="text-stone-400 text-xs"> {pct(g.funnel[i], g.funnel[0])}</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
