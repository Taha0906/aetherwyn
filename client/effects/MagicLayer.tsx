import { useEffect, useRef } from 'react';
import { play } from './sound';

type P = { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number; c: string; g: number };
const SPELLS: Record<string, string[]> = { default: ['#f1d58a', '#fff4cf'], portal: ['#6ee7d8', '#b8fff4'], rune: ['#6fe0a8', '#d4ffe6'], arcane: ['#7fb4ff', '#d6e8ff'], success: ['#f6d77c', '#6ee7d8', '#fff'], fail: ['#c9786a', '#7b6a8f'] };
export const cast = (spell: string, x = innerWidth / 2, y = innerHeight / 2) => window.dispatchEvent(new CustomEvent('spell', { detail: { spell, x, y } }));

/** ذرات محیطی، دنبالهٔ عصا، جرقهٔ کلیک و لمس؛ روی یک canvas واحد. */
export function MagicLayer() {
  const canvas = useRef<HTMLCanvasElement>(null), wand = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const cv = canvas.current!, ctx = cv.getContext('2d')!, w = wand.current!;
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
    let parts: P[] = [], motes: P[] = [], raf = 0, last = 0, lastTrail = 0;
    const resize = () => {
      const d = Math.min(devicePixelRatio, 1.5); cv.width = innerWidth * d; cv.height = innerHeight * d; ctx.setTransform(d, 0, 0, d, 0, 0);
      motes = Array.from({ length: innerWidth < 700 ? 22 : 55 }, () => ({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, vx: (Math.random() - .5) * .12, vy: -.08 - Math.random() * .2, life: 1, max: 1, r: .6 + Math.random() * 1.4, c: Math.random() < .5 ? '#d9bd77' : '#6ccfc0', g: Math.random() * 6 }));
    };
    const burst = (x: number, y: number, spell: string, n: number, speed: number) => {
      if (calm.matches) return;
      const cols = SPELLS[spell] ?? SPELLS.default;
      for (let i = 0; i < n; i++) {
        const a = spell === 'portal' || spell === 'success' ? (i / n) * Math.PI * 2 : Math.random() * Math.PI * 2, s = speed * (.4 + Math.random());
        parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 40 + Math.random() * 25, max: 65, r: 1 + Math.random() * 2, c: cols[i % cols.length], g: spell === 'rune' ? -.04 : .02 });
      }
      if (parts.length > 260) parts = parts.slice(-260);
    };
    const spellAt = (t: EventTarget | null) => (t as Element | null)?.closest?.('[data-spell]')?.getAttribute('data-spell') ?? 'default';
    const move = (e: PointerEvent) => {
      const spell = spellAt(e.target);
      if (e.pointerType === 'mouse') {
        w.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0)`; w.style.opacity = '1';
        w.dataset.hot = String(!!(e.target as Element).closest?.('button,a,[data-spell],[role=button]'));
        w.dataset.text = String(!!(e.target as Element).closest?.('input,textarea'));
      }
      if (e.timeStamp - lastTrail > 28) { lastTrail = e.timeStamp; burst(e.clientX, e.clientY, spell, e.pointerType === 'mouse' ? 1 : 3, .4); }
    };
    const down = (e: PointerEvent) => { burst(e.clientX, e.clientY, spellAt(e.target), 18, 2); if ((e.target as Element).closest?.('button')) play('click'); };
    const spell = (e: Event) => { const d = (e as CustomEvent).detail; burst(d.x, d.y, d.spell, 90, d.spell === 'fail' ? 2 : 4.5); };
    const leave = () => { w.style.opacity = '0'; };
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      if (t - last < 16) return; last = t;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      if (calm.matches) return;
      for (const m of motes) {
        m.x += m.vx; m.y += m.vy; if (m.y < -5) { m.y = innerHeight + 5; m.x = Math.random() * innerWidth; }
        ctx.globalAlpha = .25 + .3 * Math.sin(t / 900 + m.g); ctx.fillStyle = m.c; ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, 7); ctx.fill();
      }
      parts = parts.filter(p => --p.life > 0);
      for (const p of parts) { p.x += p.vx; p.y += p.vy; p.vx *= .96; p.vy = p.vy * .96 + p.g; ctx.globalAlpha = p.life / p.max; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1;
    };
    resize(); raf = requestAnimationFrame(frame);
    if (fine && !calm.matches) document.documentElement.classList.add('has-wand');
    addEventListener('resize', resize); addEventListener('pointermove', move, { passive: true }); addEventListener('pointerdown', down, { passive: true }); addEventListener('spell', spell);
    document.documentElement.addEventListener('mouseleave', leave);
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', resize); removeEventListener('pointermove', move); removeEventListener('pointerdown', down); removeEventListener('spell', spell); document.documentElement.removeEventListener('mouseleave', leave); document.documentElement.classList.remove('has-wand'); };
  }, []);
  return (<>
    <canvas ref={canvas} className="magic-canvas" aria-hidden="true" />
    <div ref={wand} className="wand" aria-hidden="true">
      <svg width="46" height="46" viewBox="0 0 46 46"><path d="M5 5 40 40" stroke="#6b4a2b" strokeWidth="3.5" strokeLinecap="round" /><path d="M27 27 40 40" stroke="#c9a45c" strokeWidth="5" strokeLinecap="round" /><circle className="wand-tip" cx="4" cy="4" r="3.5" /></svg>
    </div>
  </>);
}
