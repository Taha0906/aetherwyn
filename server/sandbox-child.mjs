// فرایند جداگانه و یک‌بارمصرف: پایگاه دادهٔ تازه در حافظه، بدون دسترسی به دادهٔ برنامه.
import { DatabaseSync } from 'node:sqlite';

export const SCHEMA = `
CREATE TABLE students (id INTEGER PRIMARY KEY, name TEXT NOT NULL, house TEXT NOT NULL, year INTEGER NOT NULL, score INTEGER NOT NULL);
CREATE TABLE courses (id INTEGER PRIMARY KEY, title TEXT NOT NULL, subject TEXT NOT NULL);
CREATE TABLE enrollments (student_id INTEGER REFERENCES students(id), course_id INTEGER REFERENCES courses(id), grade INTEGER, PRIMARY KEY (student_id, course_id));`;
const MAIN = `
INSERT INTO students VALUES (1,'Ava','Emerald',1,78),(2,'Kian','Azure',3,91),(3,'Nila','Emerald',4,95),(4,'Arman','Amber',2,67),(5,'Sara','Azure',2,84),(6,'Yara','Amber',3,73),(7,'Daria','Emerald',3,88),(8,'Roham','Azure',1,70);
INSERT INTO courses VALUES (1,'Logic','logic'),(2,'Star Charts','science'),(3,'Runic Code','programming'),(4,'Old Riddles','logic');
INSERT INTO enrollments VALUES (1,1,15),(2,1,19),(3,3,20),(4,2,13),(5,1,17),(6,4,14),(7,3,18),(8,2,12),(3,1,18);`;
// دادهٔ دوم برای آنکه پاسخِ دستی‌نوشته (بدون پرس‌وجوی واقعی) پذیرفته نشود.
const ALT = MAIN + `
INSERT INTO students VALUES (9,'Mina','Amber',4,99),(10,'Omid','Violet',2,55),(11,'Tara','Violet',3,97);
INSERT INTO enrollments VALUES (9,1,20),(10,3,9);`;

function run(sql, seed) {
  const db = new DatabaseSync(':memory:');
  db.exec(SCHEMA); db.exec(seed);
  db.exec('PRAGMA hard_heap_limit=33554432; PRAGMA query_only=ON;');
  const st = db.prepare(sql);
  st.setReturnArrays?.(true);
  const columns = st.columns().map(c => c.name);
  if (columns.length > 20) throw new Error('too many columns');
  const rows = []; let truncated = false, bytes = 0;
  for (const r of st.iterate()) {
    if (rows.length >= 100) { truncated = true; break; }
    const row = Array.isArray(r) ? r : Object.values(r);
    const safe = row.map(v => v instanceof Uint8Array ? '[blob]' : typeof v === 'bigint' ? String(v) : v);
    bytes += JSON.stringify(safe).length;
    if (bytes > 100000) { truncated = true; break; }
    rows.push(safe);
  }
  db.close();
  return { columns, rows, truncated };
}
function tables() {
  const db = new DatabaseSync(':memory:'); db.exec(SCHEMA); db.exec(MAIN);
  return ['students', 'courses', 'enrollments'].map(name => {
    const fks = db.prepare(`PRAGMA foreign_key_list(${name})`).all();
    return {
      name,
      columns: db.prepare(`PRAGMA table_info(${name})`).all().map(c => {
        const fk = fks.find(f => f.from === c.name);
        return { name: c.name, type: c.type, key: [c.pk ? 'PK' : '', fk ? `FK → ${fk.table}.${fk.to}` : ''].filter(Boolean).join(' · ') };
      }),
      rows: db.prepare(`SELECT * FROM ${name}`).all().map(r => Object.values(r)),
    };
  });
}
process.once('message', ({ mode, sql, solution }) => {
  let out;
  try {
    if (mode === 'tables') out = { ok: true, tables: tables() };
    else {
      out = { ok: true, main: run(sql, MAIN) };
      if (solution) Object.assign(out, { alt: run(sql, ALT), expected: run(solution, MAIN), expectedAlt: run(solution, ALT) });
    }
  } catch (e) { out = { ok: false, error: String(e.message || e) }; }
  process.send(out, () => process.exit(0));
});
