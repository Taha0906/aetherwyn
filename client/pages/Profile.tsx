import { useState, type FormEvent } from 'react';
import { api, fa } from '../lib/api';
import { OrderCard } from '../components/OrderCard';
import type { Me } from '../../shared/types';

export function Profile({ me, onMe }: { me: Me; onMe: (m: Me) => void }) {
  return (
    <main className="page chamber">
      <header className="page-head"><div className="avatar" aria-hidden="true">{me.order?.sigil ?? '✦'}</div><p className="eyebrow">دفتر شاگرد</p><h1><bdi>{me.username}</bdi></h1><p>{me.order?.name ?? 'هنوز انجمنی نداری.'}</p></header>
      <section className="stats">{([['سطح', me.level], ['امتیاز تجربه', me.xp], ['معمای حل‌شده', me.solvedPuzzles.length], ['تمرین SQL', me.solvedSql.length], ['تالار باز', me.rooms.filter(r => r.status === 'open').length]] as const).map(([k, v]) => <div key={k}><b>{fa(v)}</b><span>{k}</span></div>)}</section>
      <section className="panel"><p>تا سطح بعد: {fa(me.levelSize - me.levelXp)} امتیاز</p><progress max={me.levelSize} value={me.levelXp} aria-label="پیشرفت سطح" /></section>
      {me.isGuest ? <Account onMe={onMe} /> : <section className="panel"><p>پیشرفت تو در این حساب ذخیره می‌شود.</p><button className="ghost" onClick={async () => { await api('/logout', {}); location.hash = ''; location.reload(); }}>خروج از حساب</button></section>}
      <section className="panel"><h2>نشان‌ها</h2><ul className="badges">{me.achievements.map(a => <li key={a.id} className={a.earned ? 'earned' : ''}><b aria-hidden="true">{a.earned ? '✦' : '◇'}</b><strong>{a.title}</strong><span>{a.desc}</span><small>{a.earned ? 'به‌دست آمده' : 'هنوز نه'}</small></li>)}</ul></section>
      <section className="panel"><h2>تاریخچه</h2>{me.history.length ? <ul className="history">{me.history.map(h => <li key={h.label + h.at}><span><bdi>{h.label}</bdi></span><time>{new Date(h.at).toLocaleDateString('fa-IR')}</time><b>{fa(h.xp)} امتیاز</b></li>)}</ul> : <p className="muted">هنوز چیزی ثبت نشده است. از نقشه شروع کن.</p>}</section>
      {me.order && <OrderCard order={me.order} />}
    </main>
  );
}
function Account({ onMe }: { onMe: (m: Me) => void }) {
  const [login, setLogin] = useState(false), [u, setU] = useState(''), [p, setP] = useState(''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => { e.preventDefault(); setBusy(true); setMsg(''); try { onMe(await api(login ? '/login' : '/register', { username: u, password: p })); } catch (err) { setMsg((err as Error).message); } setBusy(false); };
  return (<section className="panel"><h2>{login ? 'ورود به حساب' : 'ذخیرهٔ دائمی پیشرفت'}</h2>
    <p className="muted">{login ? 'با ورود، پیشرفت حساب خودت جایگزین پیشرفت مهمان می‌شود.' : 'اکنون مهمان هستی. با ساختن حساب، همین پیشرفت حفظ می‌شود و از دستگاه دیگر هم در دسترس است.'}</p>
    <form className="account" onSubmit={submit}><label>نام کاربری<input value={u} onChange={e => setU(e.target.value)} autoComplete="username" required minLength={3} maxLength={24} /></label><label>گذرواژه<input type="password" dir="ltr" value={p} onChange={e => setP(e.target.value)} autoComplete={login ? 'current-password' : 'new-password'} required minLength={login ? 1 : 8} maxLength={200} /></label><button className="gold" disabled={busy}>{login ? 'ورود' : 'ساختن حساب'}</button></form>
    <p role="status" className="status bad">{msg}</p><button className="link" onClick={() => { setLogin(!login); setMsg(''); }}>{login ? 'حساب ندارم؛ می‌خواهم بسازم' : 'از قبل حساب دارم'}</button></section>);
}
