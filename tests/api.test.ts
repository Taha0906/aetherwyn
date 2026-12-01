import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../server/db.ts';
import { createApi } from '../server/api.ts';
import { PUZZLES, EXERCISES } from '../server/content.ts';
import { guard, sandbox } from '../server/sandbox.ts';

const api = createApi(openDb(':memory:'));
function client(ip: string) {
  let cookie = '';
  return async (path: string, body?: unknown, extra: Record<string, string> = {}) => {
    const r = await api(new Request('http://t' + path, { method: body === undefined ? 'GET' : 'POST', headers: { host: 't', cookie, 'content-type': 'application/json', ...extra }, body: body === undefined ? undefined : JSON.stringify(body) }), ip);
    const set = r.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    return { status: r.status, set, data: await r.json() as any };
  };
}

test('گذر کامل: دروازه، معما، SQL، شخصیت، ثبت‌نام و ورود دوباره', async () => {
  const c = client('a');
  assert.equal((await c('/api/me')).status, 401);
  const s = await c('/api/session', {});
  assert.match(s.set!, /HttpOnly; SameSite=Strict/);
  assert.equal(s.data.xp, 0);
  assert.equal((await c('/api/puzzles')).status, 403);
  assert.equal((await c('/api/gate', { answer: 'نور' })).data.correct, false);
  assert.equal((await c('/api/gate', { answer: '  نورِ   دانش ' })).data.me.xp, 30);
  assert.equal((await c('/api/gate', { answer: 'نور دانش' })).data.me.xp, 30, 'XP تکراری');
  assert.equal((await c('/api/sql')).status, 403, 'قفل SQL');
  assert.equal((await c('/api/sql/run', { sql: 'select 1', xp: 999 })).status, 403);
  const list = (await c('/api/puzzles')).data;
  assert.equal(list[1].locked, true); assert.equal(list[1].prompt, '');
  assert.ok(!JSON.stringify(list).includes('answers'));
  assert.equal((await c('/api/puzzles/answer', { id: 'pattern', answer: '4' })).status, 403, 'پرش از مرحله');
  assert.equal((await c('/api/puzzles/answer', { id: 'seq', answer: '41' })).data.correct, false);
  assert.ok((await c('/api/puzzles/hint', { id: 'seq', index: 0 })).data.hint);
  assert.equal((await c('/api/puzzles/answer', { id: 'seq', answer: '۴۲' })).data.gained, 20);
  assert.equal((await c('/api/puzzles/answer', { id: 'seq', answer: '42' })).data.gained, 0);
  for (const p of PUZZLES.slice(1)) assert.equal((await c('/api/puzzles/answer', { id: p.id, answer: p.answers[0] })).data.correct, true, p.id);
  const sql = (await c('/api/sql')).data;
  assert.equal(sql.tables.length, 3);
  assert.ok(!JSON.stringify(sql).includes('solution'));
  for (const e of EXERCISES) { const r = (await c('/api/sql/check', { id: e.id, sql: e.solution + ';' })).data; assert.equal(r.correct, true, e.id + JSON.stringify(r)); }
  const quiz = (await c('/api/quiz')).data;
  assert.equal((await c('/api/quiz', { answers: { q1: 0 } })).status, 400);
  const done = (await c('/api/quiz', { answers: Object.fromEntries(quiz.map((q: any) => [q.id, 2])) })).data;
  assert.equal(done.me.order.id, 'architects');
  assert.ok(done.me.order.scores.every((x: any) => x.value >= 0 && x.value <= 100));
  assert.ok(done.me.achievements.every((a: any) => a.earned));
  const total = 30 + 50 + [...PUZZLES, ...EXERCISES].reduce((a, x) => a + x.xp, 0);
  assert.equal(done.me.xp, total);
  assert.equal((await c('/api/register', { username: 'کیان', password: '123' })).status, 400);
  assert.equal((await c('/api/register', { username: 'کیان', password: 'a-long-secret' })).data.isGuest, false);
  await c('/api/logout', {});
  assert.equal((await c('/api/me')).status, 401);
  const other = client('b');
  assert.equal((await other('/api/login', { username: 'کيان', password: 'wrong-pass' })).status, 401);
  assert.equal((await other('/api/login', { username: 'كيان', password: 'a-long-secret' })).data.xp, total, 'ماندگاری');
  const guest = client('c'); await guest('/api/session', {});
  assert.equal((await guest('/api/register', { username: 'کیان', password: 'another-secret' })).status, 409);
});

test('مبدأ بیگانه رد می‌شود و ورود محدودیت دارد', async () => {
  const c = client('z');
  assert.equal((await c('/api/session', {}, { origin: 'http://evil.example' })).status, 403);
  let last = 0; for (let i = 0; i < 10; i++) last = (await c('/api/login', { username: 'x', password: 'y' })).status;
  assert.equal(last, 429);
});

test('پاسخ دستی‌نوشته و ترتیب نادرست پذیرفته نمی‌شود', async () => {
  const c = client('d'); await c('/api/session', {}); await c('/api/skip', {});
  for (const p of PUZZLES.slice(0, 2)) await c('/api/puzzles/answer', { id: p.id, answer: p.answers[0] });
  const fake = (await c('/api/sql/check', { id: 'select', sql: "VALUES ('x',1)" })).data;
  assert.ok(fake.error);
  await c('/api/sql/check', { id: 'select', sql: EXERCISES[0].solution });
  const hard = (await c('/api/sql/check', { id: 'where', sql: "SELECT name FROM students WHERE name IN ('Kian','Nila','Yara','Daria')" })).data;
  assert.equal(hard.correct, false); assert.match(hard.message, /دادهٔ فعلی/);
  await c('/api/sql/check', { id: 'where', sql: EXERCISES[1].solution });
  const ord = (await c('/api/sql/check', { id: 'order', sql: 'SELECT name, score FROM (SELECT name,score FROM students ORDER BY score DESC LIMIT 3) ORDER BY score' })).data;
  assert.equal(ord.correct, false); assert.match(ord.message, /ترتیب/);
});

test('سندباکس: دستورهای خطرناک، پرس‌وجوی بی‌پایان و خروجی بزرگ', async () => {
  for (const bad of ['DROP TABLE students', 'select 1; drop table students', 'PRAGMA table_info(students)', "ATTACH 'x' AS y", 'select * from pragma_database_list', 'select randomblob(100000000)', 'select "randomblob"(10)', 'with a as (select 1) delete from students', '/* x */ update students set score=1'])
    assert.ok(guard(bad), bad);
  assert.equal(guard("select 'drop; delete' as word -- ; drop"), null);
  const loop = await sandbox({ sql: 'WITH RECURSIVE r(x) AS (SELECT 1 UNION ALL SELECT x+1 FROM r) SELECT count(*) FROM r' }, 1500);
  assert.equal(loop.ok, false);
  const many = await sandbox({ sql: 'WITH RECURSIVE r(x) AS (SELECT 1 UNION ALL SELECT x+1 FROM r) SELECT x FROM r' });
  assert.equal(many.main.rows.length, 100); assert.equal(many.main.truncated, true);
  const write = await sandbox({ sql: 'DELETE FROM students' });
  assert.equal(write.ok, false, 'query_only');
});
