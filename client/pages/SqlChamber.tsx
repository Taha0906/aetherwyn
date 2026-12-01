import { useEffect, useState } from 'react';
import { api, fa } from '../lib/api';
import { cast } from '../effects/MagicLayer';
import { play } from '../effects/sound';
import { Loading, ErrorBox } from '../components/Status';
import { DataTable } from '../components/DataTable';
import type { Me, Exercise, Table, QueryResult } from '../../shared/types';

type Out = { result?: QueryResult; error?: string; detail?: string; message?: string; correct?: boolean; gained?: number; me?: Me };
export function SqlChamber({ onMe }: { onMe: (m: Me) => void }) {
  const [data, setData] = useState<{ tables: Table[]; exercises: Exercise[] } | null>(null), [error, setError] = useState(''), [id, setId] = useState(''), [sql, setSql] = useState('SELECT * FROM students;'), [out, setOut] = useState<Out | null>(null), [busy, setBusy] = useState(false), [table, setTable] = useState('students');
  const load = () => api('/sql').then(d => { setData(d); setError(''); setId(c => c || (d.exercises.find((e: Exercise) => !e.solved && !e.locked) ?? d.exercises[0]).id); }).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);
  if (error) return <ErrorBox text={error} retry={load} />;
  if (!data) return <Loading />;
  const ex = data.exercises.find(e => e.id === id)!, t = data.tables.find(x => x.name === table)!;
  const run = async (check: boolean) => {
    if (busy) return; setBusy(true);
    try {
      const r: Out = await api(check ? '/sql/check' : '/sql/run', check ? { id, sql } : { sql }); setOut(r);
      if (check && !r.error) { play(r.correct ? 'success' : 'fail'); cast(r.correct ? 'success' : 'fail'); if (r.correct) { onMe(r.me!); await load(); } }
    } catch (e) { setOut({ error: (e as Error).message }); }
    setBusy(false);
  };
  return (
    <main className="page chamber sql-room">
      <header className="page-head"><p className="eyebrow">تالار SQL</p><h1>گفت‌وگو با بایگانی</h1><p>{fa(data.exercises.filter(e => e.solved).length)} از {fa(data.exercises.length)} تمرین کامل شده است.</p></header>
      <nav className="chips" aria-label="تمرین‌ها">{data.exercises.map((e, i) => <button key={e.id} disabled={e.locked} aria-current={e.id === id} onClick={() => { setId(e.id); setOut(null); }}>{e.solved ? '✓' : fa(i + 1)} {e.title}</button>)}</nav>
      <div className="sql-grid">
        <section className="parchment"><h2>{ex.title}</h2><p>{ex.lesson}</p><h3>نمونه</h3><pre dir="ltr"><code>{ex.example}</code></pre><h3>مأموریت · {fa(ex.xp)} امتیاز</h3><p className="prompt"><bdi>{ex.task}</bdi></p></section>
        <section className="panel">
          <label htmlFor="sql">ویرایشگر پرس‌وجو</label>
          <textarea id="sql" dir="ltr" spellCheck={false} autoCapitalize="off" autoCorrect="off" value={sql} maxLength={2000} onChange={e => setSql(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void run(false); } }} />
          <div className="row actions"><button className="ghost" disabled={busy} onClick={() => run(false)} data-spell="arcane">اجرا</button><button className="gold" disabled={busy} onClick={() => run(true)} data-spell="rune">بررسی پاسخ</button><small>اجرا با <bdi dir="ltr">Ctrl + Enter</bdi></small></div>
          <div role="status">
            {busy && <p className="status">در حال اجرا…</p>}
            {out?.error && <p className="status bad">{out.error}{out.detail && <code dir="ltr">{out.detail}</code>}</p>}
            {out?.message && <p className={'status ' + (out.correct ? 'ok' : 'bad')}>{out.message}{out.gained ? ` ${fa(out.gained)} امتیاز گرفتی.` : ''}</p>}
          </div>
          {out?.result && <><p className="muted">{fa(out.result.rows.length)} سطر{out.result.truncated ? ' (نتیجه کوتاه شده)' : ''}</p><DataTable columns={out.result.columns} rows={out.result.rows} label="نتیجهٔ پرس‌وجو" /></>}
        </section>
      </div>
      <section className="panel explorer"><h2>کاوشگر پایگاه داده</h2><p className="muted">همهٔ داده‌ها خیالی‌اند.</p>
        <div className="chips">{data.tables.map(x => <button key={x.name} dir="ltr" aria-current={x.name === table} onClick={() => setTable(x.name)}>{x.name}</button>)}</div>
        <ul className="schema" dir="ltr">{t.columns.map(c => <li key={c.name}><b>{c.name}</b> <span>{c.type}</span> {c.key && <i>{c.key}</i>}</li>)}</ul>
        <DataTable columns={t.columns.map(c => c.name)} rows={t.rows} label={'داده‌های جدول ' + t.name} /></section>
    </main>
  );
}
