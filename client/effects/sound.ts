// صداها با WebAudio ساخته می‌شوند؛ تا کاربر خودش روشن نکند هیچ صدایی پخش نمی‌شود.
let ctx: AudioContext | null = null;
let on = false;
export const soundEnabled = () => on;
export function setSound(v: boolean) { on = v; if (v) { ctx ??= new AudioContext(); void ctx.resume(); play('click'); } }
const NOTES = { click: [880], success: [523, 659, 784, 1047], fail: [220, 185], door: [98, 131, 196, 262] };
export function play(kind: keyof typeof NOTES) {
  if (!on || !ctx) return;
  NOTES[kind].forEach((f, i) => {
    const o = ctx!.createOscillator(), g = ctx!.createGain(), t = ctx!.currentTime + i * (kind === 'door' ? 0.25 : 0.09);
    o.type = kind === 'door' ? 'triangle' : 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.07, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === 'door' ? 1.1 : 0.35));
    o.connect(g).connect(ctx!.destination); o.start(t); o.stop(t + 1.2);
  });
}
