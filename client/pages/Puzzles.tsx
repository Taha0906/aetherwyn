import { useEffect, useState, type FormEvent } from 'react';
import { api, fa } from '../lib/api';
import { cast } from '../effects/MagicLayer';
import { play } from '../effects/sound';
import { Loading, ErrorBox } from '../components/Status';
import { Sigil } from '../components/Sigil';
import type { Me, Puzzle } from '../../shared/types';

export function Puzzles({ onMe }: { onMe: (m: Me) => void }) {
  const [list, setList] = useState<Puzzle[] | null>(null), [error, setError] = useState(''), [id, setId] = useState('');
  const load = () => api<Puzzle[]>('/puzzles').then(l => { setList(l); setId(c => c || (l.find(p => !p.solved && !p.locked) ?? l[0]).id); setError(''); }).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);
  if (error) return <ErrorBox text={error} retry={load} />;
  if (!list) return <Loading />;
  const p = list.find(x => x.id === id)!, solved = list.filter(x => x.solved).length;
  return (
    <main className="page chamber riddle-room">
      <header className="page-head"><Sigil size={90} lit={Math.floor(solved / list.length * 3)} /><p className="eyebrow">تالار معما</p><h1>هشت قفل کهن</h1><p>{fa(solved)} از {fa(list.length)} قفل گشوده شده است.</p></header>
      <nav className="locks" aria-label="فهرست معماها">{list.map((x, i) => (
        <button key={x.id} data-spell="rune" disabled={x.locked} aria-current={x.id === id} className={x.solved ? 'done' : ''} onClick={() => setId(x.id)} aria-label={`${x.title}${x.solved ? '، حل‌شده' : x.locked ? '، قفل' : ''}`}>{x.solved ? '✓' : fa(i + 1)}</button>))}</nav>
      <Card key={p.id} p={p} onSolved={m => { onMe(m); load(); }} next={() => { const n = list[list.indexOf(p) + 1]; if (n) setId(n.id); }} />
    </main>
  );
}
function Card({ p, onSolved, next }: { p: Puzzle; onSolved: (m: Me) => void; next: () => void }) {
  const [answer, setAnswer] = useState(''), [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null), [hints, setHints] = useState<string[]>([]), [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      const r = await api('/puzzles/answer', { id: p.id, answer });
      setMsg({ ok: r.correct, text: r.message + (r.gained ? ` ${fa(r.gained)} امتیاز گرفتی.` : '') });
      play(r.correct ? 'success' : 'fail'); cast(r.correct ? 'success' : 'fail');
      if (r.correct) onSolved(r.me);
    } catch (err) { setMsg({ ok: false, text: (err as Error).message }); }
    setBusy(false);
  };
  const hint = async () => { try { const r = await api('/puzzles/hint', { id: p.id, index: hints.length }); setHints(h => [...h, r.hint]); } catch (e) { setMsg({ ok: false, text: (e as Error).message }); } };
  return (
    <article className="parchment">
      <p className="eyebrow">{p.kind} · {fa(p.xp)} امتیاز</p><h2>{p.title}</h2><p className="prompt">{p.prompt}</p>
      {p.code && <pre dir="ltr"><code>{p.code}</code></pre>}
      {!p.solved && <form className="row" onSubmit={submit}><label className="sr-only" htmlFor="answer">پاسخ</label><input id="answer" value={answer} onChange={e => setAnswer(e.target.value)} placeholder="پاسخ تو…" maxLength={60} autoComplete="off" required /><button className="gold" disabled={busy} data-spell="arcane">{busy ? 'در حال بررسی…' : 'آزمودن کلید'}</button></form>}
      <p role="status" className={'status ' + (msg?.ok ? 'ok' : 'bad')}>{msg?.text}</p>
      {hints.length > 0 && <ul className="hints">{hints.map(h => <li key={h}>{h}</li>)}</ul>}
      {!p.solved && hints.length < p.hintCount && <button className="link" onClick={hint}>سرنخ می‌خواهم ({fa(p.hintCount - hints.length)} مانده)</button>}
      {p.solved && <div className="explain"><h3>راز قفل</h3><p>{p.explanation}</p><button className="ghost" onClick={next}>قفل بعدی</button></div>}
    </article>
  );
}
