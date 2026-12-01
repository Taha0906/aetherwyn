import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import type { QueryResult } from '../shared/types.ts';

const CHILD = fileURLToPath(new URL('./sandbox-child.mjs', import.meta.url));
const MAX_PARALLEL = 4;
let running = 0;

/** متن‌ها و توضیح‌ها را حذف و گیومهٔ شناسه‌ها را برمی‌دارد تا "randomblob"() هم دیده شود. */
const skeleton = (sql: string) => sql.replace(/'(?:[^']|'')*'|"(?:[^"]|"")*"|`[^`]*`|\[[^\]]*\]|--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/g, m =>
  m[0] === "'" ? ' _q ' : m[0] === '-' || m[0] === '/' ? ' ' : ` ${m.slice(1, -1).replace(/;/g, '_')} `);

export function guard(sql: string): string | null {
  if (typeof sql !== 'string' || !sql.trim()) return 'ابتدا یک پرس‌وجو بنویس.';
  if (sql.length > 2000) return 'پرس‌وجو بیش از اندازه طولانی است.';
  const s = skeleton(sql).trim().replace(/;\s*$/, '');
  if (s.includes(';')) return 'در هر اجرا فقط یک دستور مجاز است.';
  if (!/^(select|with)\b/i.test(s)) return 'در این تالار فقط دستورهای خواندنی (SELECT یا WITH) مجازند.';
  if (/\b(insert|update|delete|drop|alter|create|attach|detach|pragma|vacuum|reindex|load_extension|randomblob|zeroblob|printf|format)\b/i.test(s) || /\bpragma_/i.test(s))
    return 'این پرس‌وجو دستور یا تابعی دارد که در محیط آموزشی مجاز نیست.';
  return null;
}

type ChildOut = { ok: boolean; error?: string; main: QueryResult; alt: QueryResult; expected: QueryResult; expectedAlt: QueryResult; tables: unknown };
export function sandbox(msg: { mode?: 'tables'; sql?: string; solution?: string }, timeoutMs = 2500): Promise<ChildOut> {
  if (running >= MAX_PARALLEL) return Promise.resolve({ ok: false, error: 'busy' } as ChildOut);
  running++;
  return new Promise(resolve => {
    const child = fork(CHILD, [], { env: {}, execArgv: ['--max-old-space-size=64', '--disable-warning=ExperimentalWarning'], stdio: ['ignore', 'ignore', 'ignore', 'ipc'] });
    let done = false;
    const finish = (v: Partial<ChildOut>) => { if (done) return; done = true; clearTimeout(timer); running--; child.kill('SIGKILL'); resolve(v as ChildOut); };
    const timer = setTimeout(() => finish({ ok: false, error: 'timeout' }), timeoutMs);
    child.once('message', m => finish(m as ChildOut));
    child.once('error', () => finish({ ok: false, error: 'crash' }));
    child.once('exit', () => finish({ ok: false, error: 'crash' }));
    child.send(msg);
  });
}

export function explainError(e: string): string {
  if (e === 'timeout') return 'اجرای پرس‌وجو بیش از حد طول کشید و متوقف شد.';
  if (e === 'busy') return 'سندباکس مشغول است؛ چند لحظه بعد دوباره امتحان کن.';
  if (/no such table/i.test(e)) return 'جدولی با این نام وجود ندارد. کاوشگر پایگاه داده را ببین.';
  if (/no such column/i.test(e)) return 'ستونی با این نام پیدا نشد. املای نام ستون را بررسی کن.';
  if (/ambiguous column/i.test(e)) return 'نام ستون مبهم است؛ نام جدول را پیش از آن بنویس.';
  if (/syntax error|incomplete input/i.test(e)) return 'خطای نحوی: ترتیب واژه‌ها، ویرگول‌ها و پرانتزها را بررسی کن.';
  if (/memory/i.test(e)) return 'پرس‌وجو بیش از حد حافظه مصرف کرد.';
  return 'پرس‌وجو اجرا نشد.';
}

const canon = (r: QueryResult, ordered: boolean) => {
  const rows = r.rows.map(x => JSON.stringify(x.map(v => typeof v === 'number' ? Math.round(v * 1000) / 1000 : v)));
  return JSON.stringify(ordered ? rows : rows.sort());
};
export function judge(o: ChildOut, ordered: boolean): { correct: boolean; message: string } {
  const { main, expected } = o;
  if (main.columns.length !== expected.columns.length) return { correct: false, message: `تعداد ستون‌ها درست نیست؛ ${fa(expected.columns.length)} ستون لازم است.` };
  if (main.rows.length !== expected.rows.length) return { correct: false, message: `تعداد سطرها درست نیست؛ انتظار ${fa(expected.rows.length)} سطر می‌رفت. شرط یا محدودیت را بررسی کن.` };
  if (canon(main, ordered) !== canon(expected, ordered)) {
    if (ordered && canon(main, false) === canon(expected, false)) return { correct: false, message: 'سطرها درست‌اند، اما ترتیبشان نه. ORDER BY را بررسی کن.' };
    return { correct: false, message: 'مقدارها با خواستهٔ تمرین یکی نیستند. ترتیب ستون‌ها و شرط‌ها را بررسی کن.' };
  }
  if (canon(o.alt, ordered) !== canon(o.expectedAlt, ordered)) return { correct: false, message: 'نتیجه فقط برای دادهٔ فعلی درست است. شرط را کلی بنویس، نه بر اساس مقدارهایی که می‌بینی.' };
  return { correct: true, message: 'درست است! پرس‌وجو به همان نتیجهٔ خواسته‌شده رسید.' };
}
const fa = (n: number) => n.toLocaleString('fa-IR');
