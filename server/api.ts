import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import type { DatabaseSync } from 'node:sqlite';
import { GATE_ANSWERS, PUZZLES, EXERCISES, QUESTIONS, ORDERS, DIMENSIONS } from './content.ts';
import { normalize } from './normalize.ts';
import { guard, sandbox, judge, explainError } from './sandbox.ts';
import type { Me, Room, OrderResult } from '../shared/types.ts';

const scryptAsync = promisify(scrypt) as (p: string, s: Buffer, n: number) => Promise<Buffer>;
const SESSION_MS = 30 * 864e5;
export const SQL_UNLOCK = 2;
type User = { id: number; username: string | null; pass: string | null; entered: number; quiz: string | null };
class Fail extends Error { status: number; constructor(status: number, msg: string) { super(msg); this.status = status; } }
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const hashPassword = async (p: string) => { const salt = randomBytes(16); return `${salt.toString('hex')}:${(await scryptAsync(p, salt, 64)).toString('hex')}`; };
const verifyPassword = async (p: string, stored: string) => { const [s, h] = stored.split(':'); return timingSafeEqual(await scryptAsync(p, Buffer.from(s, 'hex'), 64), Buffer.from(h, 'hex')); };

export function createApi(db: DatabaseSync, opts: { secureCookie?: boolean } = {}) {
  const hits = new Map<string, { n: number; reset: number }>();
  const limit = (key: string, max: number, ms = 60000) => {
    const now = Date.now(); let h = hits.get(key);
    if (!h || h.reset < now) hits.set(key, h = { n: 0, reset: now + ms });
    if (++h.n > max) throw new Fail(429, 'تلاش‌ها بیش از حد بود. کمی صبر کن.');
  };
  const solved = (uid: number, prefix: string) => (db.prepare('SELECT source FROM ledger WHERE user_id=? AND source LIKE ?').all(uid, prefix + ':%') as { source: string }[]).map(r => r.source.slice(prefix.length + 1));
  const award = (uid: number, source: string, xp: number, label: string) =>
    Number(db.prepare('INSERT OR IGNORE INTO ledger VALUES (?,?,?,?,?)').run(uid, source, xp, label, Date.now()).changes) ? xp : 0;

  const profile = (u: User): OrderResult | null => {
    if (!u.quiz) return null;
    const { order, scores } = JSON.parse(u.quiz) as { order: keyof typeof ORDERS; scores: number[] };
    return { id: order, ...ORDERS[order], scores: DIMENSIONS.map((name, i) => ({ name, value: scores[i] })) };
  };
  const rooms = (u: User): Room[] => {
    const p = solved(u.id, 'puzzle').length;
    const gate = !!u.entered;
    const open = (id: string, name: string, desc: string, ok: boolean, requirement: string): Room => ({ id, name, desc, status: ok ? 'open' : 'locked', requirement: ok ? undefined : requirement });
    const soon = (id: string, name: string, desc: string): Room => ({ id, name, desc, status: 'building' });
    return [
      soon('library', 'کتابخانهٔ بزرگ', 'قفسه‌هایی که هنوز در حال چیده‌شدن‌اند.'),
      open('sql', 'تالار SQL', 'پرسیدن از داده‌ها را بیاموز.', gate && p >= SQL_UNLOCK, 'دو معما را در تالار معما حل کن.'),
      soon('coding', 'کارگاه برنامه‌نویسی', 'میزهای کار فنون کدنویسی.'),
      open('riddles', 'تالار معما', 'هشت قفل برای ذهن کنجکاو.', gate, 'از دروازهٔ آکادمی بگذر.'),
      soon('potions', 'آزمایشگاه معجون', 'دیگ‌ها هنوز سردند.'),
      soon('garden', 'باغ گیاه‌شناسی', 'بذرها در انتظار بیدارشدن.'),
      open('personality', 'تالار شخصیت', 'انجمن خود را بشناس.', gate, 'از دروازهٔ آکادمی بگذر.'),
      soon('archives', 'بایگانی پنهان', 'طومارهای مهرشده.'),
      soon('dungeon', 'سیاه‌چال گریز', 'زنجیرها خاموش‌اند.'),
      soon('observatory', 'رصدخانه', 'عدسی‌ها در حال تراش‌اند.'),
      soon('masters', 'تالار استادان', 'کرسی‌های خالی.'),
      soon('forbidden', 'راهروی ممنوعه', 'هنوز راهی باز نشده است.'),
    ];
  };
  const me = (u: User): Me => {
    const history = db.prepare('SELECT label, xp, at FROM ledger WHERE user_id=? ORDER BY at DESC, rowid DESC').all(u.id).map(r => ({ ...r })) as Me['history'];
    const xp = history.reduce((a, r) => a + r.xp, 0);
    const sp = solved(u.id, 'puzzle'), ss = solved(u.id, 'sql');
    const a = (id: string, title: string, desc: string, earned: boolean) => ({ id, title, desc, earned });
    return {
      username: u.username ?? 'مهمان', isGuest: !u.pass, entered: !!u.entered, xp, level: Math.floor(xp / 100) + 1, levelXp: xp % 100, levelSize: 100,
      order: profile(u), solvedPuzzles: sp, solvedSql: ss, history: history.slice(0, 30), rooms: rooms(u),
      achievements: [
        a('gate', 'گشایندهٔ دروازه', 'معمای ورودی را حل کن.', solved(u.id, 'gate').length > 0),
        a('first', 'نخستین کلید', 'یک معما را حل کن.', sp.length >= 1),
        a('riddler', 'استاد معما', 'همهٔ معماها را حل کن.', sp.length === PUZZLES.length),
        a('query', 'زبان داده‌ها', 'نخستین تمرین SQL را حل کن.', ss.length >= 1),
        a('sqlmaster', 'نگهبان بایگانی', 'همهٔ تمرین‌های SQL را حل کن.', ss.length === EXERCISES.length),
        a('order', 'هم‌پیمان', 'انجمن خود را بشناس.', !!u.quiz),
      ],
    };
  };
  const getUser = (id: number) => db.prepare('SELECT * FROM users WHERE id=?').get(id) as unknown as User;
  const cookie = (token: string, maxAge: number) => `arcanum=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${opts.secureCookie ? '; Secure' : ''}`;
  const startSession = (uid: number) => {
    const token = randomBytes(32).toString('base64url');
    db.prepare('DELETE FROM sessions WHERE expires < ?').run(Date.now());
    db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(sha(token), uid, Date.now() + SESSION_MS);
    return cookie(token, SESSION_MS / 1000);
  };
  const tokenOf = (req: Request) => /(?:^|;\s*)arcanum=([\w-]+)/.exec(req.headers.get('cookie') ?? '')?.[1];
  const sessionUser = (req: Request): User | null => {
    const t = tokenOf(req); if (!t) return null;
    const s = db.prepare('SELECT user_id FROM sessions WHERE token_hash=? AND expires>?').get(sha(t), Date.now()) as { user_id: number } | undefined;
    return s ? getUser(s.user_id) : null;
  };
  const need = <T extends { id: string }>(list: T[], id: unknown) => { const i = list.findIndex(x => x.id === id); if (i < 0) throw new Fail(404, 'پیدا نشد.'); return i; };
  const requireRoom = (u: User, id: string) => { if (rooms(u).find(r => r.id === id)?.status !== 'open') throw new Fail(403, 'این تالار هنوز قفل است.'); };
  const requireStep = <T extends { id: string }>(list: T[], i: number, done: string[]) => { if (i > 0 && !done.includes(list[i - 1].id) && !done.includes(list[i].id)) throw new Fail(403, 'ابتدا مرحلهٔ قبل را کامل کن.'); };

  return async function handle(req: Request, ip = 'local'): Promise<Response> {
    const headers = new Headers({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    const json = (v: unknown, status = 200) => new Response(JSON.stringify(v), { status, headers });
    try {
      const url = new URL(req.url), route = `${req.method} ${url.pathname}`;
      let body: Record<string, unknown> = {};
      if (req.method === 'POST') {
        const origin = req.headers.get('origin');
        if (origin && new URL(origin).host !== req.headers.get('host')) throw new Fail(403, 'مبدأ درخواست مجاز نیست.');
        if (!req.headers.get('content-type')?.startsWith('application/json')) throw new Fail(415, 'نوع درخواست مجاز نیست.');
        const text = await req.text();
        if (text.length > 8000) throw new Fail(413, 'درخواست بیش از حد بزرگ است.');
        try { body = JSON.parse(text || '{}') ?? {}; } catch { throw new Fail(400, 'درخواست نامعتبر است.'); }
      }
      const str = (k: string, max = 200) => { const v = body[k]; if (typeof v !== 'string' || v.length > max) throw new Fail(400, 'ورودی نامعتبر است.'); return v; };
      let u = sessionUser(req);

      if (route === 'POST /api/session') {
        if (!u) {
          limit('guest:' + ip, 20, 3600000);
          const id = Number(db.prepare('INSERT INTO users (created) VALUES (?)').run(Date.now()).lastInsertRowid);
          headers.set('set-cookie', startSession(id)); u = getUser(id);
        }
        return json(me(u));
      }
      if (route === 'POST /api/login') {
        limit('login:' + ip, 8);
        const name = normalize(str('username', 40));
        const found = db.prepare('SELECT * FROM users WHERE username=?').get(name) as unknown as User | undefined;
        if (!found?.pass || !(await verifyPassword(str('password'), found.pass))) throw new Fail(401, 'نام کاربری یا گذرواژه درست نیست.');
        const old = tokenOf(req); if (old) db.prepare('DELETE FROM sessions WHERE token_hash=?').run(sha(old));
        headers.set('set-cookie', startSession(found.id));
        return json(me(found));
      }
      if (!u) throw new Fail(401, 'نشست تو پایان یافته است. صفحه را تازه کن.');
      const uid = u.id, fresh = () => me(getUser(uid));
      limit('user:' + uid, 120);

      switch (route) {
        case 'GET /api/me': return json(me(u));
        case 'POST /api/register': {
          limit('register:' + ip, 8);
          if (u.pass) throw new Fail(409, 'این حساب پیش‌تر ثبت شده است.');
          const name = normalize(str('username', 40)), password = str('password');
          if (!/^[\p{L}\p{N}_ ]{3,24}$/u.test(name) || name === 'مهمان') throw new Fail(400, 'نام کاربری باید ۳ تا ۲۴ حرف یا عدد باشد.');
          if (password.length < 8) throw new Fail(400, 'گذرواژه دست‌کم ۸ نویسه باشد.');
          const hash = await hashPassword(password);
          try { if (!db.prepare('UPDATE users SET username=?, pass=? WHERE id=? AND pass IS NULL').run(name, hash, uid).changes) throw new Fail(409, 'این حساب پیش‌تر ثبت شده است.'); }
          catch (e) { if (e instanceof Fail) throw e; throw new Fail(409, 'این نام کاربری گرفته شده است.'); }
          db.prepare('DELETE FROM sessions WHERE user_id=?').run(uid);
          headers.set('set-cookie', startSession(uid));
          return json(fresh());
        }
        case 'POST /api/logout':
          db.prepare('DELETE FROM sessions WHERE token_hash=?').run(sha(tokenOf(req)!));
          headers.set('set-cookie', cookie('', 0)); return json({ ok: true });
        case 'POST /api/gate': {
          limit('gate:' + uid, 15);
          const a = normalize(str('answer'));
          if (!GATE_ANSWERS.includes(a)) {
            const half = ['نور', 'دانش'].some(w => a.split(' ').includes(w));
            return json({ correct: false, message: half ? 'سنگ‌ها لرزیدند… بخشی از عبارت درست است. هر دو واژه را به ترتیب بنویس.' : 'دروازه خاموش ماند. هر دو سنگ‌نوشته را بخوان.', me: me(u) });
          }
          db.prepare('UPDATE users SET entered=1 WHERE id=?').run(uid);
          const gained = award(uid, 'gate:main', 30, 'گشودن دروازه');
          return json({ correct: true, gained, message: 'دروازه تو را شناخت.', me: fresh() });
        }
        case 'POST /api/skip': db.prepare('UPDATE users SET entered=1 WHERE id=?').run(uid); return json(fresh());
        case 'GET /api/puzzles': {
          requireRoom(u, 'riddles');
          const done = solved(uid, 'puzzle');
          return json(PUZZLES.map((p, i) => {
            const isSolved = done.includes(p.id), locked = !isSolved && i > 0 && !done.includes(PUZZLES[i - 1].id);
            return { id: p.id, title: p.title, kind: p.kind, xp: p.xp, hintCount: p.hints.length, solved: isSolved, locked, prompt: locked ? '' : p.prompt, code: locked ? undefined : p.code, explanation: isSolved ? p.explanation : undefined };
          }));
        }
        case 'POST /api/puzzles/hint': case 'POST /api/puzzles/answer': {
          requireRoom(u, 'riddles');
          const i = need(PUZZLES, body.id), p = PUZZLES[i];
          requireStep(PUZZLES, i, solved(uid, 'puzzle'));
          if (route.endsWith('hint')) {
            const n = Number(body.index);
            if (!Number.isInteger(n) || !p.hints[n]) throw new Fail(404, 'سرنخ دیگری نیست.');
            return json({ hint: p.hints[n] });
          }
          limit('answer:' + uid, 20);
          if (!p.answers.map(normalize).includes(normalize(str('answer')))) return json({ correct: false, message: 'قفل باز نشد. دوباره بیندیش یا سرنخ بخواه.' });
          const gained = award(uid, 'puzzle:' + p.id, p.xp, 'معمای «' + p.title + '»');
          return json({ correct: true, gained, message: 'قفل گشوده شد.', explanation: p.explanation, me: fresh() });
        }
        case 'GET /api/sql': {
          requireRoom(u, 'sql');
          const t = await sandbox({ mode: 'tables' });
          if (!t.ok) throw new Fail(503, explainError(t.error!));
          const done = solved(uid, 'sql');
          return json({ tables: t.tables, exercises: EXERCISES.map((e, i) => ({ id: e.id, title: e.title, lesson: e.lesson, example: e.example, task: e.task, xp: e.xp, solved: done.includes(e.id), locked: i > 0 && !done.includes(EXERCISES[i - 1].id) && !done.includes(e.id) })) });
        }
        case 'POST /api/sql/run': case 'POST /api/sql/check': {
          requireRoom(u, 'sql');
          limit('sql:' + uid, 30);
          const check = route.endsWith('check');
          let ex: (typeof EXERCISES)[number] | undefined;
          if (check) { const i = need(EXERCISES, body.id); requireStep(EXERCISES, i, solved(uid, 'sql')); ex = EXERCISES[i]; }
          const sql = str('sql', 2000), bad = guard(sql);
          if (bad) return json({ error: bad });
          const o = await sandbox({ sql, solution: ex?.solution });
          if (!o.ok) return json({ error: explainError(o.error!), detail: ['timeout', 'busy', 'crash'].includes(o.error!) ? undefined : o.error });
          if (!ex) return json({ result: o.main });
          const verdict = judge(o, ex.ordered);
          const gained = verdict.correct ? award(uid, 'sql:' + ex.id, ex.xp, 'تمرین SQL «' + ex.title + '»') : 0;
          return json({ result: o.main, ...verdict, gained, me: fresh() });
        }
        case 'GET /api/quiz': requireRoom(u, 'personality'); return json(QUESTIONS.map(x => ({ id: x.id, stage: x.stage, text: x.text, options: x.options.map(o => o[0]) })));
        case 'POST /api/quiz': {
          requireRoom(u, 'personality');
          const answers = body.answers as Record<string, unknown>;
          if (!answers || typeof answers !== 'object') throw new Fail(400, 'پاسخ‌ها ناقص‌اند.');
          const tally: Record<string, number> = { emerald: 0, observatory: 0, architects: 0, quill: 0 };
          const raw = DIMENSIONS.map(() => 0), max = DIMENSIONS.map(() => 0);
          const picked: string[] = [];
          for (const x of QUESTIONS) {
            const n = answers[x.id];
            if (typeof n !== 'number' || !Number.isInteger(n) || !x.options[n]) throw new Fail(400, 'به همهٔ پرسش‌ها پاسخ بده.');
            const [, order, dims] = x.options[n]; tally[order]++; picked.push(order); dims.forEach(d => raw[d]++);
            DIMENSIONS.forEach((_, d) => { if (x.options.some(o => o[2].includes(d))) max[d]++; });
          }
          const best = Math.max(...Object.values(tally));
          // در تساوی، آخرین انتخاب میان انجمن‌های برابر تعیین‌کننده است.
          const order = [...picked].reverse().find(o => tally[o] === best)!;
          db.prepare('UPDATE users SET quiz=? WHERE id=?').run(JSON.stringify({ order, scores: raw.map((v, d) => Math.round((v / max[d]) * 100)) }), uid);
          const gained = award(uid, 'quiz:personality', 50, 'آیین شناخت انجمن');
          return json({ gained, me: fresh() });
        }
        default: throw new Fail(404, 'مسیر پیدا نشد.');
      }
    } catch (e) {
      if (e instanceof Fail) return json({ error: e.message }, e.status);
      console.error(e); return json({ error: 'خطایی در سرور رخ داد.' }, 500);
    }
  };
}
