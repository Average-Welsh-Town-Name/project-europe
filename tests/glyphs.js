// 🪶 GLYPHS — no emoji on the table: everything the game writes into the page
// comes out as one of its own line icons. And the right-click war opens the
// command panel if it was tucked away.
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
    await p.evaluate(() => {
        document.getElementById('game-screen').classList.remove('hidden');
        selectPresetNation('Russia', '#2b9106', '🦅');
        mySelectedCapital = 'Kazan';
        initializeTheaterMap('Asia', [
            { id: 'seat_1', name: 'Me', isHost: true, isAI: false, nation: { name: 'Russia', color: '#2b9106', capital: 'Kazan', flag: '🦅' } },
            { id: 'ai_1', name: '🤖 Chagatai Horde', isHost: false, isAI: true, nation: { name: 'Chagatai Horde', color: '#2e86c1', capital: 'Samarkand', flag: '🐎' } }
        ], 'seat_1', false);
        amIHost = true;
    });
    await p.waitForTimeout(3000);

    console.log('\n\x1b[1m— the glyph set —\x1b[0m');
    const g = await p.evaluate(async () => {
        const emo = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/u, typographic = /^[\s◀▶▲▼☰➤✓✔★↺↔✕→←]*$/;   // arrows, ticks and the menu bars are type, not emoji
        const body = document.getElementById('event-log-body');
        const before = body.children.length;
        logEvent('⚔️ <strong>Test</strong> marches on 👑 a crown — 🛡️ the walls hold, 🏙️ a city rises, 🐎 riders, 🕊️ peace at last');
        await new Promise(r => setTimeout(r, 50));
        const line = body.children[0];
        const uses = Array.from(line.querySelectorAll('svg.gi use')).map(u => u.getAttribute('href'));
        const banner = document.getElementById('turn-status-banner');
        banner.innerText = '🟢 YOUR TURN!';
        await new Promise(r => setTimeout(r, 50));
        const bannerUses = Array.from(banner.querySelectorAll('svg.gi use')).map(u => u.getAttribute('href'));
        // a sweep of everything visible: no emoji left in any text node outside form controls and the chart
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        const leftovers = []; let n;
        while ((n = walker.nextNode())) {
            if (!emo.test(n.nodeValue) || typographic.test(n.nodeValue.replace(/[^\u{2190}-\u{27BF}\s]/gu, ''))) continue;
            let el = n.parentNode, skip = false;
            for (; el && el !== document; el = el.parentNode) { if (el.namespaceURI === 'http://www.w3.org/2000/svg' || /^(SCRIPT|STYLE|OPTION|SELECT|TEXTAREA)$/.test(el.tagName)) { skip = true; break; } }
            if (!skip) leftovers.push(n.nodeValue.trim().slice(0, 40));
        }
        const symbols = document.querySelectorAll('symbol[id^="gi-"]').length;
        const mapped = new Set(Object.values(GLYPHS)), defined = new Set(Array.from(document.querySelectorAll('symbol[id^="gi-"]')).map(s => s.id.slice(3)));
        const undefinedIcons = Array.from(mapped).filter(x => !defined.has(x));
        return { uses, bannerText: banner.innerText.trim(), bannerUses, leftovers: leftovers.filter(t => !/🤖/.test(t)), symbols, undefinedIcons, text: line.innerText };
    });
    ok('a chronicle line swaps its six emoji for six line icons', JSON.stringify(g.uses) === JSON.stringify(['#gi-swords', '#gi-crown', '#gi-shield', '#gi-city', '#gi-horse', '#gi-dove']), JSON.stringify(g.uses));
    ok('…and keeps its words', /Test marches on\s+a crown/.test(g.text) && /peace at last/.test(g.text), g.text);
    ok('innerText assignments are caught too (the turn banner)', JSON.stringify(g.bannerUses) === '["#gi-dot"]' && g.bannerText === 'YOUR TURN!', JSON.stringify([g.bannerUses, g.bannerText]));
    ok('every mapped icon is drawn; well over a hundred glyphs in the set', g.undefinedIcons.length === 0 && g.symbols >= 110, JSON.stringify([g.symbols, g.undefinedIcons]));
    ok('no emoji is left anywhere on the page', g.leftovers.length === 0, JSON.stringify(g.leftovers.slice(0, 6)));

    console.log('\n\x1b[1m— the mark on a card\'s button —\x1b[0m');
    const marks = await p.evaluate(async () => {
        const labels = { ack: ceremonyButtonLabel('🪆 Onward, to Siberia'), seat: ceremonyButtonLabel('⚖️ Take Your Seat'), plain: ceremonyButtonLabel('We will be ready'), war: ceremonyButtonLabel('⚔️ Ride Forth (+4 advances)'), destiny: ceremonyButtonLabel('⚜️ Embrace Our Destiny') };
        __clearModal = () => { pendingEventChoices = null; eventModalQueue.length = 0; document.getElementById('event-modal').classList.remove('visible'); };
        __clearModal();
        fireCeremonyCard('🐎 Cossack Culture', 'text', '🐎 Onward', null, null);
        await new Promise(r => setTimeout(r, 60));
        const btn = document.getElementById('ev-choice-0');
        const out = { labels, btnText: btn.innerText.trim(), btnIcons: btn.querySelectorAll('svg.gi').length, russiaSkips: !!traitEffects(mySelectedFaction).noDestinyCard, timurSkips: !!traitEffects('🤖 Chagatai Horde').noDestinyCard };
        __clearModal();
        return out;
    });
    ok('acknowledgements get the arrow, whatever mark they were written with', marks.labels.ack === '➤ Onward, to Siberia' && marks.labels.seat === '➤ Take Your Seat' && marks.labels.plain === '➤ We will be ready', JSON.stringify(marks.labels));
    ok('a war keeps the crossed swords; a destiny keeps the fleur-de-lis', /^⚔️ Ride Forth/.test(marks.labels.war) && marks.labels.destiny === '⚜️ Embrace Our Destiny', JSON.stringify(marks.labels));
    ok('on the card itself: the arrow is type, not an icon', marks.btnText === '➤ Onward' && marks.btnIcons === 0, JSON.stringify([marks.btnText, marks.btnIcons]));
    ok('Russia in Asia skips the generic destiny card on turn 2 (the Expansion is its card); others do not', marks.russiaSkips && !marks.timurSkips, JSON.stringify(marks));

    console.log('\n\x1b[1m— the right-click war opens the tucked-away command panel —\x1b[0m');
    const ctx = await p.evaluate(async () => {
        const tim = '🤖 Chagatai Horde';
        const realBorders = getBorderingNations; getBorderingNations = () => [tim];
        const realOpen = openBattleView; let opened = null; openBattleView = (t) => { opened = t; };
        const panel = document.getElementById('game-ui-top');
        if (!panel.classList.contains('collapsed')) toggleCommandPanel();
        const wasCollapsed = panel.classList.contains('collapsed');
        ctxTargetFaction = tim; ctxAction('war');
        const out = { wasCollapsed, nowCollapsed: panel.classList.contains('collapsed'), warOpen: document.getElementById('war-menu-cloth').classList.contains('open'), opened, tab: document.getElementById('panel-reopen-tab').classList.contains('show') };
        getBorderingNations = realBorders; openBattleView = realOpen;
        return out;
    });
    ok('the panel was tucked away, and the war order brings it back with the war table open', ctx.wasCollapsed && !ctx.nowCollapsed && ctx.warOpen && ctx.opened === '🤖 Chagatai Horde' && !ctx.tab, JSON.stringify(ctx));

    console.log('\n\x1b[1m— one cloth at a time —\x1b[0m');
    const cloths = await p.evaluate(() => {
        const open = id => document.getElementById(id).classList.contains('open');
        const saved = document.getElementById('saved-menu-cloth');
        const realOpen = openBattleView; openBattleView = () => {};
        const realBorders = getBorderingNations; getBorderingNations = () => ['🤖 Chagatai Horde'];
        closeOtherCloths(null);
        toggleSavedMenu(); const a = open('saved-menu-cloth') && saved.style.top !== '';
        toggleMilitaryMenu(); const b = { mil: open('military-menu-cloth'), saved: open('saved-menu-cloth'), top: saved.style.top };
        toggleSavedMenu(); const c = { mil: open('military-menu-cloth'), saved: open('saved-menu-cloth') };
        ctxTargetFaction = '🤖 Chagatai Horde'; ctxAction('war');
        const d = { war: open('war-menu-cloth'), saved: open('saved-menu-cloth'), mil: open('military-menu-cloth') };
        closeOtherCloths(null); openBattleView = realOpen; getBorderingNations = realBorders;
        return { a, b, c, d };
    });
    ok('the treasury was open; opening Military closes it (and clears its placement)', cloths.a && cloths.b.mil && !cloths.b.saved && cloths.b.top === '', JSON.stringify(cloths));
    ok('…and opening the treasury closes Military', cloths.c.saved && !cloths.c.mil, JSON.stringify(cloths.c));
    ok('a right-click war closes the treasury too', cloths.d.war && !cloths.d.saved && !cloths.d.mil, JSON.stringify(cloths.d));

    console.log('\n\x1b[1m— the age of THE Qing Dynasty; Pax Romana —\x1b[0m');
    const ages = await p.evaluate(() => {
        const names = { qing: theName('Qing Dynasty'), hre: theName('Holy Roman Empire', true), ru: theName('Russia'), papal: theName('The Papal States'), papalCap: theName('The Papal States', true), bharat: theName('Bharat'), raj: theName('British Raj'), horde: theName('Great Timurid Horde') };
        const titles = { rome: ageTitleOf('Imperium Romanum'), qing: ageTitleOf('Qing Dynasty'), ru: ageTitleOf('Sublime Russia') };
        showHegemonyScreen('🤖 Chagatai Horde');
        const screen = { title: document.getElementById('hg-title').innerText, sub: document.getElementById('hg-sub').innerText };
        document.getElementById('hegemony-overlay').classList.remove('visible');
        const mandate = REALM_CRISES.mandate.log(theName('Qing Dynasty'));
        return { names, titles, screen, mandate };
    });
    ok('realms named for a thing take "the"; countries do not; names that have it keep it', ages.names.qing === 'the Qing Dynasty' && ages.names.hre === 'The Holy Roman Empire' && ages.names.ru === 'Russia' && ages.names.papal === 'the Papal States' && ages.names.papalCap === 'The Papal States' && ages.names.bharat === 'Bharat' && ages.names.raj === 'the British Raj' && ages.names.horde === 'the Great Timurid Horde', JSON.stringify(ages.names));
    ok('THE AGE OF THE QING DYNASTY — and Rome gets PAX ROMANA', ages.titles.qing === 'THE AGE OF THE QING DYNASTY' && ages.titles.rome === 'PAX ROMANA' && ages.titles.ru === 'THE AGE OF SUBLIME RUSSIA', JSON.stringify(ages.titles));
    ok('the final screen and the Mandate read the same way', ages.screen.title === 'THE AGE OF THE CHAGATAI HORDE' && /^The Chagatai Horde rules all/.test(ages.screen.sub) && /the Qing Dynasty<\/strong> is fair game/.test(ages.mandate), JSON.stringify([ages.screen, ages.mandate.slice(-120)]));

    ok('no page errors through the whole run', errs.length === 0, errs.slice(0, 3).join(' / '));
    console.log(`\n\x1b[1m${pass} passed, ${fail} failed\x1b[0m`);
    await b.close();
    process.exit(fail ? 1 : 0);
})().catch(e => { console.error('BLEW UP', e); process.exit(2); });
