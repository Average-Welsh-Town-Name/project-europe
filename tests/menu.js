// 🚪 THE WAY OUT — a Menu button in the top-left corner: the host brings the
// whole table back to the lobby, a guest leaves on their own. Plus: France
// that becomes the Revolution is the FRENCH Commune (Paris is the rebel city).
const { chromium } = require('playwright-core');
const chromePath = require('./_chrome');
let pass = 0, fail = 0;
const ok = (n, c, e = '') => {
    if (c) { pass++; console.log(`  \x1b[32m✔\x1b[0m ${n}`); }
    else { fail++; console.log(`  \x1b[31m✘ ${n}\x1b[0m${e ? '  → ' + e : ''}`); }
};
(async () => {
    const b = await chromium.launch({ executablePath: chromePath() });
    const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
    const errs = []; p.on('pageerror', e => { if (!/Panzoom/.test(e.message)) errs.push(e.message); });
    await p.goto('http://localhost:3100/index.html', { waitUntil: 'domcontentloaded' });
    await p.waitForTimeout(900);
    const start = theater => p.evaluate((theater) => {
        document.getElementById('game-screen').classList.remove('hidden');
        const n = theater === 'Asia' ? { name: 'Russia', color: '#2b9106', capital: 'Kazan', flag: '🦅' } : { name: 'France', color: '#3b1cd6', capital: 'Paris', flag: '🇫🇷' };
        selectPresetNation(n.name, n.color, n.flag); mySelectedCapital = n.capital;
        initializeTheaterMap(theater, [
            { id: 'seat_1', name: 'Me', isHost: true, isAI: false, nation: n },
            { id: 'ai_1', name: '🤖 Spain', isHost: false, isAI: true, nation: { name: 'Spain', color: '#f1c40f', capital: 'Madrid', flag: '🇪🇸' } }
        ], 'seat_1', false);
        amIHost = true;
    }, theater);
    await start('Europe');
    await p.waitForTimeout(3000);

    console.log('\n\x1b[1m— where the button sits —\x1b[0m');
    const pos = await p.evaluate(async () => {
        const btn = document.getElementById('btn-game-menu'), panel = document.getElementById('game-ui-top');
        btn.style.transition = 'none';   // (headless clocks run transitions lazily — measure the destination)
        const r1 = btn.getBoundingClientRect(), pr = panel.getBoundingClientRect();
        toggleCommandPanel(); await new Promise(r => setTimeout(r, 600));
        const r2 = btn.getBoundingClientRect(), tab = document.getElementById('panel-reopen-tab').getBoundingClientRect();
        toggleCommandPanel(); await new Promise(r => setTimeout(r, 600));
        btn.style.transition = '';
        return { top: r1.top, left: r1.left, panelRight: pr.right, collapsedLeft: r2.left, tabRight: tab.right, icon: !!btn.querySelector('svg.gi'), text: btn.innerText.trim() };
    });
    ok('Europe: top-left, just past the command panel', pos.top === 25 && pos.left > pos.panelRight && pos.left - pos.panelRight < 20, JSON.stringify(pos));
    ok('…and slides into the corner when the panel is tucked away, clear of the reopen tab', pos.collapsedLeft > pos.tabRight && pos.collapsedLeft < 100, JSON.stringify(pos));
    ok('a door icon and the word Menu', pos.icon && /menu/i.test(pos.text), JSON.stringify(pos));

    console.log('\n\x1b[1m— the host brings the table back —\x1b[0m');
    const host = await p.evaluate(async () => {
        const before = window.__emitted.length;
        document.getElementById('btn-game-menu').click();
        await new Promise(r => setTimeout(r, 100));
        const modal = document.getElementById('game-confirm-modal');
        const shown = { visible: modal.classList.contains('visible'), title: document.getElementById('gc-title').innerText, text: document.getElementById('gc-text').innerText, ok: document.getElementById('gc-ok').innerText, cancel: document.getElementById('gc-cancel').innerText };
        document.getElementById('gc-cancel').click();
        await new Promise(r => setTimeout(r, 100));
        const afterCancel = window.__emitted.slice(before).some(e => e[0] === 'returnToLobby');
        document.getElementById('btn-game-menu').click();
        await new Promise(r => setTimeout(r, 100));
        document.getElementById('gc-ok').click();
        await new Promise(r => setTimeout(r, 100));
        const sent = window.__emitted.slice(before).some(e => e[0] === 'returnToLobby');
        return { shown, afterCancel, sent };
    });
    ok('an in-game popup asks first', host.shown.visible && /Return to the Lobby/i.test(host.shown.title) && /every commander/.test(host.shown.text) && /Return to Lobby/i.test(host.shown.ok) && /Keep Playing/i.test(host.shown.cancel), JSON.stringify(host.shown));
    ok('Keep Playing does nothing; Return to Lobby sends the table back', !host.afterCancel && host.sent, JSON.stringify(host));

    console.log('\n\x1b[1m— a guest leaves on their own —\x1b[0m');
    const guest = await p.evaluate(async () => {
        amIHost = false; hegemonyDeclared = false;
        localStorage.setItem('hegemony_session', JSON.stringify({ roomCode: 'ABCD', token: 't', seatId: 's', at: Date.now() }));
        let reloaded = false; reloadPage = () => { reloaded = true; };
        const before = window.__emitted.length;
        document.getElementById('btn-game-menu').click();
        await new Promise(r => setTimeout(r, 100));
        const title = document.getElementById('gc-title').innerText, text = document.getElementById('gc-text').innerText, okL = document.getElementById('gc-ok').innerText;
        document.getElementById('gc-ok').click();
        await new Promise(r => setTimeout(r, 100));
        return { title, text, ok: okL, reloaded, session: localStorage.getItem('hegemony_session'), returned: window.__emitted.slice(before).some(e => e[0] === 'returnToLobby') };
    });
    ok('the guest is told only the host can end it for everyone, and offered to leave', /Leave the Campaign/i.test(guest.title) && /Only the host/.test(guest.text) && /passes to the machine/.test(guest.text) && /Leave Campaign/i.test(guest.ok), JSON.stringify(guest));
    ok('leaving forgets the seat and returns to the title screen — the table carries on', guest.reloaded && guest.session === null && !guest.returned, JSON.stringify(guest));

    console.log('\n\x1b[1m— the French Commune —\x1b[0m');
    const commune = await p.evaluate(async () => {
        const me = mySelectedFaction;
        applyNationalEvent({ faction: me, title: '🚩 The Paris Commune', choiceLabel: 'Become the Revolution', mods: [], communistTransform: true });
        await new Promise(r => setTimeout(r, 200));
        const log = document.getElementById('event-log-body').innerText;
        const card = (() => { const ctx = buildEventCtx(me); (storyCardsFired[me] = storyCardsFired[me] || {}).commune = true; return buildEventDeck(buildEventCtx(me)).map(c => c.id); })();
        return { name: displayNameOverrides[me], shown: extractFlagAndName(me).name, log: /FRENCH COMMUNE/.test(log) && !/PARIS COMMUNE/.test(log), people: card.includes('people'), the: theName('French Commune') };
    });
    ok('France that becomes the Revolution is the French Commune', commune.name === 'French Commune' && commune.shown === 'French Commune' && commune.log, JSON.stringify(commune));
    ok('…its follow-up card still comes, and prose says "the French Commune"', commune.people && commune.the === 'the French Commune', JSON.stringify(commune));

    console.log('\n\x1b[1m— the pariah banner goes up at once —\x1b[0m');
    const pariah = await p.evaluate(async () => {
        const me = mySelectedFaction, pw = document.getElementById('pariah-banner-wrapper');
        hegemonyDeclared = false; delete pariahTurns[me]; updateTruceBanner();
        const before = pw.classList.contains('active');
        applyNationalEvent({ faction: me, title: 'A Treacherous Strike', choiceLabel: 'Strike', mods: [], pariah: 3 });
        const now = pw.classList.contains('active'), text = document.getElementById('pariah-turns-left').innerText;
        const mil = /PARIAH/.test(document.getElementById('modifier-list') ? document.getElementById('modifier-list').innerText : '');
        // someone ELSE branded: my banner stays down
        delete pariahTurns[me]; updateTruceBanner();
        applyNationalEvent({ faction: '🤖 Spain', title: 'A Treacherous Strike', choiceLabel: 'Strike', mods: [], pariah: 3 });
        const other = pw.classList.contains('active');
        delete pariahTurns['🤖 Spain']; delete coalitions['🤖 Spain']; delete coalitions[me]; updateTruceBanner();
        return { before, now, text, mil, other };
    });
    ok('branded a pariah: the banner is up the same moment, with 3 turns on it', !pariah.before && pariah.now && /3 turns remain/.test(pariah.text), JSON.stringify(pariah));
    ok('…the Military panel says so too, and another crown\'s brand raises no banner of mine', pariah.mil && !pariah.other, JSON.stringify(pariah));

    console.log('\n\x1b[1m— Asia: the corner is free —\x1b[0m');
    await p.evaluate(() => { amIHost = true; });
    await start('Asia');
    await p.waitForTimeout(3000);
    const asia = await p.evaluate(() => { const r = document.getElementById('btn-game-menu').getBoundingClientRect(); return { top: r.top, left: r.left }; });
    ok('Asia: right in the top-left corner (the command panel is on the right)', asia.top === 25 && asia.left === 25, JSON.stringify(asia));

    ok('no page errors through the whole run', errs.length === 0, errs.slice(0, 3).join(' / '));
    console.log(`\n\x1b[1m${pass} passed, ${fail} failed\x1b[0m`);
    await b.close();
    process.exit(fail ? 1 : 0);
})().catch(e => { console.error('BLEW UP', e); process.exit(2); });
