// 🌺 MAJAPAHIT — Asia's Russia, with a dash of Spain. THE PALAPA OATH from the
// start (rolls 2, 3, 4 or 5); THE SPICE TRADE from turn 3 (+2 saved advances
// every turn); and NUSANTARA, a formable of the archipelago (+10% / +10%),
// which grows into Great Nusantara.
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
        selectPresetNation('Majapahit', '#a93226', '🇮🇩');
        mySelectedCapital = 'Jakarta';
        initializeTheaterMap('Asia', [
            { id: 'seat_1', name: 'Me', isHost: true, isAI: false, nation: { name: 'Majapahit', color: '#a93226', capital: 'Jakarta', flag: '🇮🇩' } },
            { id: 'ai_1', name: '🤖 Khmer', isHost: false, isAI: true, nation: { name: 'Khmer', color: '#66e87a', capital: 'Angkor', flag: '🇰🇭' } },
            { id: 'ai_2', name: '🤖 Australia', isHost: false, isAI: true, nation: { name: 'Australia', color: '#7e96e6', capital: 'Sydney', flag: '🇦🇺' } },
            { id: 'ai_3', name: '🤖 Majapahit', isHost: false, isAI: true, nation: { name: 'Majapahit', color: '#a93226', capital: 'Jakarta', flag: '🇮🇩' } }
        ], 'seat_1', false);
        amIHost = true;
        window.__paint = (f, c, list) => list.forEach(rid => {
            if (!document.getElementById(rid)) return;
            localClaimedProvinces[rid] = { owner: f, color: c };
            applyProvinceToNation(rid, c, f);
            const i = myOwnedProvinces.indexOf(rid);
            if (f === mySelectedFaction) { if (i < 0) myOwnedProvinces.push(rid); }
            else if (i >= 0) myOwnedProvinces.splice(i, 1);
        });
        window.__clearModal = () => { pendingEventChoices = null; eventModalQueue.length = 0; document.getElementById('event-modal').classList.remove('visible'); };
    });
    await p.waitForTimeout(3200);

    console.log('\n\x1b[1m— the Palapa Oath —\x1b[0m');
    const oath = await p.evaluate(() => {
        const t = traitEffects(mySelectedFaction), d = nationDestinyOf(mySelectedFaction);
        const seen = new Set(); isMyTurn = true;
        for (let i = 0; i < 300; i++) { availableConquests = 0; rollDice(); seen.add(availableConquests); }
        return { dice: t.diceSet, title: d.title, art: d.art, rolls: Array.from(seen).sort(), off: t.offenseMult, def: t.defenseMult };
    });
    ok('Majapahit rolls 2, 3, 4 or 5 from the start', JSON.stringify(oath.dice) === '[2,3,4,5]' && JSON.stringify(oath.rolls) === '[2,3,4,5]', JSON.stringify(oath));
    ok('named the Palapa Oath, with no strength bonus', /Palapa Oath/.test(oath.title) && oath.art === 'art/palapaoath.jpg' && !oath.off && !oath.def, JSON.stringify(oath));

    console.log('\n\x1b[1m— the Spice Trade, from turn 3 —\x1b[0m');
    const trade = await p.evaluate(async () => {
        const me = mySelectedFaction;
        __clearModal(); savedConquests = 0; updateSavedConquestsUI();
        const turn = async () => { handleTurnChange(meId(), 'Me', { name: 'Majapahit', color: '#a93226', capital: 'Jakarta', flag: '🇮🇩' }, false, 9000 + myTurnCount); await new Promise(r => setTimeout(r, 2000)); };
        myTurnCount = 1;              // the next turn is my second
        await turn(); const afterTwo = savedConquests; __clearModal();
        await turn(); const afterThree = savedConquests;
        // a deck event may be on the table first; the Spice Trade card waits its turn behind it
        if (!/SPICE TRADE/i.test(document.getElementById('ev-title').innerText) && document.getElementById('event-modal').classList.contains('visible')) {
            document.getElementById('ev-choice-0').click(); await new Promise(r => setTimeout(r, 800));
        }
        const card = document.getElementById('ev-title').innerText, shown = document.getElementById('event-modal').classList.contains('visible'), art = traitEffects(me).spiceTrade.art;   // (the painting itself may not be on disk yet)
        __clearModal();
        await turn(); const afterFour = savedConquests;
        const log = document.getElementById('event-log-body').innerText;
        __clearModal(); clearTimeout(autoPassTimer); autoPassTimer = null;
        return { afterTwo, afterThree, afterFour, card, shown, art, logged: /Spice Trade.*banks \+2/.test(log) };
    });
    ok('nothing on turn 2', trade.afterTwo === 0, JSON.stringify(trade));
    ok('turn 3: +2 saved advances and the Spice Trade card', trade.afterThree === 2 && trade.shown && /SPICE TRADE/i.test(trade.card) && trade.art === 'art/spicetrade.jpg', JSON.stringify(trade));
    ok('turn 4: +2 again, noted in the chronicle', trade.afterFour === 4 && trade.logged, JSON.stringify(trade));
    const machine = await p.evaluate(async () => {
        const ai = '🤖 Majapahit';
        aiTurnCounts[ai] = 2; aiSavedConquests[ai] = 0;
        const realPause = aiPause; aiPause = () => Promise.resolve();
        const before = window.__emitted.length;
        try { await executeAITurn(ai, { name: 'Majapahit', color: '#a93226', capital: 'Jakarta', flag: '🇮🇩' }); } catch (e) {}
        aiPause = realPause;
        const ev = window.__emitted.slice(before).filter(e => e[0] === 'nationalEvent' && /Spice Trade/.test(e[1].title || '')).length;
        try { closeBattleOverlay(true); } catch (e) {}
        const banked = /Majapahit[^\n]*banked 2 advance/.test(document.getElementById('event-log-body').innerText);   // (it may spend some the same turn)
        return { turns: aiTurnCounts[ai], banked, ev };
    });
    ok('a machine Majapahit banks +2 on its third turn too, and the world hears', machine.turns === 3 && machine.banked && machine.ev === 1, JSON.stringify(machine));

    console.log('\n\x1b[1m— Nusantara —\x1b[0m');
    const nus = await p.evaluate(() => {
        const me = mySelectedFaction, req = FORMABLE_REQUIREMENTS['Nusantara'];
        const cands0 = formableCandidatesFor(me).map(c => c.title);
        const withLeaders = rids => Array.from(new Set(rids.flatMap(r => [r, mergedLeaderOf[r]].concat(MERGED_GROUPS[r] || []).filter(Boolean))));
        __paint(me, '#a93226', withLeaders(req.slice(0, 10)));
        const prog = formableProgress(me, 'Nusantara');
        checkFormableBanner();
        const notMine = formableCandidatesFor('🤖 Khmer').map(c => c.title);
        return { cands0, prog, ready: myFormableReady, notMine, style: FORMABLE_STYLE['Nusantara'], n: req.length,
                 missing: req.filter(r => !document.getElementById(r)), tiny: req.filter(r => tinyProvinces.has(r)) };
    });
    ok('the archipelago is eleven provinces, all on the chart', nus.n === 11 && nus.missing.length === 0 && nus.tiny.length === 0, JSON.stringify(nus));
    ok('Nusantara is Majapahit\'s to proclaim, from Jakarta — and nobody else\'s', nus.cands0.includes('Nusantara') && !nus.notMine.includes('Nusantara'), JSON.stringify([nus.cands0, nus.notMine]));
    ok('ten of eleven held: the banner rises', nus.prog.needed === 10 && nus.prog.held >= 10 && nus.ready === 'Nusantara', JSON.stringify(nus));
    const formed = await p.evaluate(async () => {
        const me = mySelectedFaction, st = FORMABLE_STYLE['Nusantara'];
        __clearModal();
        broadcastNationalEvent({ faction: me, title: formationEventTitle('Nusantara'), choiceLabel: 'An empire is proclaimed', mods: [], formTransform: { title: 'Nusantara', color: st.color } });
        await new Promise(r => setTimeout(r, 1000));
        const t = traitEffects(me);
        const realPower = getNationPower; getNationPower = f => f === me ? 150 : realPower(f);
        const big = displayTitleOf(me); getNationPower = realPower;
        return { name: displayNameOverrides[me], color: getFactionColor(me), off: t.offenseMult, def: t.defenseMult, dice: t.diceSet, trade: !!t.spiceTrade,
                 card: document.getElementById('ev-title').innerText, big, flag: /majapahitflag/.test(flagHTML(me, 30, 20)), art: FORMATION_ART['Nusantara'].art };
    });
    ok('Nusantara rises: +10% offence, +10% defence, new colour', formed.name === 'Nusantara' && Math.abs(formed.off - 1.1) < 1e-9 && Math.abs(formed.def - 1.1) < 1e-9 && formed.color === '#8c1c13', JSON.stringify(formed));
    ok('the oath and the trade carry on', JSON.stringify(formed.dice) === '[2,3,4,5]' && formed.trade, JSON.stringify(formed));
    ok('its card, its flag, and Great Nusantara at a hundred power', /NUSANTARA/i.test(formed.card) && formed.flag && formed.big === 'Great Nusantara' && formed.art === 'art/nusantara.jpg', JSON.stringify(formed));
    const plain = await p.evaluate(() => ELEVATED_NAMES['Majapahit']);
    ok('plain Majapahit grows into the Majapahit Empire instead', plain === 'Majapahit Empire', plain);

    ok('no page errors through the whole run', errs.length === 0, errs.slice(0, 3).join(' / '));
    console.log(`\n\x1b[1m${pass} passed, ${fail} failed\x1b[0m`);
    await b.close();
    process.exit(fail ? 1 : 0);
})().catch(e => { console.error('BLEW UP', e); process.exit(2); });
