// 🐎 THE WAR ON THE STEPPES — Russia, the Timurids and the Dzungars contest
// Siberia and Central Asia from the third round, A Land Divided for the north:
// claims for 3 saved advances inside the steppe, their own war-chest cards, and
// whoever holds three quarters proclaims DOMINANCE OF THE STEPPES for a prize of
// its own (Cossack Culture · A World to Conquer · Reclaim Mongol Glory).
// The real steppe is recorded in-game; this test paints a stand-in zone.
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
            { id: 'ai_1', name: '🤖 Chagatai Horde', isHost: false, isAI: true, nation: { name: 'Chagatai Horde', color: '#2e86c1', capital: 'Samarkand', flag: '🐎' } },
            { id: 'ai_2', name: '🤖 Dzungar Horde', isHost: false, isAI: true, nation: { name: 'Dzungar Horde', color: '#91d0ed', capital: 'Karakorum', flag: '🏹' } },
            { id: 'ai_3', name: '🤖 Qing Dynasty', isHost: false, isAI: true, nation: { name: 'Qing Dynasty', color: '#f1c40f', capital: 'Beijing', flag: '🐉' } }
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
        window.__owned = f => Object.keys(localClaimedProvinces).filter(r => localClaimedProvinces[r].owner === f && !tinyProvinces.has(r)).sort();
        window.__clearModal = () => { pendingEventChoices = null; eventModalQueue.length = 0; document.getElementById('event-modal').classList.remove('visible'); };
        window.__reg = name => (cityData.find(c => c.name === name) || {}).regionId;
    });
    await p.waitForTimeout(3200);

    console.log('\n\x1b[1m— the chart: the Dzungars, Timur on turn two, the Recorder back —\x1b[0m');
    const chart = await p.evaluate(() => ({
        presets: theaterPresets['Asia'].normal.map(n => n.name), rec: document.getElementById('btn-recorder') && getComputedStyle(document.getElementById('btn-recorder')).display,
        picker: Object.keys(FORMABLE_REQUIREMENTS).includes('Dominance of the Steppes'), zoneSize: FORMABLE_REQUIREMENTS['Dominance of the Steppes'].length, zoneMissing: FORMABLE_REQUIREMENTS['Dominance of the Steppes'].filter(r => !document.getElementById(r)),
        banner: flagSrcOf('🤖 Dzungar Horde'),
        dzCap: capitalRecommendationFor('Dzungar Horde'), elev: ELEVATED_NAMES['Dzungar Horde'], names: (CITY_NAMES['Dzungar Horde'] || []).length,
        ghulja: (() => { const c = cityData.find(x => x.name === 'Ghulja'); return c ? { rid: c.regionId, prov: PROVINCE_NAMES && PROVINCE_NAMES[c.regionId] } : null; })(),
        newCities: ['Ghulja', 'Perm', 'Omsk'].filter(n => cityData.some(c => c.name === n)) }));
    ok('the Dzungar Horde rides where the Mongols were; the Mongols are gone from Asia', chart.presets.includes('Dzungar Horde') && !chart.presets.includes('Mongol Horde') && chart.presets.length === 18, JSON.stringify(chart.presets));
    ok('…from Ghulja on the Ili (in Dzungaria), growing into the Dzungar Khanate, with its own cities', chart.dzCap === 'Ghulja' && chart.ghulja && chart.ghulja.rid === 'region-260' && chart.elev === 'Dzungar Khanate' && chart.names >= 20, JSON.stringify([chart.dzCap, chart.ghulja, chart.elev]));
    ok('Ghulja, Perm and Omsk stand on the chart', chart.newCities.length === 3, JSON.stringify(chart.newCities));
    ok('the Recorder is back; the recorded steppe (29, folded to 28 leaders) is on the chart', chart.rec !== 'none' && chart.picker && chart.zoneSize === 28 && chart.zoneMissing.length === 0, JSON.stringify([chart.rec, chart.zoneSize, chart.zoneMissing]));
    ok('the Dzungars fly their flame-tailed pennant', /dzungarbanner\.png$/.test(chart.banner), String(chart.banner));
    const timur = await p.evaluate(() => {
        const ch = '🤖 Chagatai Horde';
        maybeTriggerTimurRise(ch); const one = displayNameOverrides[ch] || null;
        maybeTriggerTimurRise(ch); return { one, two: displayNameOverrides[ch] || null };
    });
    ok('Timur rises on the Horde\'s second turn', timur.one === null && timur.two === 'Timurid Horde', JSON.stringify(timur));

    console.log('\n\x1b[1m— Russia in Asia: ostrogs from turn one, the Expansion into the Steppes on turn two —\x1b[0m');
    const rus = await p.evaluate(async () => {
        const me = mySelectedFaction, tim = '🤖 Chagatai Horde', qing = '🤖 Qing Dynasty';
        const d = nationDestinyOf(me), t0 = traitEffects(me);
        const seen = new Set(); isMyTurn = true;
        for (let i = 0; i < 300; i++) { availableConquests = 0; rollDice(); seen.add(availableConquests); }
        const realPower = getNationPower; getNationPower = () => 40;   // level powers, so the matchup alone moves the odds
        const odds = () => ({ tim: computeWinChance(me, tim), qing: computeWinChance(me, qing), timOnMe: computeWinChance(tim, me) });
        const before = odds();
        __clearModal();
        russiaSteppeTurns = 0;   // (the opening turn of the test already counted one)
        maybeTriggerRussiaSteppe(me); const one = !!(permanentBuffs[me] && permanentBuffs[me].vsHordes);
        maybeTriggerRussiaSteppe(me); await new Promise(r => setTimeout(r, 1700));
        const after = odds(); getNationPower = realPower;
        const card = document.getElementById('ev-title').innerText; __clearModal();
        return { title: d.title, dice: t0.diceSet, rolls: Array.from(seen).sort(), off: t0.offenseMult, one, vs: permanentBuffs[me] && permanentBuffs[me].vsHordes, before, after, card,
                 europe: (() => { const keep = currentActiveTheater; currentActiveTheater = 'Europe'; const e = nationDestinyOf(me).title; currentActiveTheater = keep; return e; })() };
    });
    ok('Russia starts with ordinary dice and no strength bonus — Ostrogs of the Frontier is a promise, not a buff', !rus.dice && JSON.stringify(rus.rolls) === '[1,2,3,4]' && /Ostrogs/.test(rus.title) && !rus.off, JSON.stringify([rus.title, rus.dice, rus.rolls, rus.off]));
    ok('…and in Europe it still Looks to the West', /Looking to the West/.test(rus.europe || ''), rus.europe);
    ok('the Expansion comes on Russia\'s second turn, with its card', rus.one === false && rus.vs === 1.25 && /EXPANSION INTO THE STEPPES/i.test(rus.card), JSON.stringify([rus.one, rus.vs, rus.card]));
    ok('+25% against the hordes, attacking and defending — and nothing against the Qing',
        rus.after.tim > rus.before.tim && rus.after.timOnMe < rus.before.timOnMe && rus.after.qing === rus.before.qing && rus.after.tim === Math.min(100, Math.floor(rus.before.tim * 1.25)), JSON.stringify([rus.before, rus.after]));

    console.log('\n\x1b[1m— a stand-in steppe for the test, and no war without one —\x1b[0m');
    const setup = await p.evaluate(() => {
        const me = mySelectedFaction, tim = '🤖 Chagatai Horde', dz = '🤖 Dzungar Horde', qing = '🤖 Qing Dynasty';
        // nothing opens on an empty zone
        const realZone = FORMABLE_REQUIREMENTS['Dominance of the Steppes'];
        FORMABLE_REQUIREMENTS['Dominance of the Steppes'] = [];
        maybeTriggerSteppeWar(3); const noZone = !steppeWar && !steppeWarDone;
        window.__realZone = realZone;
        const bfs = (start, n, taken) => { const out = [start], seen = new Set([start, ...taken]); for (let i = 0; i < out.length && out.length < n; i++) (adjacencyMap[out[i]] || []).forEach(x => { if (out.length < n && !seen.has(x) && !tinyProvinces.has(x) && !mergedLeaderOf[x]) { seen.add(x); out.push(x); } }); return out; };
        const ru = bfs(__reg('Chelyabinsk'), 8, []);
        const ti = bfs(__reg('Samarkand'), 8, ru);
        const dzl = bfs(__reg('Ghulja'), 8, ru.concat(ti));
        const zone = ru.concat(ti, dzl);
        FORMABLE_REQUIREMENTS['Dominance of the Steppes'] = zone.slice();
        __paint(me, '#2b9106', ru.concat([__reg('Kazan')].filter(Boolean)));
        __paint(tim, '#2e86c1', ti); __paint(dz, '#91d0ed', dzl);
        __paint(qing, '#f1c40f', bfs(__reg('Beijing'), 4, zone));
        return { noZone, zone: zone.length, prog: formableProgress(me, 'Dominance of the Steppes') };
    });
    ok('without a recorded steppe the war never opens', setup.noZone);
    ok('a stand-in steppe of 24: 16 (two thirds) proclaim it', setup.zone === 24 && setup.prog.needed === 16 && setup.prog.held === 8, JSON.stringify(setup));

    console.log('\n\x1b[1m— the third round: the war opens —\x1b[0m');
    const open = await p.evaluate(async () => {
        __clearModal();
        maybeTriggerSteppeWar(2); const early = !!steppeWar;
        maybeTriggerSteppeWar(3);
        await new Promise(r => setTimeout(r, 400));
        const card = document.getElementById('ev-title').innerText, shown = document.getElementById('event-modal').classList.contains('visible'), art = document.getElementById('ev-art').getAttribute('src');
        document.getElementById('ev-choice-0').click();
        await new Promise(r => setTimeout(r, 500));
        const ov = document.getElementById('divided-overlay');
        const out = { early, on: !!steppeWar, card, shown, art, rider: !!document.querySelector('#steppe-banner-wrapper svg.steppe-rider'), ribbon: document.getElementById('steppe-banner-wrapper').classList.contains('active'),
                      screen: ov.classList.contains('active') && ov.classList.contains('steppe'), title: document.getElementById('divided-title').innerText,
                      divided: !!landDivided, indianRibbon: document.getElementById('divided-banner-wrapper').classList.contains('active') };
        closeDividedScreen(true);
        return out;
    });
    ok('not on round two; on round three the war opens with a card', !open.early && open.on && open.shown && /WAR ON THE STEPPES/i.test(open.card), JSON.stringify(open));
    ok('…under its own painting, and the ribbon carries the rider', open.art === 'art/waronthesteppes.jpg' && open.rider, JSON.stringify([open.art, open.rider]));
    ok('a steel-blue ribbon for the steppe crowns, and the table opens from the card', open.ribbon && open.screen && /War on the Steppes/.test(open.title), JSON.stringify(open));
    ok('India\'s ribbon is not Russia\'s', !open.indianRibbon);

    console.log('\n\x1b[1m— the claims —\x1b[0m');
    const claims = await p.evaluate(() => {
        const me = mySelectedFaction;
        const realB = getBorderingNations;
        getBorderingNations = () => ['🤖 Chagatai Horde', '🤖 Dzungar Horde', '🤖 Qing Dynasty'];
        const targets = steppeClaimTargets(me);
        isMyTurn = true; savedConquests = 5; claimPressedAt = {}; warClaims = null;
        const can = canPressSteppeClaimNow(), auto = canPressClaimNow();
        openSteppeScreen();
        pickDividedState('🤖 Qing Dynasty'); const qingRefused = dividedPick !== '🤖 Qing Dynasty', why = document.getElementById('divided-status').innerText;
        pickDividedState('🤖 Chagatai Horde');
        const btn = document.getElementById('btn-press-claim');
        const out = { targets, can, auto, qingRefused, why, pick: dividedPick, btn: btn.innerText, ready: !btn.disabled, prog: document.getElementById('divided-progress').innerText };
        getBorderingNations = realB;
        return out;
    });
    ok('claims fall on the Timurids and the Dzungars — not on a Qing that holds no steppe', claims.targets.includes('🤖 Chagatai Horde') && claims.targets.includes('🤖 Dzungar Horde') && !claims.targets.includes('🤖 Qing Dynasty') && claims.qingRefused, JSON.stringify(claims));
    const interloper = await p.evaluate(() => {
        const me = mySelectedFaction, qing = '🤖 Qing Dynasty';
        const zone = steppeZoneIds();
        const taken = zone.filter(r => localClaimedProvinces[r] && localClaimedProvinces[r].owner === '🤖 Dzungar Horde').slice(0, 2);
        __paint(qing, '#f1c40f', taken);                                      // the Qing overstep into the steppe
        const realB = getBorderingNations; getBorderingNations = () => ['🤖 Chagatai Horde', '🤖 Dzungar Horde', qing];
        const t = steppeClaimTargets(me);
        __paint('🤖 Dzungar Horde', '#91d0ed', taken);                        // and give it back for the rest of the test
        const after = steppeClaimTargets(me);
        getBorderingNations = realB;
        return { over: t.includes(qing), back: !after.includes(qing) };
    });
    ok('…but a Qing that oversteps into the steppe can be claimed on, until it leaves', interloper.over && interloper.back, JSON.stringify(interloper));
    ok('3 saved advances to press; Auto-Bank stands aside', /3 saved advances/.test(claims.btn) && claims.ready && claims.can && claims.auto, JSON.stringify(claims));
    ok('the table counts toward Dominance of the Steppes and names the prize', /16/.test(claims.prog) && /Cossack Culture/.test(claims.prog), claims.prog);
    const yieldRes = await p.evaluate(async () => {
        const me = mySelectedFaction, tim = '🤖 Chagatai Horde';
        const realB = getBorderingNations; getBorderingNations = () => [tim];
        const realA = aiAcceptsClaim; aiAcceptsClaim = () => true;
        const zone = new Set(steppeZoneIds());
        const before = __owned(tim).length, mineBefore = __owned(me).length;
        pressMySteppeClaim();
        await new Promise(r => setTimeout(r, 2200));
        aiAcceptsClaim = realA; getBorderingNations = realB;
        const gained = __owned(me).filter(r => zone.has(r)).length - 8;
        return { lost: before - __owned(tim).length, gained, saved: savedConquests, log: /presses its claims/.test(document.getElementById('event-log-body').innerText) };
    });
    ok('the Timurids yield 2–3 steppe provinces', yieldRes.lost >= 2 && yieldRes.lost <= 3 && yieldRes.gained === yieldRes.lost && yieldRes.saved === 2 && yieldRes.log, JSON.stringify(yieldRes));
    const prelude = await p.evaluate(() => {
        showClaimPrelude({ aggressor: mySelectedFaction, defender: '🤖 Chagatai Horde' }, () => {});
        const steppeArt = document.getElementById('claim-prelude-img').getAttribute('src');
        document.getElementById('claim-prelude').classList.remove('active', 'fly');
        return { steppeArt };
    });
    ok('a refused steppe claim swoops down under the steppe painting', prelude.steppeArt === 'art/prepareforwarsteppes.jpg', String(prelude.steppeArt));
    const cards = await p.evaluate(() => {
        const mine = buildEventDeck(buildEventCtx(mySelectedFaction)).filter(c => /^stp_/.test(c.id));
        const qing = buildEventDeck(buildEventCtx('🤖 Qing Dynasty')).filter(c => /^stp_/.test(c.id));
        let draws = 0; const d = buildEventDeck(buildEventCtx(mySelectedFaction));
        for (let i = 0; i < 300; i++) if (/^stp_/.test(drawEventCard(d).id)) draws++;
        return { mine: mine.map(c => c.title), qing: qing.length, share: draws / 300, allUp: mine.every(c => c.choices.every(ch => (ch.fx.advances || 0) > 0)) };
    });
    ok('the steppe crowns draw four war-chest cards of their own; the Qing none', cards.mine.length === 4 && cards.qing === 0 && cards.allUp && cards.share > 0.5, JSON.stringify(cards));
    const machine = await p.evaluate(async () => {
        const dz = '🤖 Dzungar Horde';
        const realB = getBorderingNationsFor; getBorderingNationsFor = () => ['🤖 Chagatai Horde', '🤖 Qing Dynasty'];
        const realOdds = computeWinChance, realPause = aiPause, realA = aiAcceptsClaim;
        computeWinChance = () => 70; aiPause = () => Promise.resolve(); aiAcceptsClaim = () => true;
        aiSavedConquests[dz] = 4; claimPressedAt = {};
        const before = __owned('🤖 Chagatai Horde').length;
        await aiMaybePressSteppeClaim(dz);
        computeWinChance = realOdds; aiPause = realPause; aiAcceptsClaim = realA; getBorderingNationsFor = realB;
        return { lost: before - __owned('🤖 Chagatai Horde').length, saved: aiSavedConquests[dz] };
    });
    ok('a machine Dzungar presses its claim on the Timurids', machine.lost >= 2 && machine.saved === 1, JSON.stringify(machine));

    console.log('\n\x1b[1m— three quarters: Cossack Culture —\x1b[0m');
    const win = await p.evaluate(async () => {
        const me = mySelectedFaction;
        const req = FORMABLE_REQUIREMENTS['Dominance of the Steppes'];
        __paint(me, '#2b9106', req.slice(0, 16));
        checkFormableBanner();
        const banner = myFormableReady, cands = formableCandidatesFor(me).map(c => c.title + ' ' + c.prog.held + '/' + c.prog.needed);
        __clearModal();
        const colourBefore = getFactionColor(me), nameBefore = displayNameOverrides[me] || null;
        proclaimSteppe();
        await new Promise(r => setTimeout(r, 1000));
        const t = traitEffects(me);
        const realPower = getNationPower; getNationPower = f => f === me ? 150 : realPower(f);
        const big = displayTitleOf(me); getNationPower = realPower;
        return { banner, cands, off: t.offenseMult, dice: t.diceSet, city: cityCostOf(me), name: displayNameOverrides[me] || null, nameBefore, colour: getFactionColor(me), colourBefore,
                 big, flag: flagSrcOf(me), label: extractFlagAndName(me).name, city1: pickFoundedCityName(me), ruCity: CITY_NAMES['Russia'].includes(pickFoundedCityName(me)),
                 on: !!steppeWar, done: steppeWarDone, formed: formedTitles['Dominance of the Steppes'], card: document.getElementById('ev-title').innerText,
                 ribbon: document.getElementById('steppe-banner-wrapper').classList.contains('active'), rows: (permanentBuffs[me].rows || []).map(r => r.label) };
    });
    ok('at 16 of 24 the proclamation banner rises', win.banner === 'Dominance of the Steppes', JSON.stringify([win.banner, win.cands]));
    ok('Cossack Culture: +20% offence, rolls 3·4·5·6, cities cost 5', Math.abs(win.off - 1.2) < 1e-9 && JSON.stringify(win.dice) === '[3,4,5,6]' && win.city === 5, JSON.stringify(win));
    const mass = await p.evaluate(() => {
        const me = mySelectedFaction, before = foundedCityCounts[me] || 0, cities0 = cityData.length;
        savedConquests = 23; updateSavedConquestsUI();
        const label = document.getElementById('btn-mass-city').innerText, enabled = !document.getElementById('btn-mass-city').disabled;
        const confirmBefore = document.getElementById('game-confirm-modal') ? document.getElementById('game-confirm-modal').className : '';
        massBuildCities();
        const confirmAfter = document.getElementById('game-confirm-modal') ? document.getElementById('game-confirm-modal').className : '';
        const mine = cityData.slice(cities0).filter(c => c.founded && localClaimedProvinces[c.regionId] && localClaimedProvinces[c.regionId].owner === me);
        const p0 = getNationPower(me);
        return { label, enabled, founded: (foundedCityCounts[me] || 0) - before, named: mine.map(c => c.name), left: savedConquests, ru: mine.every(c => CITY_NAMES['Russia'].includes(c.name)), confirmBefore, confirmAfter,
                 power: foundedCityPowerOf(me), others: foundedCityPowerOf('🤖 Qing Dynasty'), cap: cityCapOf(me), capOthers: cityCapOf('🤖 Qing Dynasty'), names: CITY_NAMES['Russia'].length };
    });
    ok('Mass Found Cities: 23 advances at 5 a city → four cities at once, Russian names, no confirmation', mass.enabled && /\(4\)/.test(mass.label) && mass.founded === 4 && mass.left === 3 && mass.ru && mass.confirmBefore === mass.confirmAfter, JSON.stringify(mass));
    ok('a Russian ostrog counts 5 power (others\' founded cities 4), and Russia may found 50 of them (others 10) — with names to spare', mass.power === 5 && mass.others === 4 && mass.cap === 50 && mass.capOthers === 10 && mass.names >= 60, JSON.stringify([mass.power, mass.others, mass.cap, mass.capOthers, mass.names]));
    ok('Russia is SUBLIME RUSSIA now — same colour, the imperial tricolor, Russian city names', win.nameBefore === null && win.name === 'Sublime Russia' && win.label === 'Sublime Russia' && win.colour === win.colourBefore && win.flag === 'art/russianflag.jpg' && win.ruCity, JSON.stringify([win.name, win.label, win.colour, win.flag, win.city1]));
    ok('…and the Sublime Russian Empire at a hundred power', win.big === 'Sublime Russian Empire', win.big);
    ok('the war ends, the ribbon comes down, the card is Cossack Culture', !win.on && win.done && win.formed === '🦅 Russia' && !win.ribbon && /COSSACK CULTURE/i.test(win.card), JSON.stringify(win));

    console.log('\n\x1b[1m— the other prizes —\x1b[0m');
    const others = await p.evaluate(() => {
        const tim = '🤖 Chagatai Horde', dz = '🤖 Dzungar Horde', qing = '🤖 Qing Dynasty';
        const timBefore = traitEffects(tim).offenseMult || 1;   // Timur's own +25% stays underneath
        const timThresholdBefore = aiWarThreshold ? aiWarThreshold(tim) : null;
        applySteppeDominance(tim); applySteppeDominance(dz);
        const tt = traitEffects(tim), dt = traitEffects(dz);
        const realPower = getNationPower; getNationPower = () => 150;
        const wasDead = eliminatedNations.has(tim); eliminatedNations.delete(tim);   // (the test's Timurids were eaten earlier — the title is the point here)
        const bigTim = displayTitleOf(tim), bigDz = displayTitleOf(dz); getNationPower = realPower; if (wasDead) eliminatedNations.add(tim);
        const names = { tim: displayNameOverrides[tim], dz: displayNameOverrides[dz], bigTim, bigDz, timFlag: flagSrcOf(tim), dzFlag: flagSrcOf(dz),
                        timDestiny: nationDestinyOf(tim).title, timThreshold: aiWarThreshold ? aiWarThreshold(tim) : null, timThresholdBefore };
        // a Dzungar war on the Qing, and on the Timurids
        const real = computeBattle; computeBattle = () => ({ attackerWon: true, outcomeId: 7 });
        const realDelta = scaledWarDelta; scaledWarDelta = () => 3;
        const vsQing = buildWarPayload(dz, '#91d0ed', qing, {}, pickBattleCity(qing)).provinceDelta;
        const vsTim = buildWarPayload(dz, '#91d0ed', tim, {}, pickBattleCity(tim)).provinceDelta;
        const timWar = buildWarPayload(tim, '#2e86c1', qing, {}, pickBattleCity(qing)).provinceDelta;
        computeBattle = real; scaledWarDelta = realDelta;
        return { timBefore, timOff: tt.offenseMult, timSpoils: tt.warSpoilsMult, dzOff: dt.offenseMult, vsQing, vsTim, timWar, names };
    });
    ok('the Timurids become the GREAT TIMURID HORDE (Great Timurid Empire at a hundred), under Timur\'s banner and destiny', others.names.tim === 'Great Timurid Horde' && others.names.bigTim === 'Great Timurid Empire' && others.names.timFlag === 'art/timuridflag.jpg' && /Rise of Timur/.test(others.names.timDestiny || '') && others.names.timThreshold === others.names.timThresholdBefore, JSON.stringify(others.names));
    ok('the Dzungars become the RESTORED MONGOL HORDE (Restored Mongol Empire at a hundred), under the old Mongol banner', others.names.dz === 'Restored Mongol Horde' && others.names.bigDz === 'Restored Mongol Empire' && others.names.dzFlag === 'art/mongolhordeflag.jpg', JSON.stringify(others.names));
    ok('A World to Conquer: the Timurids +15% (on Timur\'s +25%) and 1.2x spoils (3 → 4)', Math.abs(others.timOff - others.timBefore * 1.15) < 1e-9 && Math.abs(others.timBefore - 1.25) < 1e-9 && others.timSpoils === 1.2 && others.timWar === 4, JSON.stringify(others));
    ok('Reclaim Mongol Glory: the Dzungars +20%, and twice the land from the Qing alone (3 → 6, 3 → 3)', Math.abs(others.dzOff - 1.2) < 1e-9 && others.vsQing === 6 && others.vsTim === 3, JSON.stringify(others));

    ok('no page errors through the whole run', errs.length === 0, errs.slice(0, 3).join(' / '));
    console.log(`\n\x1b[1m${pass} passed, ${fail} failed\x1b[0m`);
    await b.close();
    process.exit(fail ? 1 : 0);
})().catch(e => { console.error('BLEW UP', e); process.exit(2); });
