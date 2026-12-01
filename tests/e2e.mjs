import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const SHOTS = process.env.SHOTS ?? 'test-shots'; mkdirSync(SHOTS, { recursive: true });
const srv = spawn('npm', ['start'], { env: { ...process.env, PORT: '3111', DB_PATH: ':memory:' }, detached: true, stdio: 'pipe' });
await new Promise(r => srv.stdout.on('data', d => String(d).includes('localhost') && r()));
const browser = await chromium.launch();
const answers = ['۴۲', '4', 'ب', 'کتاب', 'چاله', '19', '31', '10'];
const sqls = ['SELECT name, year FROM students', 'SELECT name FROM students WHERE year > 2', 'SELECT name, score FROM students ORDER BY score DESC LIMIT 3', 'SELECT house, COUNT(*) FROM students GROUP BY house', 'SELECT house, AVG(score) FROM students GROUP BY house HAVING AVG(score) > 80', "SELECT s.name, e.grade FROM students s JOIN enrollments e ON e.student_id=s.id JOIN courses c ON c.id=e.course_id WHERE c.title='Logic'", 'SELECT name, score FROM students WHERE score > (SELECT AVG(score) FROM students)'];
try {
  for (const [name, opts] of [['desktop', { viewport: { width: 1366, height: 800 } }], ['mobile', devices['iPhone 13']], ['narrow', { viewport: { width: 320, height: 640 }, hasTouch: true, reducedMotion: 'reduce' }]]) {
    const ctx = await browser.newContext(opts); const page = await ctx.newPage(); const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => m.type() === 'error' && !/Failed to load resource|fonts\.g/.test(m.text()) && errors.push(m.text()));
    await page.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
    const shot = async s => { await page.waitForTimeout(800); await page.screenshot({ path: `${SHOTS}/${name}-${s}.png` }); };
    const noOverflow = async where => { const o = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); assert.ok(o <= 0, `${name} ${where}: overflow ${o}`);
      await page.waitForTimeout(700);
      const clipped = await page.evaluate(() => [...document.querySelectorAll('h1,h2,p,button,input,textarea,li,label,a:not(.skip-link)')].filter(e => {
        if (e.closest('.table-wrap,.sr-only')) return false;
        const r = e.getBoundingClientRect(); return r.width > 1 && (r.left < -1 || r.right > innerWidth + 1);
      }).map(e => e.tagName + '.' + e.className + ' ' + e.textContent.slice(0, 20)));
      assert.deepEqual(clipped, [], `${name} ${where}: clipped`); };
    const btn = t => page.getByRole('button', { name: t });
    await page.goto('http://localhost:3111/');
    assert.equal(await page.getAttribute('html', 'dir'), 'rtl'); assert.equal(await page.getAttribute('html', 'lang'), 'fa');
    await btn('نزدیک‌شدن به دروازه').waitFor(); await noOverflow('home'); await shot('1-home');
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains('has-wand')), name === 'desktop');
    await btn('نزدیک‌شدن به دروازه').click();
    for (const s of ['سنگ سپیده‌دم', 'سنگ بخشش']) { const b = page.locator('.stone', { hasText: s }); if (await b.count()) await b.click(); }
    assert.equal(await page.locator('.stone.revealed').count(), 2);
    await page.fill('#phrase', 'اشتباه'); await btn('گشودن دروازه').click(); await page.getByText('دروازه خاموش ماند').waitFor();
    await noOverflow('gate'); await shot('2-gate');
    await page.fill('#phrase', 'نور دانش'); await btn('گشودن دروازه').click();
    await page.locator('.map').waitFor({ timeout: 8000 }); await noOverflow('map'); await shot('3-map');
    assert.equal(await page.locator('.place').count(), 12);
    await page.locator('.room-sql').click(); await page.getByText('دو معما را در تالار معما حل کن').waitFor();
    await page.locator('.room-library').click(); await page.getByText('هنوز ساخته نشده').waitFor();
    // کیبورد
    await page.locator('.room-riddles').focus(); await page.keyboard.press('Enter');
    await page.locator('#answer').waitFor(); await noOverflow('riddles');
    await btn(/سرنخ می‌خواهم/).click(); await page.locator('.hints li').waitFor(); await shot('4-riddle');
    for (let i = 0; i < answers.length; i++) {
      await page.fill('#answer', answers[i]); await page.press('#answer', 'Enter');
      await page.locator('.explain').waitFor(); await noOverflow('riddle ' + i);
      if (i < answers.length - 1) await btn('قفل بعدی').click();
    }
    await page.goto('http://localhost:3111/#/sql'); await page.locator('#sql').waitFor();
    await page.fill('#sql', 'DROP TABLE students'); await btn('اجرا', { exact: true }).click(); await page.getByText('فقط دستورهای خواندنی').waitFor();
    await page.fill('#sql', 'SELECT nam FROM students'); await page.getByRole('button', { name: 'اجرا', exact: true }).click(); await page.getByText('ستونی با این نام پیدا نشد').waitFor();
    for (let i = 0; i < sqls.length; i++) {
      await page.locator('.chips').first().locator('button').nth(i).click();
      await page.fill('#sql', sqls[i]); await btn('بررسی پاسخ').click();
      await page.getByText('درست است!').waitFor(); await noOverflow('sql ' + i);
    }
    await shot('5-sql');
    await page.getByRole('button', { name: 'enrollments', exact: true }).click(); await page.getByText('FK → courses.id').waitFor();
    await page.goto('http://localhost:3111/#/personality'); await page.locator('fieldset').waitFor();
    for (let i = 0; i < 10; i++) { await page.locator('.option').nth(1).click(); if (i === 0) await shot('6-quiz'); await btn(i < 9 ? 'پرسش بعد' : 'دیدن انجمن من').click(); }
    await page.getByRole('heading', { name: 'انجمن رصدخانهٔ خاموش' }).waitFor(); await noOverflow('order'); await shot('7-order');
    await page.goto('http://localhost:3111/#/profile'); await page.locator('.stats').waitFor();
    const user = 'شاگرد ' + name;
    await page.getByLabel('نام کاربری').fill(user); await page.getByLabel('گذرواژه').fill('secret-pass-123'); await btn('ساختن حساب').click();
    await btn('خروج از حساب').waitFor(); await noOverflow('profile'); await shot('8-profile');
    const xp = await page.locator('.xp').innerText();
    await page.reload(); await btn('خروج از حساب').waitFor(); assert.equal(await page.locator('.xp').innerText(), xp, 'ماندگاری پس از تازه‌سازی');
    await btn('خروج از حساب').click(); await btn('نزدیک‌شدن به دروازه').waitFor();
    await btn('رد کردن مقدمه').click(); await page.locator('.map').waitFor();
    await page.goto('http://localhost:3111/#/profile'); await btn('از قبل حساب دارم').click();
    await page.getByLabel('نام کاربری').fill(user); await page.getByLabel('گذرواژه').fill('secret-pass-123'); await btn('ورود', { exact: true }).click();
    await btn('خروج از حساب').waitFor(); assert.equal(await page.locator('.xp').innerText(), xp);
    await btn(/صدا خاموش/).click(); await btn(/صدا روشن/).waitFor();
    assert.deepEqual(errors, []);
    console.log('PASS', name, xp);
    await ctx.close();
  }
} finally { await browser.close(); process.kill(-srv.pid); }
