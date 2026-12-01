import { useState } from 'react';
import type { Me, Room } from '../../shared/types';
import { fa } from '../lib/api';

const PLACE: Record<string, { x: number; y: number; icon: string }> = {
  observatory: { x: 50, y: 8, icon: 'M5 20h14M8 20l2-6h4l2 6M5 12 17 4l3 4-12 7Z' },
  library: { x: 22, y: 17, icon: 'M4 4h6a2 2 0 0 1 2 2v14a3 3 0 0 0-3-2H4ZM20 4h-6a2 2 0 0 0-2 2v14a3 3 0 0 1 3-2h5Z' },
  masters: { x: 77, y: 17, icon: 'M4 8l4 4 4-7 4 7 4-4-2 11H6Z' },
  sql: { x: 36, y: 34, icon: 'M5 6c0-4 14-4 14 0s-14 4-14 0v12c0 4 14 4 14 0V6M5 12c0 4 14 4 14 0' },
  riddles: { x: 65, y: 34, icon: 'M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 3M12 19v.1M12 2l10 10-10 10L2 12Z' },
  coding: { x: 13, y: 47, icon: 'M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16' },
  personality: { x: 50, y: 55, icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7l2 5-2 5-2-5Z' },
  potions: { x: 86, y: 47, icon: 'M9 3h6M10 3v6L5 19c-1 1 0 2 1 2h12c1 0 2-1 1-2l-5-10V3M8 15h8' },
  garden: { x: 21, y: 70, icon: 'M12 21V9M12 13C5 13 4 8 4 6c5 0 8 2 8 7ZM12 10c0-5 3-7 8-7 0 5-3 7-8 7Z' },
  archives: { x: 76, y: 70, icon: 'M6 4h12v16H6ZM9 8h6M9 12h6M9 16h3' },
  dungeon: { x: 38, y: 84, icon: 'M5 21V11a7 7 0 0 1 14 0v10M9 21V6M15 21V6M12 21V4M5 14h14' },
  forbidden: { x: 64, y: 86, icon: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z' },
};
const STATUS = { open: 'باز', locked: 'قفل', building: 'در حال ساخت' };

export function AcademyMap({ me, go }: { me: Me; go: (route: string) => void }) {
  const [pick, setPick] = useState<Room | null>(null);
  const choose = (r: Room) => { if (r.status === 'open') go(r.id); else setPick(r); };
  return (
    <main className="page map-page">
      <header className="page-head"><p className="eyebrow">نقشهٔ زندهٔ آکادمی</p><h1>امشب کدام در را می‌گشایی؟</h1>
        <p>{fa(me.rooms.filter(r => r.status === 'open').length)} تالار به روی تو باز است. مسیرهای طلایی را دنبال کن.</p></header>
      <p role="status" className="map-note">{pick ? `${pick.name}: ${pick.status === 'building' ? 'این تالار هنوز ساخته نشده و در نسخه‌های بعدی باز می‌شود.' : 'قفل است. ' + pick.requirement}` : ''}</p>
      <div className="map">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path className="land" d="M50 1C69 2 74 8 89 14s7 19 9 33-4 30-18 37-18 14-33 13-30-3-37-15S0 62 3 44 10 18 25 11 38 0 50 1Z" />
          <path className="river" d="M2 56C22 50 28 67 47 68s24-24 50-18" />
          <path className="trail" d="M50 55 36 34 22 17 50 8 77 17 65 34 50 55 38 84 21 70 13 47 36 34M65 34 86 47 76 70 64 86 50 55" />
        </svg>
        <ul>{me.rooms.map(r => (
          <li key={r.id} style={{ ['--x' as string]: PLACE[r.id].x + '%', ['--y' as string]: PLACE[r.id].y + '%' }}>
            <button className={`place ${r.status} room-${r.id}`} data-spell={r.status === 'open' ? 'portal' : 'default'} onClick={() => choose(r)} aria-label={`${r.name}، ${STATUS[r.status]}`}>
              <span className="medal"><svg viewBox="0 0 24 24" aria-hidden="true"><path d={PLACE[r.id].icon} /></svg></span>
              <strong>{r.name}</strong><small>{STATUS[r.status]}</small><em>{r.desc}</em>
            </button></li>))}</ul>
      </div>
    </main>
  );
}
