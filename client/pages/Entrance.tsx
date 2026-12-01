import { useState, type FormEvent } from 'react';
import { api } from '../lib/api';
import { Castle } from '../components/Castle';
import { cast } from '../effects/MagicLayer';
import { play } from '../effects/sound';
import type { Me } from '../../shared/types';

const STONES = [
  { mark: 'ᛟ', label: 'سنگ سپیده‌دم', clue: 'آنچه تاریکی از آن می‌گریزد.' },
  { mark: 'ᛉ', label: 'سنگ بخشش', clue: 'آنچه هرچه ببخشی، از تو کم نمی‌شود و با آن کتاب‌ها را پر می‌کنند.' },
];
const HINTS = ['هر سنگ یک واژه می‌دهد. ترتیبشان از راست به چپ است.', 'واژهٔ نخست در شب کم است و واژهٔ دوم را در آکادمی می‌آموزند.', 'نخستین حرف‌ها: «ن» و «د».'];

export function Entrance({ me, onMe, onDone }: { me: Me; onMe: (m: Me) => void; onDone: () => void }) {
  const [seen, setSeen] = useState<number[]>([]);
  const [answer, setAnswer] = useState(''), [msg, setMsg] = useState(''), [hint, setHint] = useState(0), [busy, setBusy] = useState(false), [opening, setOpening] = useState(false), [asking, setAsking] = useState(false);
  const reveal = (i: number) => setSeen(s => s.includes(i) ? s : [...s, i]);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      const r = await api('/gate', { answer }); setMsg(r.message);
      if (r.correct) { setOpening(true); play('door'); cast('success'); setTimeout(() => { onMe(r.me); onDone(); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 300 : 2600); }
      else { play('fail'); cast('fail'); }
    } catch (err) { setMsg((err as Error).message); }
    setBusy(false);
  };
  const skip = async () => { try { onMe(await api('/skip', {})); onDone(); } catch (e) { setMsg((e as Error).message); } };
  return (
    <main className={'entrance' + (opening ? ' opening' : '') + (asking ? ' asking' : '')}>
      <div className="sky" aria-hidden="true"><i className="cloud c1" /><i className="cloud c2" /><i className="cloud c3" /></div>
      <button className="ghost skip" onClick={me.entered ? onDone : skip}>{me.entered ? 'ورود به نقشه' : 'رد کردن مقدمه'}</button>
      <Castle open={opening} />
      <div className="fog" aria-hidden="true" />
      <section className="entrance-copy">
        <p className="brand" dir="ltr">ARCANUM</p>
        <h1>آکادمی دانش پنهان</h1>
        {!asking ? (<>
          <p className="lead">ناشناخته را کشف کن، ناممکن را بیاموز.<br />معما حل کن، با داده‌ها حرف بزن و انجمن خود را بیاب.</p>
          <button className="gold" data-spell="portal" onClick={() => setAsking(true)}>نزدیک‌شدن به دروازه</button>
        </>) : (<div className="gate-panel">
          <p>دروازه عبارتی دوواژه‌ای می‌خواهد. سنگ‌نوشته‌ها را با عصا لمس کن.</p>
          <div className="stones">{STONES.map((s, i) => (
            <button key={s.label} type="button" data-spell="rune" className={'stone' + (seen.includes(i) ? ' revealed' : '')} onClick={() => reveal(i)} onPointerEnter={e => e.pointerType === 'mouse' && reveal(i)} onFocus={() => reveal(i)}>
              <b aria-hidden="true">{s.mark}</b><span>{seen.includes(i) ? s.clue : s.label}</span></button>))}</div>
          <form onSubmit={submit} className="row">
            <label className="sr-only" htmlFor="phrase">عبارت ورود</label>
            <input id="phrase" value={answer} onChange={e => setAnswer(e.target.value)} placeholder="عبارت ورود…" autoComplete="off" maxLength={60} required />
            <button className="gold" disabled={busy || opening} data-spell="portal">{busy ? 'در حال بررسی…' : 'گشودن دروازه'}</button>
          </form>
          <p role="status" className="status">{msg}</p>
          {hint > 0 && <ul className="hints">{HINTS.slice(0, hint).map(h => <li key={h}>{h}</li>)}</ul>}
          {hint < HINTS.length && <button className="link" onClick={() => setHint(hint + 1)}>سرنخ می‌خواهم</button>}
        </div>)}
      </section>
    </main>
  );
}
