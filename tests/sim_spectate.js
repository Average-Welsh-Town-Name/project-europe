// 👁 THE SPECTATOR'S CURTAIN-RAISER — a host with no crown of their own must
// still be able to begin an all-AI campaign (that IS the simulation), and a
// refusal the server sends to the lobby must be VISIBLE, not logged to a
// chronicle nobody can see. Built to the report: "I click spectate and begin
// campaign… it doesn't do anything."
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
(async () => {
    const b = await chromium.launch({ executablePath: chromePath() });
    const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
    const errs = []; p.on('pageerror', e => { if (!/Panzoom/.test(e.message)) errs.push(e.message); });
    await p.goto(URL, { waitUntil: 'domcontentloaded' });
    await p.waitForTimeout(700);

    console.log('\n\x1b[1m— a spectator host opens a chamber —\x1b[0m');
    await p.evaluate(() => { document.getElementById('username').value = 'Watcher'; doCreate(); });
    await wait(700);
    const code = await p.evaluate(() => (document.getElementById('display-code').innerText || '').trim());
    ok('a chamber opened', /^[A-Z]{4}$/.test(code), code);
    await p.evaluate(() => chooseSpectator());
    await wait(400);

    console.log('\n\x1b[1m— with NOBODY on the map, the refusal is VISIBLE —\x1b[0m');
    await p.evaluate(() => hostSignalsStart());
    await wait(700);
    const refusal = await p.evaluate(() => {
        const el = document.getElementById('lobby-notice');
        return { shown: !!el && el.style.display !== 'none', text: el ? el.textContent : '' };
    });
    ok('the lobby says WHY nothing happened', refusal.shown === true, JSON.stringify(refusal));
    ok('and says what to do about it', /nation|AI/i.test(refusal.text), refusal.text);
    const notStarted = await p.evaluate(() => document.getElementById('game-screen').classList.contains('hidden'));
    ok('and the campaign rightly did not begin', notStarted === true);

    console.log('\n\x1b[1m— add machine crowns, and the curtain rises —\x1b[0m');
    await p.evaluate(() => {
        socket.emit('addAI', { nation: { name: 'France', color: '#3b1cd6', flag: '🇫🇷', capital: 'Paris' } });
        socket.emit('addAI', { nation: { name: 'The Mamlūks', color: '#e7e8ac', flag: '⚔️', capital: 'Cairo' } });
    });
    await wait(500);
    const seats = await p.evaluate(() => (lastRoster || []).map(x => x.name));
    ok('two AI sovereigns are seated', seats.filter(n => /🤖/.test(n)).length === 2, JSON.stringify(seats));

    await p.evaluate(() => hostSignalsStart());
    console.log('  (3s solo-host ceremony…)');
    await wait(6000);
    const started = await p.evaluate(() => ({
        game: !document.getElementById('game-screen').classList.contains('hidden'),
        observer: mySelectedFaction === 'Observer Mode'
    }));
    ok('the all-AI campaign BEGINS for the spectator', started.game === true);
    ok('who is still the observer, not a combatant', started.observer === true);

    await wait(3000); // let the first AI turn get moving
    const world = await p.evaluate(() => ({
        banner: document.getElementById('turn-status-banner').innerText,
        provinces: Object.keys(localClaimedProvinces).length
    }));
    ok('the machines are actually playing', world.provinces > 0 || /Turn|Spectat/i.test(world.banner),
        JSON.stringify(world));

    console.log('\n\x1b[1m— quiet watch: a spectator in the simulation loop sees the map, not the ceremonies —\x1b[0m');
    const quiet = await p.evaluate(async () => {
        const w = ms => new Promise(r => setTimeout(r, ms));
        const ais = (lastRoster || []).filter(x => x.nation).map(x => x.name);
        simMode = true; await w(1300);                       // the clerk flips the body class
        const cls = document.body.classList.contains('quiet-watch');
        congress = null; congressDone = false;
        congressConvene('Beijing', ais); await w(300);
        const cardUp = document.getElementById('event-modal').classList.contains('visible');
        const pending = !!pendingEventChoices;
        const state = !!congress;                             // the vote still exists
        const ovCongress = document.getElementById('congress-overlay').classList.contains('active');
        openHallScene('The Mandate of Heaven', 'test', ais, [], 15000, ais[0], null); await w(200);
        const hall = document.getElementById('congress-overlay').classList.contains('active'), hold = hallSceneHold;
        congress = null;
        simMode = false; await w(1300);
        const clsOff = document.body.classList.contains('quiet-watch');
        fireCeremonyCard('A Painting', 'shown again', 'OK', null, null); await w(200);
        const cardBack = document.getElementById('event-modal').classList.contains('visible');
        pendingEventChoices = null; document.getElementById('event-modal').classList.remove('visible');
        return { cls, cardUp, pending, state, ovCongress, hall, hold, clsOff, cardBack };
    });
    ok('the body wears quiet-watch while the loop runs for a spectator', quiet.cls === true, JSON.stringify(quiet));
    ok('the Congress convenes (the vote exists) but no painting and no hall appear', quiet.state && !quiet.cardUp && !quiet.pending && !quiet.ovCongress, JSON.stringify(quiet));
    ok('a Mandate table never opens, and never holds the turns', !quiet.hall && quiet.hold === false, JSON.stringify(quiet));
    ok('loop off: the paintings come back', quiet.clsOff === false && quiet.cardBack === true, JSON.stringify(quiet));

    console.log('\n\x1b[1m— the ledger wiped from the lobby —\x1b[0m');
    const wiped = await p.evaluate(async () => {
        const got = await new Promise(res => { const t = setTimeout(() => res(null), 4000); socket.once('nationStats', d => { clearTimeout(t); res(d); }); socket.emit('resetLedger', { theater: 'Asia' }); });
        const asiaKeys = got ? Object.keys(got).filter(k => k.startsWith('Asia::')) : null;
        const btn = document.getElementById('btn-reset-ledger');
        return { answered: !!got, asiaKeys: asiaKeys ? asiaKeys.length : -1, btn: btn ? btn.textContent : null };
    });
    ok('the server answers a reset with a fresh Balance of Powers, empty for that chart', wiped.answered && wiped.asiaKeys === 0, JSON.stringify(wiped));
    ok('the lobby has a Reset button for the ledger', /Reset the (Europe|Asia) ledger/.test(wiped.btn || ''), JSON.stringify(wiped.btn));

    ok('no page errors through the whole run', errs.length === 0, errs.join(' | '));
    await b.close();
    console.log(`\n\x1b[1m${pass} passed, ${fail} failed\x1b[0m`);
    process.exit(fail ? 1 : 0);
})().catch(e => { console.error('BLEW UP', e); process.exit(2); });
