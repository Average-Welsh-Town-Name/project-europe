// 👑 ONE CROWN PER CAPITAL — the Ottomans and Türkiye both call Ankara home;
// only the first to sit there counts. A later AI is refused; a human taking
// an AI's capital sends that AI away; a seat another HUMAN holds is refused.
// Runs against the REAL server:  PORT=3200 node server.js
const { chromium } = require('playwright-core');
const chromePath = require('./_chrome');
const URL = 'http://localhost:' + (process.env.RELAY_PORT || '3200') + '/index.html';
let pass = 0, fail = 0;
const ok = (n, c, e = '') => {
    if (c) { pass++; console.log(`  \x1b[32m✔\x1b[0m ${n}`); }
    else { fail++; console.log(`  \x1b[31m✘ ${n}\x1b[0m${e ? '  → ' + e : ''}`); }
};
const wait = ms => new Promise(r => setTimeout(r, ms));
const roster = p => p.evaluate(() => (lastRoster || []).map(x => ({ n: x.name, cap: x.nation && x.nation.capital, ai: !!x.isAI })));
const notice = p => p.evaluate(() => { const el = document.getElementById('lobby-notice'); return el && el.style.display !== 'none' ? el.textContent : ''; });
(async () => {
    const b = await chromium.launch({ executablePath: chromePath() });
    const host = await b.newPage({ viewport: { width: 1400, height: 900 } });
    const errs = []; host.on('pageerror', e => { if (!/Panzoom/.test(e.message)) errs.push(e.message); });
    await host.goto(URL, { waitUntil: 'domcontentloaded' });
    await host.waitForTimeout(700);
    await host.evaluate(() => { document.getElementById('username').value = 'Host'; doCreate(); });
    await wait(700);
    const code = await host.evaluate(() => (document.getElementById('display-code').innerText || '').trim());
    ok('a chamber opened', /^[A-Z]{4}$/.test(code), code);

    console.log('\n\x1b[1m— two AIs at Ankara: the second is turned away —\x1b[0m');
    await host.evaluate(() => socket.emit('addAI', { nation: { name: 'Türkiye', color: '#c0392b', flag: '🇹🇷', capital: 'Ankara' } }));
    await wait(400);
    await host.evaluate(() => socket.emit('addAI', { nation: { name: 'The Ottomans', color: '#3dab2e', flag: '🌙', capital: 'Ankara' } }));
    await wait(500);
    let r = await roster(host);
    ok('Türkiye holds Ankara', r.some(x => /Türkiye/.test(x.n) && x.cap === 'Ankara'), JSON.stringify(r));
    ok('the Ottomans were not seated', !r.some(x => /Ottomans/.test(x.n)), JSON.stringify(r));
    ok('and the lobby says why', /Ankara.*seat.*Türkiye/.test(await notice(host)), await notice(host));

    console.log('\n\x1b[1m— the host picks the Ottomans at Ankara: the AI leaves —\x1b[0m');
    await host.evaluate(() => { selectPresetNation('The Ottomans', '#3dab2e', '🌙'); });
    await wait(300);
    await host.evaluate(() => { document.getElementById('capital-selector').value = 'Ankara'; updateSelectedCapital(); });
    await wait(600);
    r = await roster(host);
    ok('the machine Türkiye is gone', !r.some(x => x.ai && /Türkiye/.test(x.n)), JSON.stringify(r));
    ok('the host sits at Ankara', r.some(x => !x.ai && x.cap === 'Ankara'), JSON.stringify(r));
    ok('the table is told', /Türkiye leaves the table/.test(await notice(host)), await notice(host));

    console.log('\n\x1b[1m— a second commander wants Ankara too: refused —\x1b[0m');
    const guest = await b.newPage({ viewport: { width: 1400, height: 900 } });
    guest.on('pageerror', e => { if (!/Panzoom/.test(e.message)) errs.push(e.message); });
    await guest.goto(URL, { waitUntil: 'domcontentloaded' });
    await guest.waitForTimeout(700);
    await guest.evaluate((c) => { document.getElementById('username').value = 'Guest'; roomCodeInput.value = c; doJoin(); }, code);
    await wait(800);
    await guest.evaluate(() => { selectPresetNation('Türkiye', '#c0392b', '🇹🇷'); });
    await wait(300);
    await guest.evaluate(() => { document.getElementById('capital-selector').value = 'Ankara'; updateSelectedCapital(); });
    await wait(600);
    r = await roster(host);
    const guestSeat = r.find(x => /Guest/.test(x.n));
    ok('the guest does not get Ankara', !guestSeat || guestSeat.cap !== 'Ankara', JSON.stringify(r));
    ok('the host still has it', r.some(x => /Host/.test(x.n) && x.cap === 'Ankara'), JSON.stringify(r));
    ok('and the guest is told to choose another', /Ankara.*seat/.test(await notice(guest)), await notice(guest));

    console.log('\n\x1b[1m— a different capital is fine —\x1b[0m');
    await guest.evaluate(() => { document.getElementById('capital-selector').value = 'Istanbul'; updateSelectedCapital(); });
    await wait(600);
    r = await roster(host);
    ok('the guest sits at Istanbul', r.some(x => /Guest/.test(x.n) && x.cap === 'Istanbul'), JSON.stringify(r));

    console.log('\n\x1b[1m— the lobby form guards it too —\x1b[0m');
    const guarded = await host.evaluate(() => {
        let msg = ''; const realAlert = window.alert; window.alert = m => { msg = String(m); };
        const sel = document.getElementById('ai-nation-selector');
        const opt = document.createElement('option'); opt.value = JSON.stringify({ name: 'Greece', color: '#3498db', flag: '🇬🇷' }); sel.appendChild(opt); sel.value = opt.value;
        const cap = document.getElementById('ai-capital-selector');
        const o2 = document.createElement('option'); o2.value = 'Ankara'; o2.text = 'Ankara'; cap.appendChild(o2); cap.value = 'Ankara';
        const before = window.__emitted ? 0 : 0;
        addAIPlayer();
        window.alert = realAlert;
        return msg;
    });
    ok('the form refuses an AI at a taken capital before asking the server', /Ankara is already the seat/.test(guarded), guarded);

    ok('no page errors through the whole run', errs.length === 0, errs.join(' | '));
    await b.close();
    console.log(`\n\x1b[1m${pass} passed, ${fail} failed\x1b[0m`);
    process.exit(fail ? 1 : 0);
})().catch(e => { console.error('BLEW UP', e); process.exit(2); });
