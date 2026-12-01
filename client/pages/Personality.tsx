import { useEffect, useState } from 'react';
import { api, fa } from '../lib/api';
import { cast } from '../effects/MagicLayer';
import { play } from '../effects/sound';
import { Loading, ErrorBox } from '../components/Status';
import { OrderCard } from '../components/OrderCard';
import type { Me, Question } from '../../shared/types';

const STAGES = ['', 'آستانهٔ کنجکاوی', 'آزمون همراهی', 'آیینهٔ آینده'];
export function Personality({ me, onMe }: { me: Me; onMe: (m: Me) => void }) {
  const [qs, setQs] = useState<Question[] | null>(null), [error, setError] = useState(''), [i, setI] = useState(0), [answers, setAnswers] = useState<Record<string, number>>({}), [taking, setTaking] = useState(!me.order), [busy, setBusy] = useState(false), [fail, setFail] = useState('');
  const load = () => api<Question[]>('/quiz').then(q => { setQs(q); setError(''); }).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);
  if (error) return <ErrorBox text={error} retry={load} />;
  if (!qs) return <Loading />;
  const q = qs[i];
  const finish = async () => {
    setBusy(true); setFail('');
    try { const r = await api('/quiz', { answers }); onMe(r.me); setTaking(false); play('success'); cast('success'); }
    catch (e) { setFail((e as Error).message); }
    setBusy(false);
  };
  return (
    <main className="page chamber mirror-room">
      <header className="page-head"><p className="eyebrow">تالار شخصیت</p><h1>آیینهٔ انجمن‌ها</h1><p className="disclaimer">این تجربه برای سرگرمی و خوداندیشی است و آزمون یا تشخیص روان‌شناختی و بالینی نیست.</p></header>
      {!taking && me.order ? (<><OrderCard order={me.order} /><button className="ghost" onClick={() => { setAnswers({}); setI(0); setTaking(true); }}>پاسخ‌دادن دوباره</button></>) : (
        <article className="parchment">
          <p className="eyebrow">مرحلهٔ {fa(q.stage)}: {STAGES[q.stage]} · پرسش {fa(i + 1)} از {fa(qs.length)}</p>
          <progress max={qs.length} value={Object.keys(answers).length} aria-label="پیشرفت آزمون" />
          <fieldset key={q.id}><legend>{q.text}</legend>{q.options.map((o, n) => (
            <label key={o} className="option" data-spell="arcane"><input type="radio" name={q.id} checked={answers[q.id] === n} onChange={() => setAnswers({ ...answers, [q.id]: n })} /><span>{o}</span></label>))}</fieldset>
          <p role="status" className="status bad">{fail}</p>
          <div className="row between"><button className="ghost" disabled={i === 0} onClick={() => setI(i - 1)}>پرسش قبل</button>
            {i < qs.length - 1 ? <button className="gold" disabled={answers[q.id] === undefined} onClick={() => setI(i + 1)}>پرسش بعد</button>
              : <button className="gold" data-spell="portal" disabled={busy || Object.keys(answers).length < qs.length} onClick={finish}>{busy ? 'آیینه می‌اندیشد…' : 'دیدن انجمن من'}</button>}</div>
        </article>)}
    </main>
  );
}
