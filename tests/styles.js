// 🎨 STYLE PRESETS — Normal / Medieval / Victorian, picked in the lobby. Each
// player's own, remembered on their computer; the chart's lettering untouched.
const { chromium } = require('playwright-core');
const chromePath = require('./_chrome');
let pass = 0, fail = 0;
const ok = (n, c, e = '') => {
    if (c) { pass++; console.log(`  \x1b[32m✔\x1b[0m ${n}`); }
    else { fail++; console.log(`  \x1b[31m✘ ${n}\x1b[0m${e ? '  → ' + e : ''}`); }
};
(async () => {
    const b = await chromium.launch({ executablePath: chromePath() });
    const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } });
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => { if (!/Panzoom/.test(e.message)) errs.push(e.message); });
    await p.goto('http://localhost:3100/index.html', { waitUntil: 'domcontentloaded' });
    await p.waitForTimeout(900);
    const lobby = () => p.evaluate(() => {
        amIHost = true; document.getElementById('auth-screen').classList.add('hidden'); document.getElementById('lobby-screen').classList.remove('hidden');
        showLobby('ABCD', [{ id: 'sock_me', name: 'Doug', isHost: true, isAI: false, nation: null }]);
    });
    await lobby();
    await p.waitForTimeout(500);

    console.log('\n\x1b[1m— the picker —\x1b[0m');
    const first = await p.evaluate(() => {
        const opts = Array.from(document.querySelectorAll('#style-picker .style-opt'));
        const r = document.getElementById('style-picker').getBoundingClientRect(), lobbyR = document.getElementById('lobby-screen').getBoundingClientRect();
        return { opts: opts.map(o => o.innerText.trim()), active: opts.filter(o => o.classList.contains('active')).map(o => o.dataset.style), styled: document.body.classList.contains('ui-styled'),
                 visible: r.width > 0 && r.right <= lobbyR.right && r.left > lobbyR.left + lobbyR.width / 2, faces: opts.map(o => getComputedStyle(o).fontFamily.split(',')[0]) };
    });
    ok('three choices on the right of the lobby, each set in its own face', JSON.stringify(first.opts.map(o => o.toLowerCase())) === '["normal","medieval","victorian"]' && first.visible && /Times/.test(first.faces[0]) && /Cinzel/.test(first.faces[1]) && /Playfair/.test(first.faces[2]), JSON.stringify(first));
    ok('it starts on Normal, which changes nothing', JSON.stringify(first.active) === '["normal"]' && !first.styled, JSON.stringify(first));

    console.log('\n\x1b[1m— Medieval and Victorian —\x1b[0m');
    const look = async st => {
        await p.click(`#style-picker .style-opt[data-style="${st}"]`);
        await p.waitForTimeout(300);
        return p.evaluate(() => {
            const f = el => el ? getComputedStyle(el).fontFamily.split(',')[0].replace(/"/g, '') : null;
            return { cls: document.body.className, saved: localStorage.getItem('hegemony_style'), button: f(document.querySelector('.lobby-tab-btn, #lobby-tab-select button.fancy-btn, #btn-ready')),
                     body: f(document.querySelector('#ready-hint')), hero: f(document.querySelector('.hero-title')), stamp: f(document.getElementById('build-stamp')), grid: f(document.querySelector('.nation-grid button')),
                     fits: document.getElementById('style-picker').getBoundingClientRect().right <= document.getElementById('lobby-screen').getBoundingClientRect().right };
        });
    };
    const med = await look('medieval');
    ok('Medieval: Cinzel capitals on the buttons, IM Fell English in the text, Cinzel Decorative on the title', /style-medieval/.test(med.cls) && med.button === 'Cinzel' && med.body === 'IM Fell English' && med.hero === 'Cinzel Decorative', JSON.stringify(med));
    ok('…the roster reads in the body face, the build stamp stays monospace, and the Ready column still fits', med.grid === 'IM Fell English' && /mono/i.test(med.stamp) && med.fits, JSON.stringify(med));
    const vic = await look('victorian');
    ok('Victorian: Playfair Display SC capitals, Old Standard TT text, an Abril Fatface title', /style-victorian/.test(vic.cls) && !/style-medieval/.test(vic.cls) && vic.button === 'Playfair Display SC' && vic.body === 'Old Standard TT' && vic.hero === 'Abril Fatface' && vic.fits, JSON.stringify(vic));
    ok('the choice is remembered on this computer', vic.saved === 'victorian' && med.saved === 'medieval', JSON.stringify([med.saved, vic.saved]));

    console.log('\n\x1b[1m— remembered, and the chart is left alone —\x1b[0m');
    await p.reload({ waitUntil: 'domcontentloaded' });
    await p.waitForTimeout(900);
    const after = await p.evaluate(() => ({ cls: document.body.className, active: Array.from(document.querySelectorAll('.style-opt.active')).map(o => o.dataset.style) }));
    ok('a reload comes back in Victorian', /style-victorian/.test(after.cls) && JSON.stringify(after.active) === '["victorian"]', JSON.stringify(after));
    const chart = await p.evaluate(async () => {
        document.getElementById('lobby-container').classList.add('hidden'); document.getElementById('game-screen').classList.remove('hidden');
        const n = { name: 'France', color: '#3b1cd6', capital: 'Paris', flag: '🇫🇷' }; selectPresetNation(n.name, n.color, n.flag); mySelectedCapital = n.capital;
        initializeTheaterMap('Europe', [{ id: 'seat_1', name: 'Me', isHost: true, isAI: false, nation: n }], 'seat_1', false); amIHost = true;
        await new Promise(r => setTimeout(r, 2500));
        const t = document.querySelector('#map-svg text');
        const vicFace = t && getComputedStyle(t).fontFamily;
        setUiStyle('normal', true);
        const normFace = t && getComputedStyle(t).fontFamily;
        return { vicFace, normFace, military: getComputedStyle(document.getElementById('btn-military')).fontFamily, cls: document.body.className };
    });
    ok('the chart\'s own lettering is the same in every style', chart.vicFace && chart.vicFace === chart.normFace, JSON.stringify(chart));
    ok('back to Normal: the old faces return everywhere', !/ui-styled|style-/.test(chart.cls) && /Times New Roman/.test(chart.military), JSON.stringify(chart));

    ok('no page errors through the whole run', errs.length === 0, errs.slice(0, 3).join(' / '));
    console.log(`\n\x1b[1m${pass} passed, ${fail} failed\x1b[0m`);
    await b.close();
    process.exit(fail ? 1 : 0);
})().catch(e => { console.error('BLEW UP', e); process.exit(2); });
