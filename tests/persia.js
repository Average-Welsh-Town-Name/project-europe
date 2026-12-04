// 🦁 PERSIA — Asia's Ottomans. The Qizilbash (cities count 4 power, not 3).
// Turn 3, if it borders Afghanistan: THE TYRANT OF <capital> — To War! or
// Stand Down. Turn 6, the same with Oman: ACROSS THE STRAIT. A won war takes
// twice the usual land; win both and Persia becomes AFSHARID PERSIA (+30%/+15%).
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
        selectPresetNation('Persia', '#1e8449', '🦁');
        mySelectedCapital = 'Isfahan';
        initializeTheaterMap('Asia', [
            { id: 'seat_1', name: 'Me', isHost: true, isAI: false, nation: { name: 'Persia', color: '#1e8449', capital: 'Isfahan', flag: '🦁' } },
            { id: 'ai_1', name: '🤖 Afghanistan', isHost: false, isAI: true, nation: { name: 'Afghanistan', color: '#bce362', capital: 'Kabul', flag: '🏔️' } },
            { id: 'ai_2', name: '🤖 Oman', isHost: false, isAI: true, nation: { name: 'Oman', color: '#ebdbce', capital: 'Muscat', flag: '🗡️' } },
            { id: 'ai_3', name: '🤖 Khalsa', isHost: false, isAI: true, nation: { name: 'Khalsa', color: '#e67e22', capital: 'Lahore', flag: '🪯' } },
            { id: 'ai_4', name: '🤖 Georgia', isHost: false, isAI: true, nation: { name: 'Georgia', color: '#c0392b', capital: 'Tbilisi', flag: '✝️' } }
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
        window.__owned = f => Object.keys(localClaimedProvinces).filter(r => localClaimedProvinces[r].owner === f).sort();
        window.__clearModal = () => { pendingEventChoices = null; eventModalQueue.length = 0; document.getElementById('event-modal').classList.remove('visible'); };
    });
    await p.waitForTimeout(3200);
    const me = await p.evaluate(() => {
        // the map, by hand: Afghanistan around Kabul, Oman around Muscat, Persia beside them
        const bfs = (start, n, taken) => {
            const out = [start], seen = new Set([start, ...taken]);
            for (let i = 0; i < out.length && out.length < n; i++)
                (adjacencyMap[out[i]] || []).forEach(x => { if (out.length < n && !seen.has(x) && !tinyProvinces.has(x) && !mergedLeaderOf[x]) { seen.add(x); out.push(x); } });
            return out;
        };
        const seatRegion = name => (cityData.find(c => c.name === name) || {}).regionId;
        const afg = bfs(seatRegion('Kabul'), 9, []);
        const oman = bfs(seatRegion('Muscat'), 3, afg);
        const near = afg.flatMap(r => adjacencyMap[r] || []).filter(r => !afg.includes(r) && !oman.includes(r) && !tinyProvinces.has(r) && !mergedLeaderOf[r]);
        const per = [seatRegion('Isfahan'), near[0]].filter(Boolean);
        const kh = near.filter(r => !per.includes(r)).slice(-2);
        __paint('🤖 Afghanistan', '#bce362', afg); nationCapitals['🤖 Afghanistan'] = 'Kabul';
        __paint('🤖 Oman', '#ebdbce', oman); nationCapitals['🤖 Oman'] = 'Muscat';
        __paint('🤖 Khalsa', '#e67e22', kh);
        const geo = bfs(seatRegion('Tbilisi'), 3, afg.concat(oman, kh));
        __paint('🤖 Georgia', '#c0392b', geo); nationCapitals['🤖 Georgia'] = 'Tbilisi';
        __paint(mySelectedFaction, '#1e8449', per);
        window.__setup = { afg: afg.length, oman: oman.length, per, kh };
        return mySelectedFaction;
    });

    console.log('\n\x1b[1m— the Qizilbash —\x1b[0m');
    const dest = await p.evaluate(() => ({ city: traitEffects(mySelectedFaction).cityPower, title: nationDestinyOf(mySelectedFaction).title,
                                          other: traitEffects('🤖 Oman').cityPower || 3, art: nationDestinyOf(mySelectedFaction).art }));
    ok('Persian cities count 4 power (others 3)', dest.city === 4 && dest.other === 3 && /Qizilbash/.test(dest.title) && dest.art === 'art/cityboost.jpg', JSON.stringify(dest));

    console.log('\n\x1b[1m— turn 3: the Tyrant of Kabul —\x1b[0m');
    const t3 = await p.evaluate(async () => {
        const f = mySelectedFaction;
        persiaTurns = {}; persiaWon = {}; persiaDone = false; __clearModal();
        const realB = getBorderingNations; getBorderingNations = () => ['🤖 Afghanistan', '🤖 Oman'];
        maybeTriggerPersia('🤖 Oman');                   // not Persia: nothing
        maybeTriggerPersia(f); maybeTriggerPersia(f);
        await new Promise(r => setTimeout(r, 1200));
        const early = document.getElementById('event-modal').classList.contains('visible');
        maybeTriggerPersia(f);                           // the third turn
        await new Promise(r => setTimeout(r, 1300));
        getBorderingNations = realB;
        return { early, turns: persiaTurns[f], shown: document.getElementById('event-modal').classList.contains('visible'),
                 title: document.getElementById('ev-title').innerText, text: document.getElementById('ev-text').innerText,
                 c0: document.getElementById('ev-choice-0').innerText, c1: document.getElementById('ev-choice-1').innerText,
                 pending: pendingEventChoices && pendingEventChoices.persiaWar };
    });
    ok('nothing on turns 1 and 2', !t3.early, JSON.stringify(t3));
    ok('on turn 3 the event: The Tyrant of Kabul', t3.turns === 3 && t3.shown && /TYRANT OF KABUL/i.test(t3.title) && /Kabul/.test(t3.text), JSON.stringify(t3));
    ok('two choices: To War! or Stand Down — no yielding', /To War!/.test(t3.c0) && /twice the usual land/.test(t3.c0) && /Stand Down/.test(t3.c1) && !/yield/i.test(t3.c0 + t3.c1), JSON.stringify([t3.c0, t3.c1]));

    const war = await p.evaluate(async () => {
        const f = mySelectedFaction;
        const real = buildWarPayload;
        buildWarPayload = (...a) => { const pl = real(...a); pl.attackerWon = true; pl.provinceDelta = 3; return pl; };
        const before = window.__emitted.length;
        truceTable[f] = 3;
        document.getElementById('ev-choice-0').click();
        buildWarPayload = real;
        const out = window.__emitted.slice(before);
        const decl = out.filter(e => e[0] === 'declareWar').map(e => e[1]);
        const log = out.filter(e => e[0] === 'nationalEvent' && /Tyrant/.test(e[1].title)).map(e => e[1].choiceLabel);
        try { closeBattleOverlay(true); } catch (e) {}
        warClaims = null; try { updateWarTakingsBar(); } catch (e) {}
        return { n: decl.length, target: decl[0] && decl[0].defender, delta: decl[0] && decl[0].provinceDelta, won: !!persiaWon.afghan, log };
    });
    ok('To War!: war on Afghanistan at once, through any truce', war.n === 1 && war.target === '🤖 Afghanistan', JSON.stringify(war));
    ok('…and a win takes twice the land (3 → 6)', war.delta === 6 && war.won, JSON.stringify(war));
    ok('the world hears of it', war.log.length === 1 && /To war/i.test(war.log[0]), JSON.stringify(war.log));

    const named = await p.evaluate(async () => {
        // the event names Afghanistan's capital as it stands — here, a court moved to Kandahar
        __clearModal();
        const keep = nationCapitals['🤖 Afghanistan']; nationCapitals['🤖 Afghanistan'] = 'Kandahar';
        firePersiaWarCard(3, '🤖 Afghanistan');
        const title = document.getElementById('ev-title').innerText;
        const before = window.__emitted.length;
        document.getElementById('ev-choice-1').click();       // Stand Down
        const out = window.__emitted.slice(before);
        nationCapitals['🤖 Afghanistan'] = keep;
        return { title, decl: out.filter(e => e[0] === 'declareWar').length, log: out.filter(e => e[0] === 'nationalEvent').map(e => e[1].choiceLabel) };
    });
    ok('the title follows the capital (The Tyrant of Kandahar)', /TYRANT OF KANDAHAR/i.test(named.title), named.title);
    ok('Stand Down: no war at all', named.decl === 0 && /stands down/i.test(named.log.join()), JSON.stringify(named));

    const noBorder = await p.evaluate(async () => {
        const f = mySelectedFaction; __clearModal();
        persiaTurns = {};
        const realB = getBorderingNations; getBorderingNations = () => [];
        for (let i = 0; i < 3; i++) maybeTriggerPersia(f);
        await new Promise(r => setTimeout(r, 1200));
        getBorderingNations = realB;
        return { shown: document.getElementById('event-modal').classList.contains('visible'), turns: persiaTurns[f] };
    });
    ok('no border with Afghanistan on turn 3: no event', !noBorder.shown && noBorder.turns === 3, JSON.stringify(noBorder));

    console.log('\n\x1b[1m— turn 6: Across the Strait —\x1b[0m');
    const t6 = await p.evaluate(async () => {
        const f = mySelectedFaction; __clearModal();
        persiaTurns[f] = 5; persiaWon = { afghan: true };
        const realB = getBorderingNations; getBorderingNations = () => ['🤖 Oman'];
        maybeTriggerPersia(f);
        await new Promise(r => setTimeout(r, 1300));
        const title = document.getElementById('ev-title').innerText, text = document.getElementById('ev-text').innerText, c0 = document.getElementById('ev-choice-0').innerText;
        const real = buildWarPayload;
        buildWarPayload = (...a) => { const pl = real(...a); pl.attackerWon = true; pl.provinceDelta = 2; return pl; };
        const before = window.__emitted.length;
        document.getElementById('ev-choice-0').click();
        buildWarPayload = real; getBorderingNations = realB;
        const decl = window.__emitted.slice(before).filter(e => e[0] === 'declareWar').map(e => e[1]);
        try { closeBattleOverlay(true); } catch (e) {}
        warClaims = null; try { updateWarTakingsBar(); } catch (e) {}
        return { title, text, c0, n: decl.length, target: decl[0] && decl[0].defender, delta: decl[0] && decl[0].provinceDelta, won: !!persiaWon.oman };
    });
    ok('Across the Strait, naming Muscat', /ACROSS THE STRAIT/i.test(t6.title) && /Muscat/.test(t6.text) && /Muscat/.test(t6.c0), JSON.stringify(t6));
    ok('To War!: war on Oman, twice the land', t6.n === 1 && t6.target === '🤖 Oman' && t6.delta === 4 && t6.won, JSON.stringify(t6));

    console.log('\n\x1b[1m— both won: A World to Conquer —\x1b[0m');
    const conquer = await p.evaluate(async () => {
        const f = mySelectedFaction; __clearModal();
        const before = window.__emitted.length;
        maybeTriggerPersia(f);                           // the next Persian turn
        const ev = window.__emitted.slice(before).filter(e => e[0] === 'nationalEvent' && e[1].persiaConquer);
        await new Promise(r => setTimeout(r, 1300));
        const t = traitEffects(f);
        return { ev: ev.length, name: displayNameOverrides[f], off: t.offenseMult, def: t.defenseMult, city: t.cityPower, done: persiaDone,
                 card: document.getElementById('ev-title').innerText, elevated: ELEVATED_NAMES['Afsharid Persia'] };
    });
    ok('Persia becomes Afsharid Persia', conquer.ev === 1 && conquer.name === 'Afsharid Persia' && conquer.done, JSON.stringify(conquer));
    ok('+30% offence, +15% defence, cities still 4', Math.abs(conquer.off - 1.3) < 1e-9 && Math.abs(conquer.def - 1.15) < 1e-9 && conquer.city === 4, JSON.stringify(conquer));
    ok('with its card, and room to grow into the Afsharid Empire', /WORLD TO CONQUER/i.test(conquer.card) && conquer.elevated === 'Afsharid Empire', JSON.stringify(conquer));
    const half = await p.evaluate(() => {
        // one war won and one stood down: no new dynasty
        const f = mySelectedFaction; __clearModal();
        delete displayNameOverrides[f]; persiaDone = false; persiaWon = { afghan: true }; persiaTurns[f] = 9;
        const before = window.__emitted.length;
        maybeTriggerPersia(f);
        return window.__emitted.slice(before).filter(e => e[0] === 'nationalEvent' && e[1].persiaConquer).length;
    });
    ok('only one war won: no Afsharid Persia', half === 0, String(half));

    console.log('\n\x1b[1m— turn 9: the Georgian Conquest —\x1b[0m');
    const t9 = await p.evaluate(async () => {
        const f = mySelectedFaction; __clearModal();
        persiaDone = true; persiaWon = { afghan: true, oman: true }; persiaTurns[f] = 8;   // already Afsharid
        const realB = getBorderingNations; getBorderingNations = () => ['🤖 Georgia'];
        const before0 = window.__emitted.length;
        maybeTriggerPersia(f);
        await new Promise(r => setTimeout(r, 1300));
        const again = window.__emitted.slice(before0).filter(e => e[0] === 'nationalEvent' && e[1].persiaConquer).length;
        const title = document.getElementById('ev-title').innerText, text = document.getElementById('ev-text').innerText,
              c0 = document.getElementById('ev-choice-0').innerText, c1 = document.getElementById('ev-choice-1').innerText,
              art = document.getElementById('ev-art').getAttribute('src');
        const real = buildWarPayload;
        buildWarPayload = (...a) => { const pl = real(...a); pl.attackerWon = true; pl.provinceDelta = 2; return pl; };
        const before = window.__emitted.length;
        document.getElementById('ev-choice-0').click();
        buildWarPayload = real; getBorderingNations = realB;
        const decl = window.__emitted.slice(before).filter(e => e[0] === 'declareWar').map(e => e[1]);
        try { closeBattleOverlay(true); } catch (e) {}
        warClaims = null; try { updateWarTakingsBar(); } catch (e) {}
        return { again, title, text, c0, c1, art, n: decl.length, target: decl[0] && decl[0].defender, delta: decl[0] && decl[0].provinceDelta };
    });
    ok('on turn 9, after Afsharid Persia: The Georgian Conquest, naming Tbilisi', /GEORGIAN CONQUEST/i.test(t9.title) && /Tbilisi/.test(t9.text) && /Tbilisi/.test(t9.c0) && t9.art === 'art/georgianconquest.jpg' && t9.again === 0, JSON.stringify(t9));
    ok('standing down costs no dynasty here', /Georgia keeps its crown/.test(t9.c1), t9.c1);
    ok('To War!: war on Georgia, twice the land', t9.n === 1 && t9.target === '🤖 Georgia' && t9.delta === 4, JSON.stringify(t9));
    const arts = await p.evaluate(() => [PERSIA_WARS[3].art, PERSIA_WARS[6].art]);
    ok('the Tyrant and the Strait have their paintings', JSON.stringify(arts) === '["art/despotofkabul.jpg","art/acrossthestrait.jpg"]', JSON.stringify(arts));

    console.log('\n\x1b[1m— the machine goes to war too —\x1b[0m');
    const machine = await p.evaluate(async () => {
        const ai = '🤖 Persia';
        persiaDone = false; persiaWon = {}; persiaTurns = { [ai]: 2 }; persiaPending = {};
        const realB = getBorderingNationsFor; getBorderingNationsFor = () => ['🤖 Afghanistan'];
        const realIs = isPersia; isPersia = x => x === ai;
        const realOdds = computeWinChance, realPause = aiPause;
        computeWinChance = () => 60; aiPause = () => Promise.resolve();
        maybeTriggerPersia(ai);
        const pending = persiaPending[ai];
        const realBuild = buildWarPayload;
        buildWarPayload = (...a) => { const pl = realBuild(...a); pl.attackerWon = true; pl.provinceDelta = 2; return pl; };
        const before = window.__emitted.length;
        await aiAnswerPersiaWar(ai);
        buildWarPayload = realBuild;
        const decl = window.__emitted.slice(before).filter(e => e[0] === 'declareWar').map(e => e[1]);
        computeWinChance = realOdds; aiPause = realPause; getBorderingNationsFor = realB; isPersia = realIs;
        try { closeBattleOverlay(true); } catch (e) {}
        return { pending, decl: decl.length, delta: decl[0] && decl[0].provinceDelta, won: !!persiaWon.afghan, left: persiaPending[ai] };
    });
    ok('a machine Persia, on its third turn, goes to war for double', machine.pending && machine.pending.target === '🤖 Afghanistan' && machine.decl === 1 && machine.delta === 4 && machine.won && !machine.left, JSON.stringify(machine));

    ok('no page errors through the whole run', errs.length === 0, errs.slice(0, 3).join(' / '));
    console.log(`\n\x1b[1m${pass} passed, ${fail} failed\x1b[0m`);
    await b.close();
    process.exit(fail ? 1 : 0);
})().catch(e => { console.error('BLEW UP', e); process.exit(2); });
