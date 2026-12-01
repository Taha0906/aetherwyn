import { fa } from '../lib/api';
import type { OrderResult } from '../../shared/types';
export function OrderCard({ order }: { order: OrderResult }) {
  return (<article className={'parchment order order-' + order.id}>
    <div className="crest" aria-hidden="true">{order.sigil}</div><p className="eyebrow">هویت تو: {order.title}</p><h2>{order.name}</h2><p className="motto">«{order.motto}»</p><p>{order.about}</p>
    <div className="two"><div><h3>توانمندی‌های انجمن</h3><ul>{order.strengths.map(s => <li key={s}>{s}</li>)}</ul></div><div><h3>مسیرهای پیشنهادی</h3><ul>{order.paths.map(s => <li key={s}>{s}</li>)}</ul></div></div>
    <h3>رنگ پاسخ‌های تو</h3><ul className="bars">{order.scores.map(s => <li key={s.name}><span>{s.name}</span><div className="track" aria-hidden="true"><i style={{ width: s.value + '%' }} /></div><b>{fa(s.value)}٪</b></li>)}</ul>
  </article>);
}
