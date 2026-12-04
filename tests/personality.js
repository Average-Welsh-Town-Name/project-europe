// 🎭 PERSONALITY MODE (Asia, a temporary game mode): every AI crown plays the
// temperament the trial found best for it — A aggressive 50%, B normal 65%,
// C cautious 75%, D defensive 82.5% — and that letter alone sets the odds it
// attacks at. 🔭 THE FILTERS: a lens over the chart — offence (white to
// vermilion), defence (white to cerulean), personality (the pie's colours).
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

    console.log('\n\x1b[1m— the switch lives in the Asian war room —\x1b[0m');
    await p.evaluate(() => { document.getElementById('username').value = 'Host'; doCreate(); });
    await wait(700);
    const sw = await p.evaluate(async () => {
        const btn = document.getElementById('btn-personality');
        const europe = !btn.classList.contains('hidden');
        document.getElementById('theater-selector').value = 'Asia'; changeCampaignTheater();
        await new Promise(r => setTimeout(r, 500));
        const asia = !btn.classList.contains('hidden');
        togglePersonalityMode();
        return { europe, asia, on: personalityMode, text: btn.innerText, trial: typeof togglePersonalityTrial };
    });
    ok('hidden on Europe, offered on Asia', !sw.europe && sw.asia, JSON.stringify(sw));
    ok('one click turns Personality Mode on; the trial is gone', sw.on && /PERSONALITY MODE: ON/.test(sw.text) && sw.trial === 'undefined', sw.text);

    console.log('\n\x1b[1m— each nation, its own temperament —\x1b[0m');
    const N = [['Dzungar Horde','#91d0ed','Karakorum','🏹'],['Qing Dynasty','#f1c40f','Beijing','🐉'],['Chagatai Horde','#2e86c1','Samarkand','🐎'],['Persia','#1e8449','Isfahan','🦁'],['Afghanistan','#bce362','Kabul','🏔️'],['Khalsa','#c45adb','Lahore','☬'],['Khmer','#66e87a','Angkor','🇰🇭'],['Majapahit','#a93226','Jakarta','🇮🇩'],['Japanese Shogunate','#479e7e','Kyoto','🇯🇵']];
    const deal = await p.evaluate((N) => {
        document.getElementById('game-screen').classList.remove('hidden'); chooseSpectator();
        const roster = N.map(([name, color, capital, flag], i) => ({ id: 'ai_' + i, name: '🤖 ' + name, isHost: false, isAI: true, nation: { name, color, capital, flag } }))
            .concat([{ id: 'seat_1', name: 'Host', isHost: true, isAI: false, nation: null }]);
        amIHost = true;
        initializeTheaterMap('Asia', roster, 'ai_0', true); lastRoster = roster;
        return Object.fromEntries(Object.entries(aiPersonality).map(([k, v]) => [k.replace('🤖 ', ''), v]));
    }, N);
    ok('Persia, Majapahit and the Khalsa are aggressive (A)', deal['Persia'] === 'A' && deal['Majapahit'] === 'A' && deal['Khalsa'] === 'A', JSON.stringify(deal));
    ok('the Qing are normal (B), Japan cautious (C), the Hordes aggressive (A)', deal['Qing Dynasty'] === 'B' && deal['Japanese Shogunate'] === 'C' && deal['Dzungar Horde'] === 'A' && deal['Chagatai Horde'] === 'A', JSON.stringify(deal));
    ok('nations the trial never saw win stay normal (B)', deal['Afghanistan'] === 'B' && deal['Khmer'] === 'B', JSON.stringify(deal));
    await wait(3500);

    console.log('\n\x1b[1m— the letter rules the sword —\x1b[0m');
    const thr = await p.evaluate(() => {
        const out = {};
        const persia = '🤖 Persia', japan = '🤖 Japanese Shogunate', qing = '🤖 Qing Dynasty';
        aiTurnCounts[persia] = 2; out.early = aiWarThreshold(persia);
        aiTurnCounts[persia] = 4; out.persia = aiWarThreshold(persia);
        aiTurnCounts[japan] = 9; out.japan = aiWarThreshold(japan);
        aiTurnCounts[qing] = 30; out.qing = aiWarThreshold(qing);
        const keep = personalityMode; personalityMode = false; aiTurnCounts[persia] = 5; out.plain = aiWarThreshold(persia); personalityMode = keep;
        out.logged = /PERSONALITY MODE/.test(document.getElementById('event-log-body').innerText);
        return out;
    });
    ok('no wars before turn 4, whatever the letter', thr.early === Infinity, String(thr.early));
    ok('from turn 4: Persia attacks at 50%, Japan at 75%, the Qing at 65% — all game long', thr.persia === 50 && thr.japan === 75 && thr.qing === 65, JSON.stringify(thr));
    ok('with the mode off, the usual early caution (85) returns', thr.plain === 85, String(thr.plain));
    ok('the chronicle announces every nation\'s letter', thr.logged);

    console.log('\n\x1b[1m— the letter beside the name: only under the lens —\x1b[0m');
    const label = await p.evaluate(async () => {
        // land for the crowns the test looks at: a few provinces around each capital
        const bfs = (start, n) => { const out = [start], seen = new Set([start]); for (let i = 0; i < out.length && out.length < n; i++) (adjacencyMap[out[i]] || []).forEach(x => { if (out.length < n && !seen.has(x) && !tinyProvinces.has(x) && !mergedLeaderOf[x] && !localClaimedProvinces[x]) { seen.add(x); out.push(x); } }); return out; };
        [['🤖 Persia', 'Isfahan'], ['🤖 Qing Dynasty', 'Beijing'], ['🤖 Japanese Shogunate', 'Kyoto']].forEach(([f, cap]) => {
            const c = cityData.find(x => x.name === cap);
            bfs(c.regionId, 4).forEach(rid => { localClaimedProvinces[rid] = { owner: f, color: nationBaseColors[f] }; applyProvinceToNation(rid, nationBaseColors[f], f); });
        });
        const labels = () => Array.from(document.querySelectorAll('#nation-labels-layer textPath')).map(t => t.textContent);
        const rows = () => Array.from(document.querySelectorAll('#scoreboard-body .score-name')).map(r => r.innerText);
        const f = '🤖 Persia';
        updateNationLabel(f, getFactionColor(f)); await new Promise(r => setTimeout(r, 400)); updateScoreboard();
        const plain = { texts: labels(), rows: rows() };
        setMapFilter('personality'); await new Promise(r => setTimeout(r, 400));
        const lens = { texts: labels(), rows: rows() };
        setMapFilter('none'); await new Promise(r => setTimeout(r, 400));
        const after = { texts: labels(), rows: rows() };
        return { plain, lens, after };
    });
    const noLetters = o => o.texts.every(t => !/\([ABCD]\)$/.test(t)) && o.rows.every(r => !/\([ABCD]\)/.test(r));
    ok('in personality mode, with no lens, names carry no letter', noLetters(label.plain), JSON.stringify([label.plain.texts.slice(0, 4), label.plain.rows.slice(0, 4)]));
    ok('under the personality lens the chart reads "Persia (A)"…', label.lens.texts.some(t => t === 'Persia (A)'), JSON.stringify(label.lens.texts.slice(0, 6)));
    ok('…and so does the Great Powers list', label.lens.rows.some(r => r.indexOf('Persia (A)') === 0), JSON.stringify(label.lens.rows.slice(0, 6)));
    ok('lens off: the letters leave at once', noLetters(label.after), JSON.stringify([label.after.texts.slice(0, 4), label.after.rows.slice(0, 4)]));

    console.log('\n\x1b[1m— 🔭 the filters —\x1b[0m');
    const bar = await p.evaluate(() => ({
        recorder: getComputedStyle(document.getElementById('btn-recorder')).display, palette: getComputedStyle(document.getElementById('btn-palette')).display,
        filters: getComputedStyle(document.getElementById('btn-filters')).display, text: document.getElementById('btn-filters').innerText }));
    ok('Palette is gone from the bar; Filters stands at the bottom centre (the Recorder is back beside it)', bar.palette === 'none' && bar.filters !== 'none' && bar.recorder !== 'none' && /Filters/.test(bar.text), JSON.stringify(bar));
    const lens = await p.evaluate(() => {
        const persia = '🤖 Persia', qing = '🤖 Qing Dynasty', japan = '🤖 Japanese Shogunate';
        const rid = f => ownedProvinceIdsOf(f).find(r => document.getElementById(r));
        const fill = f => document.getElementById(rid(f)).style.color;
        const own = { persia: fill(persia), qing: fill(qing) };
        toggleFiltersPanel();
        const panelOpen = document.getElementById('filters-panel').classList.contains('open');
        setMapFilter('personality');
        const pers = { persia: fill(persia), qing: fill(qing), japan: fill(japan), legend: document.getElementById('filters-legend').innerText, btn: document.getElementById('btn-filters').innerText };
        // offence: a giant and a minnow
        const realP = getNationPower; getNationPower = f => f === persia ? 200 : f === qing ? 20 : realP(f);
        setMapFilter('offense');
        const off = { persia: fill(persia), qing: fill(qing), legend: document.getElementById('filters-legend').innerText };
        setMapFilter('defense');
        const def = { persia: fill(persia), qing: fill(qing), legend: document.getElementById('filters-legend').innerText };
        getNationPower = realP;
        setMapFilter('none');
        const back = { persia: fill(persia), qing: fill(qing), btn: document.getElementById('btn-filters').innerText, cls: document.body.classList.contains('map-filtered') };
        return { own, panelOpen, pers, off, def, back };
    });
    const rgb = hex => { const h = hex.replace('#', ''); return `rgb(${parseInt(h.substr(0, 2), 16)}, ${parseInt(h.substr(2, 2), 16)}, ${parseInt(h.substr(4, 2), 16)})`; };
    ok('the panel opens from the button', lens.panelOpen);
    ok('Personality: Persia red (A), the Qing blue (B), Japan green (C) — the pie\'s colours', lens.pers.persia === rgb('#c0392b') && lens.pers.qing === rgb('#2980b9') && lens.pers.japan === rgb('#27ae60') && /Aggressive · 50%/.test(lens.pers.legend) && /Personality/.test(lens.pers.btn), JSON.stringify(lens.pers));
    const chan = c => c.match(/\d+/g).map(Number);
    const redder = (a, b) => { const A = chan(a), B = chan(b); return A[0] - A[1] > B[0] - B[1]; };     // more red over green = closer to vermilion
    const bluer = (a, b) => { const A = chan(a), B = chan(b); return A[2] - A[0] > B[2] - B[0]; };
    ok('Offence: the giant is vermilion, the minnow near white', lens.off.persia === rgb('#e34234') && redder(lens.off.persia, lens.off.qing) && chan(lens.off.qing).every(v => v > 200) && /strong/.test(lens.off.legend), JSON.stringify(lens.off));
    ok('Defence: the same, in cerulean', lens.def.persia === rgb('#007ba7') && bluer(lens.def.persia, lens.def.qing) && chan(lens.def.qing).every(v => v > 190), JSON.stringify(lens.def));
    ok('None: the nations\' own colours return', lens.back.persia === lens.own.persia && lens.back.qing === lens.own.qing && /Filters/.test(lens.back.btn) && !lens.back.cls, JSON.stringify([lens.back, lens.own]));

    console.log('\n\x1b[1m— the ledger no longer takes letters —\x1b[0m');
    const stamp = String(Date.now()).slice(-6);
    const led = await p.evaluate(async (stamp) => {
        const sent = [];
        const real = socket.emit;
        socket.emit = function (ev, d) { sent.push([ev, d]); return ev === 'gameResult' ? socket : real.apply(socket, arguments); };   // (the sandbox ledger is spared)
        declareHegemony('🤖 Persia');
        socket.emit = real;
        const gr = sent.find(e => e[0] === 'gameResult');
        return { sent: !!gr, pers: gr && gr[1].nations.some(n => n.pers) };
    }, stamp);
    ok('a game result goes out without personality letters', led.sent && !led.pers, JSON.stringify(led));

    ok('no page errors through the whole run', errs.length === 0, errs.slice(0, 3).join(' / '));
    console.log(`\n\x1b[1m${pass} passed, ${fail} failed\x1b[0m`);
    await b.close();
    process.exit(fail ? 1 : 0);
})().catch(e => { console.error('BLEW UP', e); process.exit(2); });
