import { useEffect, useState } from 'react';

// ── Custos e retorno (painel) ────────────────────────────────────────────────
type FinDay = { day: string; sales: number; tests: number; revenue: number; ad: number; adCustom: boolean; adSyncedAt: number | null; fees: number; aiBrl: number; aiUsd: number; fixed: number; retratos: number; atendimentos: number; profit: number; byAmount: Record<string, number> };
type FinConfig = { adPerDay: number; adByDay: Record<string, number>; feePct: number; feeFixed: number; fixedMonthly: number; usdBrl: number };
const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dayLabel = (d: string) => { const [, m, dd] = d.split('-'); return `${dd}/${m}`; };

function Card({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: 'good' | 'bad' }) {
  return (
    <div className="rounded-lg border p-3">
      <p className="text-xs text-stone-500">{label}</p>
      <p className={`text-lg font-semibold tabular-nums ${tone === 'good' ? 'text-emerald-700' : tone === 'bad' ? 'text-red-600' : ''}`}>{value}</p>
      {sub && <p className="text-[11px] text-stone-500">{sub}</p>}
    </div>
  );
}

export default function Financeiro({ k, days, offset = 0 }: { k: string; days: number; offset?: number }) {
  const [fin, setFin] = useState<{ config: FinConfig; days: FinDay[] } | null>(null);
  const [edit, setEdit] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const r = await fetch(`/api/painel/financeiro?days=${days}&offset=${offset}&k=${encodeURIComponent(k)}`);
      if (r.ok) setFin(await r.json());
    } catch {}
  };
  useEffect(() => { load(); const t = setInterval(load, 60_000); return () => clearInterval(t); }, [k, days, offset]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = async (body: Record<string, unknown>) => {
    setSaving(true);
    try {
      await fetch('/api/painel/config', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, k }) });
      await load();
    } finally { setSaving(false); }
  };

  if (!fin) return <section className="bg-white rounded-xl shadow-sm p-4 text-sm text-stone-500">Carregando custos e retorno…</section>;
  const t = fin.days.reduce((a, d) => ({
    sales: a.sales + d.sales, revenue: a.revenue + d.revenue, ad: a.ad + d.ad, fees: a.fees + d.fees, aiBrl: a.aiBrl + d.aiBrl,
    fixed: a.fixed + d.fixed, profit: a.profit + d.profit, retratos: a.retratos + d.retratos, atendimentos: a.atendimentos + d.atendimentos, tests: a.tests + d.tests,
  }), { sales: 0, revenue: 0, ad: 0, fees: 0, aiBrl: 0, fixed: 0, profit: 0, retratos: 0, atendimentos: 0, tests: 0 });
  const roas = t.ad ? t.revenue / t.ad : 0;
  const cpa = t.sales ? t.ad / t.sales : 0;
  const ticket = t.sales ? t.revenue / t.sales : 0;
  const c = fin.config;
  // De onde vem o gasto: real da Meta (com a hora da última atualização) ou estimado pelo valor padrão
  const synced = fin.days.map(d => d.adSyncedAt).filter((x): x is number => !!x);
  const allSynced = synced.length === fin.days.length;
  const lastSync = synced.length ? new Date(Math.max(...synced)).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
  const adSource = allSynced ? `real da Meta · atualizado ${lastSync}` : synced.length ? `parte real (Meta ${lastSync}), parte estimada` : `estimado (${brl(c.adPerDay)}/dia)`;
  const today = fin.days[0];
  const fields: [string, string][] = [
    ['adPerDay', 'Anúncio por dia (padrão, R$)'],
    ['feePct', 'Taxa AppMax (% por venda)'],
    ['feeFixed', 'Taxa AppMax fixa (R$ por venda)'],
    ['fixedMonthly', 'Custos fixos por mês (Z-API, Railway… R$)'],
    ['usdBrl', 'Dólar (R$)'],
  ];
  const lines: [string, number, boolean][] = [
    ['Receita das vendas', t.revenue, false],
    ['Anúncios', -t.ad, false],
    [`Taxas AppMax${c.feePct || c.feeFixed ? '' : ' (preencha em Editar valores)'}`, -t.fees, false],
    [`IA: ${t.retratos} retrato${t.retratos === 1 ? '' : 's'} gerado${t.retratos === 1 ? '' : 's'}, ${t.atendimentos} atendimento${t.atendimentos === 1 ? '' : 's'} (estimado)`, -t.aiBrl, false],
    [`Custos fixos${c.fixedMonthly ? '' : ' (preencha em Editar valores)'}`, -t.fixed, false],
    ['Lucro', t.profit, true],
  ];

  return (
    <section className="bg-white rounded-xl shadow-sm p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Custos e retorno</h2>
        <button
          onClick={() => {
            setEdit(!edit);
            setForm({ adPerDay: String(c.adPerDay), feePct: String(c.feePct), feeFixed: String(c.feeFixed), fixedMonthly: String(c.fixedMonthly), usdBrl: String(c.usdBrl), adToday: String(today?.ad ?? c.adPerDay) });
          }}
          className="text-sm underline text-stone-600"
        >{edit ? 'Fechar' : 'Editar valores'}</button>
      </div>

      {edit && (
        <div className="rounded-lg bg-stone-50 p-3 space-y-2 text-sm">
          {fields.map(([f, l]) => (
            <label key={f} className="flex items-center justify-between gap-3">
              <span>{l}</span>
              <input inputMode="decimal" className="w-28 border rounded px-2 py-1 text-right" value={form[f] ?? ''} onChange={e => setForm({ ...form, [f]: e.target.value.replace(',', '.') })} />
            </label>
          ))}
          <button disabled={saving} onClick={() => save({ adPerDay: form.adPerDay, feePct: form.feePct, feeFixed: form.feeFixed, fixedMonthly: form.fixedMonthly, usdBrl: form.usdBrl })}
            className="w-full bg-stone-900 text-white rounded-lg py-2">{saving ? 'Salvando…' : 'Salvar'}</button>
          {today && (
            <label className="flex items-center justify-between gap-3 pt-2 border-t">
              <span>Anúncio só do dia {dayLabel(today.day)}, se for diferente do padrão</span>
              <span className="flex gap-1">
                <input inputMode="decimal" className="w-24 border rounded px-2 py-1 text-right" value={form.adToday ?? ''} onChange={e => setForm({ ...form, adToday: e.target.value.replace(',', '.') })} />
                <button disabled={saving} onClick={() => save({ day: today.day, adDay: form.adToday })} className="px-2 rounded bg-stone-900 text-white">OK</button>
              </span>
            </label>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        <Card label="Receita" value={brl(t.revenue)} sub={`${t.sales} venda${t.sales === 1 ? '' : 's'} · ticket ${brl(ticket)}`} />
        <Card label="Anúncios" value={brl(t.ad)} sub={adSource} />
        <Card label="Lucro" value={brl(t.profit)} sub="receita − todos os custos" tone={t.profit >= 0 ? 'good' : 'bad'} />
        <Card label="ROAS" value={roas ? `${roas.toFixed(2)}x` : '—'} sub={cpa ? `custo por venda ${brl(cpa)}` : 'sem vendas'} tone={roas >= 1 ? 'good' : roas ? 'bad' : undefined} />
      </div>

      <div className="text-sm space-y-1">
        {lines.map(([l, v, bold]) => (
          <div key={l} className={`flex justify-between gap-3 ${bold ? 'font-semibold border-t pt-1' : ''}`}>
            <span className={bold ? '' : 'text-stone-600'}>{l}</span>
            <span className={`tabular-nums whitespace-nowrap ${v < 0 ? 'text-red-600' : ''}`}>{brl(v)}</span>
          </div>
        ))}
        {t.tests > 0 && <p className="text-[11px] text-stone-500">{t.tests} pedido(s) de teste (R$ 1) fora da conta.</p>}
        <p className="text-[11px] text-stone-500">Custo de IA contado a partir de 02/12/2026. Gasto de anúncio: {adSource}. Vendas, taxas e IA são em tempo real.</p>
      </div>

      {fin.days.length > 1 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-stone-500"><th className="py-1 pr-3">Dia</th><th className="pr-3">Vendas</th><th className="pr-3">Receita</th><th className="pr-3">Anúncio</th><th className="pr-3">IA</th><th>Lucro</th></tr></thead>
            <tbody>
              {fin.days.map(d => (
                <tr key={d.day} className="border-t tabular-nums">
                  <td className="py-1 pr-3">{dayLabel(d.day)}</td>
                  <td className="pr-3">{d.sales}</td>
                  <td className="pr-3 whitespace-nowrap">{brl(d.revenue)}</td>
                  <td className="pr-3 whitespace-nowrap">{brl(d.ad)}{d.adCustom ? '*' : ''}</td>
                  <td className="pr-3 whitespace-nowrap">{brl(d.aiBrl)}</td>
                  <td className={`whitespace-nowrap ${d.profit < 0 ? 'text-red-600' : 'text-emerald-700'}`}>{brl(d.profit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
