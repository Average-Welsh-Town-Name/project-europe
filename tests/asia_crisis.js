// 🏯 ASIA'S ARCS — the Qing are Spain, the Chagatai are France. A Great Wall
// (+20% defence) as the Qing destiny; on their eighth turn the MANDATE OF
// HEAVEN is contested for five turns, and a realm that breaks is carved like
// Spain's; on the Chagatai Horde's second turn Timur rises and the Horde is
// reborn as the TIMURID EMPIRE (+25% offence, new colour, new banner).
const { chromium } = require('playwright-core');
const chromePath = require('./_chrome');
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
    await p.goto('http://localhost:3100/index.html', { waitUntil: 'domcontentloaded' });
    await p.waitForTimeout(900);
    await p.evaluate(() => {
        document.getElementById('game-screen').classList.remove('hidden');
        selectPresetNation('Qing Dynasty', '#f1c40f', '🐉');
        mySelectedCapital = 'Beijing';
        initializeTheaterMap('Asia', [
            { id: 'seat_1', name: 'Me', isHost: true, isAI: false, nation: { name: 'Qing Dynasty', color: '#f1c40f', capital: 'Beijing', flag: '🐉' } },
            { id: 'ai_1', name: '🤖 Mongol Horde', isHost: false, isAI: true, nation: { name: 'Mongol Horde', color: '#91d0ed', capital: 'Karakorum', flag: '🏹' } },
            { id: 'ai_2', name: '🤖 Chagatai Horde', isHost: false, isAI: true, nation: { name: 'Chagatai Horde', color: '#2e86c1', capital: 'Samarkand', flag: '🐎' } },
            { id: 'ai_3', name: '🤖 Japan', isHost: false, isAI: true, nation: { name: 'Japan', color: '#f08f86', capital: 'Kyoto', flag: '🇯🇵' } }
        ], 'seat_1', false);
        amIHost = true;
        window.__paint = (f, c, list) => list.forEach(rid => {
            if (!document.getElementById(rid)) return;
            localClaimedProvinces[rid] = { owner: f, color: c };
            applyProvinceToNation(rid, c, f);
            if (f === mySelectedFaction && !myOwnedProvinces.includes(rid)) myOwnedProvinces.push(rid);
        });
        window.__owned = f => Object.keys(localClaimedProvinces).filter(r => localClaimedProvinces[r].owner === f).sort();
    });
    await p.waitForTimeout(3200);

    console.log('\n\x1b[1m— A Great Wall —\x1b[0m');
    const wall = await p.evaluate(() => { const t = traitEffects(mySelectedFaction); const d = nationDestinyOf(mySelectedFaction); return { def: t.defenseMult, off: t.offenseMult, title: d.title, art: d.art, dice: t.diceSet }; });
    ok('the Qing hold +20% defence', wall.def === 1.2 && !wall.off, JSON.stringify(wall));
    ok('named and painted', wall.title === '🧱 A Great Wall' && wall.art === 'art/greatwall.jpg', JSON.stringify(wall));
    ok('the Qing roll ordinary dice now', !wall.dice, JSON.stringify(wall.dice));
    const wealth = await p.evaluate(async () => {
        // the player: a ceremony card on the third turn, +5 advances
        isMyTurn = true; availableConquests = 2; myTurnCount = 3;
        const w = traitEffects(mySelectedFaction).windfall;
        fireCeremonyCard(w.title, w.text, w.btn, () => { availableConquests += w.n; });
        await new Promise(r => setTimeout(r, 300));
        const title = document.getElementById('ev-title').innerText;
        document.getElementById('ev-choice-0').click();
        await new Promise(r => setTimeout(r, 200));
        return { n: w.n, title: w.title, shown: title, got: availableConquests, mandate: REALM_CRISES.mandate.endure };
    });
    ok('on the third turn: the Wealth of China, +5 advances', wealth.n === 5 && wealth.title === '💰 The Wealth of China' && wealth.got === 7 && /WEALTH OF CHINA/i.test(wealth.shown), JSON.stringify(wealth));
    ok('a Qing that survives the Mandate gains +25% offence (and +20% defence)', wealth.mandate.offMult === 1.25 && wealth.mandate.defMult === 1.2 && /Mandate Secured/.test(wealth.mandate.label), JSON.stringify(wealth.mandate));
    await p.evaluate(() => { if (window.__clearModal) __clearModal(); });

    console.log('\n\x1b[1m— the Rise of Timur, on the Horde\'s second turn —\x1b[0m');
    const timur = await p.evaluate(() => {
        const ch = '🤖 Chagatai Horde';
        __paint(ch, '#2e86c1', ['region-307', 'region-309']);
        const before = window.__emitted.length;
        maybeTriggerTimurRise(ch);
        const early = { name: displayNameOverrides[ch] || null, emitted: window.__emitted.length - before };
        maybeTriggerTimurRise(ch);
        const sent = window.__emitted.slice(before).filter(e => e[0] === 'nationalEvent' && e[1] && e[1].timurRise);
        const t = traitEffects(ch);
        return { early, sent: sent.length, name: displayNameOverrides[ch], title: displayTitleOf(ch), colour: getFactionColor(ch), off: t.offenseMult,
                 thr: t.warThreshold, empire: (() => { const real = getNationPower; getNationPower = () => 120; const e = displayTitleOf(ch); getNationPower = real; return e; })(), flag: flagSrcOf(ch), rows: (permanentBuffs[ch] && permanentBuffs[ch].rows || []).map(r => r.label), again: (maybeTriggerTimurRise(ch), window.__emitted.length) };
    });
    ok('nothing happens on turn one', timur.early.name === null && timur.early.emitted === 0, JSON.stringify(timur.early));
    ok('on the second the host proclaims it to the table', timur.sent === 1, String(timur.sent));
    ok('the Horde is the Timurid Horde', timur.name === 'Timurid Horde' && timur.title === 'Timurid Horde', JSON.stringify([timur.name, timur.title]));
    ok('…an empire at a hundred power', timur.empire === 'Timurid Empire', String(timur.empire));
    ok('in Timur\'s colour', timur.colour.toLowerCase() === '#b02875', timur.colour);
    ok('with +25% offence, named on the dossier', Math.abs(timur.off - 1.25) < 1e-9 && timur.rows.some(l => /Timur/.test(l)), JSON.stringify([timur.off, timur.rows]));
    ok('under the Timurid banner', /timuridflag/.test(timur.flag), String(timur.flag));
    ok('and, like France, he marches at even odds', timur.thr === 51, String(timur.thr));

    console.log('\n\x1b[1m— the Mandate of Heaven, on the Qing\'s eighth turn —\x1b[0m');
    const mandate = await p.evaluate(() => {
        const me = mySelectedFaction, horde = '🤖 Mongol Horde';
        __paint(me, mySelectedColor, ['region-50', 'region-81', 'region-60', 'region-313', 'region-345', 'region-101', 'region-318', 'region-396']);
        __paint(horde, '#91d0ed', ['region-261', 'region-312']);
        nationCapitals[me] = 'Beijing'; nationCapitals[horde] = 'Karakorum';
        const before = window.__emitted.length;
        // the game may already have counted the Qing's opening turn
        for (let i = mandateTurns; i < 7; i++) maybeTriggerMandate(me);
        const early = { succession, emitted: window.__emitted.length - before };
        maybeTriggerMandate(me);
        const sent = window.__emitted.slice(before).filter(e => e[0] === 'nationalEvent' && e[1] && e[1].successionBegin);
        return { early, sent: sent.length, title: sent[0] && sent[0][1].title, succession, done: successionDone,
                 banner: document.getElementById('succession-banner').innerText,
                 hall: document.getElementById('congress-title').innerText, hallOpen: document.getElementById('congress-overlay').classList.contains('active'),
                 claimant: isCrisisRealm(me), notSpain: !isSpainFaction(me) };
    });
    ok('seven turns pass quietly', mandate.early.succession === null && mandate.early.emitted === 0, JSON.stringify(mandate.early));
    ok('on the eighth the Mandate wavers', mandate.sent === 1 && mandate.title === 'THE MANDATE WAVERS', JSON.stringify([mandate.sent, mandate.title]));
    ok('the five-turn clock is running on the Qing', mandate.succession && mandate.succession.spain === '🐉 Qing Dynasty' && mandate.succession.ticksLeft === 5 && mandate.done, JSON.stringify(mandate.succession));
    ok('the banner speaks of Heaven, not Spain', /MANDATE OF HEAVEN/.test(mandate.banner) && !/SPANISH/.test(mandate.banner), mandate.banner);
    ok('the hall opens on the Mandate', mandate.hallOpen && mandate.hall === 'The Mandate of Heaven', JSON.stringify([mandate.hallOpen, mandate.hall]));
    ok('the Qing are the realm the claimants may strike, without being Spain', mandate.claimant && mandate.notSpain);

    console.log('\n\x1b[1m— the Horde breaks the Qing: the realm is carved —\x1b[0m');
    const grab = await p.evaluate(() => {
        const me = mySelectedFaction, horde = '🤖 Mongol Horde';
        closeHallScene();
        const nQing = __owned(me).length, nMain = __owned(me).filter(r => !tinyProvinces.has(r)).length, nHorde = __owned(horde).length;
        applyBattleResult({ aggressor: horde, defender: me, attackerWon: true });
        return { nQing, nMain, nHorde, succession, plan: window.__lastSuccessionGrab && { takers: __lastSuccessionGrab.takers, taken: __lastSuccessionGrab.plan.taken, rump: __lastSuccessionGrab.plan.rump.length } };
    });
    ok('the crisis ends the moment the realm breaks', grab.succession === null, JSON.stringify(grab.succession));
    ok('the Horde alone sits at the table and takes the nearest half', grab.plan && grab.plan.takers.length === 1 && grab.plan.taken['🤖 Mongol Horde'] === Math.round(grab.nMain * 0.5), JSON.stringify([grab.plan, grab.nMain]));
    console.log('  (~27s: the hall, the ink, the cards)');
    await wait(27500);
    const after = await p.evaluate(() => {
        const me = mySelectedFaction;
        return { name: displayNameOverrides[me], left: __owned(me).filter(r => !tinyProvinces.has(r)).length, dead: eliminatedNations.has(me), def: traitEffects(me).defenseMult,
                 card: document.getElementById('ev-title').innerText, hallTitle: document.getElementById('congress-title').innerText,
                 chronicle: document.getElementById('event-log-body').innerText.slice(0, 3000) };
    });
    ok('what remains is the Provisional Government of China', after.name === 'Provisional Government of China' && !after.dead && after.left === grab.nMain - grab.plan.taken['🤖 Mongol Horde'], JSON.stringify([after.name, after.left, after.dead]));
    ok('weakened, but still behind its wall', Math.abs(after.def - 1.2 * 0.7) < 1e-9, String(after.def));
    ok('the hall spoke of the Partition of the Qing', /Partition of Qing Dynasty/.test(after.hallTitle), after.hallTitle);
    ok('the cards on the table are Heaven\'s, not Spain\'s', /Mandate|Provisional/i.test(after.card) && !/Spain|Spanish/.test(after.card), after.card);
    ok('no word of Spain anywhere in the chronicle', !/Spain|Spanish/.test(after.chronicle), (after.chronicle.match(/.{0,40}Spa.{0,40}/) || [''])[0]);

    ok('no page errors through the whole run', errs.length === 0, errs.slice(0, 3).join(' / '));
    console.log(`\n\x1b[1m${pass} passed, ${fail} failed\x1b[0m`);
    await b.close();
    process.exit(fail ? 1 : 0);
})().catch(e => { console.error('BLEW UP', e); process.exit(2); });
