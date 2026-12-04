// ⛩️ JAPAN — Asia's Britain. The Japanese Shogunate opens behind Sakoku
// (+15% defence); on its 4th turn a warning, on its 6th the revolution: the
// Reformed Shogunate (+10%/+10%) or Meiji Japan, which enters IMPERIAL
// AMBITIONS — a blue-water navy, and colonial wars on any nation for 5 saved
// advances, 1.5× the spoils, never touching the truce clock.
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

    console.log('\n\x1b[1m— the Japanese Shogunate —\x1b[0m');
    const lobby = await p.evaluate(() => {
        populateTheaterDashboard('Asia');
        const preset = (theaterPresets['Asia'].normal || []).find(n => /Japan/.test(n.name));
        const grid = Array.from(document.querySelectorAll('#grid-normal button')).map(b => b.innerText.trim());
        return { preset, grid: grid.filter(t => /Japan/.test(t)), cap: capitalRecommendationFor('Japanese Shogunate') };
    });
    ok('Japan opens as the Japanese Shogunate, in #479e7e, from Kyoto', lobby.preset && lobby.preset.name === 'Japanese Shogunate' && lobby.preset.color === '#479e7e' && lobby.cap === 'Kyoto', JSON.stringify(lobby));
    ok('…and the board says so', lobby.grid.length === 1 && /Japanese Shogunate/.test(lobby.grid[0]), JSON.stringify(lobby.grid));

    await p.evaluate(() => {
        document.getElementById('game-screen').classList.remove('hidden');
        selectPresetNation('Japanese Shogunate', '#479e7e', '🇯🇵');
        mySelectedCapital = 'Kyoto';
        initializeTheaterMap('Asia', [
            { id: 'seat_1', name: 'Me', isHost: true, isAI: false, nation: { name: 'Japanese Shogunate', color: '#479e7e', capital: 'Kyoto', flag: '🇯🇵' } },
            { id: 'ai_1', name: '🤖 Persia', isHost: false, isAI: true, nation: { name: 'Persia', color: '#1e8449', capital: 'Isfahan', flag: '🦁' } },
            { id: 'ai_2', name: '🤖 Majapahit', isHost: false, isAI: true, nation: { name: 'Majapahit', color: '#a93226', capital: 'Jakarta', flag: '🌺' } },
            { id: 'ai_3', name: '🤖 Japanese Shogunate', isHost: false, isAI: true, nation: { name: 'Japanese Shogunate', color: '#3c8a6c', capital: 'Edo', flag: '🇯🇵' } }
        ], 'seat_1', false);
        amIHost = true;
        window.__paint = (f, c, list) => list.forEach(rid => {
            if (!document.getElementById(rid)) return;
            localClaimedProvinces[rid] = { owner: f, color: c };
            applyProvinceToNation(rid, c, f);
            if (f === mySelectedFaction && !myOwnedProvinces.includes(rid)) myOwnedProvinces.push(rid);
        });
        window.__owned = f => Object.keys(localClaimedProvinces).filter(r => localClaimedProvinces[r].owner === f).sort();
        window.__clearModal = () => { pendingEventChoices = null; eventModalQueue.length = 0; document.getElementById('event-modal').classList.remove('visible'); };
    });
    await p.waitForTimeout(3200);

    const start = await p.evaluate(() => {
        const me = mySelectedFaction, t = traitEffects(me), d = nationDestinyOf(me);
        return { me, def: t.defenseMult, title: d.title, art: d.art, colour: getFactionColor(me), flag: flagSrcOf(me), name: displayTitleOf(me) };
    });
    ok('Sakoku: A Closed Nation — +15% defence', Math.abs(start.def - 1.15) < 1e-9 && /Sakoku: A Closed Nation/.test(start.title), JSON.stringify(start));
    ok('under the Shogunate banner, not the Meiji one', /japaneseshogunateflag\.jpg$/.test(start.flag || '') && start.name === 'Japanese Shogunate', JSON.stringify(start));
    ok('Sakoku has its painting', start.art === 'art/sakoku.jpg', String(start.art));

    console.log('\n\x1b[1m— the warning, then the revolution —\x1b[0m');
    const clock = await p.evaluate(() => {
        const me = mySelectedFaction;
        __clearModal();
        __paint(me, mySelectedColor, ['region-106']);
        __paint('🤖 Japanese Shogunate', '#3c8a6c', ['region-92']);
        japanTurns = 0; japanRevolutionDone = false;
        const before = window.__emitted.length;
        const sent = () => window.__emitted.slice(before).filter(e => e[0] === 'nationalEvent' && e[1]).map(e => e[1]);
        for (let i = 0; i < 3; i++) maybeTriggerJapanRevolution(me);
        const quiet = sent().length;
        maybeTriggerJapanRevolution(me);   // the 4th
        const warn = sent().filter(o => o.japanWarning).length;
        return { quiet, warn };
    });
    await wait(1200);
    const warnCard = await p.evaluate(() => ({ title: document.getElementById('ev-title').innerText.trim(), text: document.getElementById('ev-text').innerText, art: document.getElementById('ev-art').getAttribute('src') }));
    ok('three quiet turns', clock.quiet === 0, JSON.stringify(clock));
    ok('on the fourth, the warning goes to the table', clock.warn === 1, JSON.stringify(clock));
    ok('…a short, plain card: Revolution Is Coming', /^revolution is coming$/i.test(warnCard.title) && warnCard.text.length < 160 && /revolutioniscoming\.jpg$/.test(warnCard.art), JSON.stringify(warnCard));
    const choice = await p.evaluate(() => {
        __clearModal();
        const me = mySelectedFaction;
        maybeTriggerJapanRevolution(me);   // 5th: nothing
        const fifth = !!pendingEventChoices;
        maybeTriggerJapanRevolution(me);   // 6th: the choice
        return { fifth, pending: pendingEventChoices && pendingEventChoices.japanChoice, title: document.getElementById('ev-title').innerText.trim(), art: document.getElementById('ev-art').getAttribute('src'),
                 c0: document.getElementById('ev-choice-0').innerText, c1: document.getElementById('ev-choice-1').innerText };
    });
    ok('on the sixth, the choice', !choice.fifth && choice.pending === start.me && /japanese revolution/i.test(choice.title) && /japaneserevolution\.jpg$/.test(choice.art), JSON.stringify(choice));
    ok('the Shogun or the Emperor', /Support the Shogun/.test(choice.c0) && /Reformed Shogunate/.test(choice.c0) && /Support the Emperor/.test(choice.c1) && /Meiji Japan/.test(choice.c1), JSON.stringify(choice));
    const meiji = await p.evaluate(() => {
        const before = window.__emitted.length;
        resolveEventChoice(1);
        const sent = window.__emitted.slice(before).filter(e => e[0] === 'nationalEvent' && e[1] && e[1].japanRevolution).map(e => e[1].japanRevolution);
        const me = mySelectedFaction;
        const real = getNationPower; getNationPower = () => 120;
        const elevated = displayTitleOf(me); getNationPower = real;
        updateDividedBanner();
        const ribbonText = document.querySelector('#imperial-banner-wrapper .imperial-banner-inner').innerText;
        return { ribbonText, sent, name: displayNameOverrides[me], colour: getFactionColor(me), flag: flagSrcOf(me), imperial: imperialRealm === me, elevated,
                 ribbon: document.getElementById('imperial-banner-wrapper').classList.contains('active'),
                 seal: !!document.querySelector('#imperial-banner-wrapper .imperial-seal'), off: traitEffects(me).offenseMult, def: traitEffects(me).defenseMult, sakoku: nationDestinyOf(me).title || null,
                 rows: (permanentBuffs[me] && permanentBuffs[me].rows || []).map(r => r.label) };
    });
    ok('the Emperor wins: Meiji Japan', JSON.stringify(meiji.sent) === '["meiji"]' && meiji.name === 'Meiji Japan', JSON.stringify(meiji));
    ok('Imperial Ambitions: +20% offence and +15% defence — and Sakoku is over', Math.abs(meiji.off - 1.2) < 1e-9 && Math.abs(meiji.def - 1.15) < 1e-9 && meiji.sakoku === null && meiji.rows.some(l => /Imperial Ambitions/.test(l)), JSON.stringify(meiji));
    ok('in the old Japanese colour, under the Meiji flag', meiji.colour.toLowerCase() === '#e9a9f5' && /meijijapanflag/.test(meiji.flag), JSON.stringify(meiji));
    ok('at a hundred power, the Empire of Japan', meiji.elevated === 'Empire of Japan', meiji.elevated);
    ok('The Rising Sun: the crimson ribbon with the chrysanthemum hangs', meiji.imperial && meiji.ribbon && meiji.seal && /THE RISING SUN/.test(meiji.ribbonText), JSON.stringify(meiji));
    await wait(1200);
    const mcard = await p.evaluate(() => ({ title: document.getElementById('ev-title').innerText.trim(), text: document.getElementById('ev-text').innerText, art: document.getElementById('ev-art').getAttribute('src') }));
    ok('the Meiji card explains it in plain words', /^meiji japan$/i.test(mcard.title) && /colonial war/.test(mcard.text) && /meijirestoration\.jpg$/.test(mcard.art), JSON.stringify(mcard));

    console.log('\n\x1b[1m— the other road: the Reformed Shogunate —\x1b[0m');
    const shog = await p.evaluate(() => {
        const ai = '🤖 Japanese Shogunate';
        applyNationalEvent(japanRevolutionPayload(ai, 'shogunate'));
        const t = traitEffects(ai);
        return { name: displayNameOverrides[ai], off: t.offenseMult, def: t.defenseMult, colour: getFactionColor(ai), imperial: hasImperialReach(ai), flag: flagSrcOf(ai) };
    });
    ok('the Reformed Shogunate: +10% offence, +10% defence (on top of Sakoku)', shog.name === 'Reformed Shogunate' && Math.abs(shog.off - 1.1) < 1e-9 && Math.abs(shog.def - 1.15 * 1.1) < 1e-9, JSON.stringify(shog));
    ok('…keeps its colour and its banner, and has no Rising Sun', shog.colour.toLowerCase() === '#3c8a6c' && !shog.imperial && /japaneseshogunateflag/.test(shog.flag), JSON.stringify(shog));
    const aiPick = await p.evaluate(() => {
        // a machine Shogunate chooses for itself on its sixth turn
        const f = '⛩️ Japanese Shogunate';
        nationCapitals[f] = 'Edo'; machineFactions.add(f);
        japanRevolutionDone = false; japanTurns = 0;
        const before = window.__emitted.length, keep = imperialRealm;
        for (let i = 0; i < 6; i++) maybeTriggerJapanRevolution(f);
        imperialRealm = keep;   // (the test's own Japan stays the Meiji crown)
        return window.__emitted.slice(before).filter(e => e[0] === 'nationalEvent' && e[1] && e[1].japanRevolution).map(e => e[1].japanRevolution);
    });
    ok('a machine Japan picks a side by itself', aiPick.length === 1 && /meiji|shogunate/.test(aiPick[0]), JSON.stringify(aiPick));

    console.log('\n\x1b[1m— the revolution is a civil war —\x1b[0m');
    const cw = await p.evaluate(() => {
        const f = '🗾 Japanese Shogunate';
        nationCapitals[f] = 'Tokyo'; machineFactions.add(f);
        const land = ['region-104', 'region-108', 'region-107', 'region-80', 'region-96', 'region-121'];   // (Tohoku stays the other Shogunate's)
        __paint(f, '#3c8a6c', land);
        const cap = capitalRegionOf(f);
        window.__keepImp = imperialRealm;
        japanCivilWar = null; delete displayNameOverrides[f];
        const pay = japanRevolutionPayload(f, 'meiji');
        applyNationalEvent(pay);
        const rebel = pay.rebelKey;
        const t = traitEffects(f);
        const pl = buildWarPayload(f, getFactionColor(f), rebel, {}, 'Edo');
        return { f, cap, n: land.length, sec: pay.secession, rebel, rebelHolds: __owned(rebel), name: displayNameOverrides[f], truce: truceTable[f],
                 war: japanCivilWar && japanCivilWar.faction === f, imperial: imperialRealm === f, rows: (permanentBuffs[f] && permanentBuffs[f].rows || []).map(r => r.label),
                 shieldF: civilWarProtected(f, '🤖 Persia'), shieldR: civilWarProtected(rebel, '🤖 Persia'), mayStrike: !civilWarProtected(rebel, f), odds: pl.winChance };
    });
    ok('the other side rises with half of Japan (never the capital)', cw.sec && cw.sec.length === Math.floor(cw.n / 2) && cw.rebel === '🏴 Shogunate Loyalists' && cw.rebelHolds.length >= cw.sec.length && !cw.sec.includes(cw.cap), JSON.stringify(cw));
    ok('the throne is Meiji Japan at once — but no rewards until the war is won', cw.name === 'Meiji Japan' && !cw.imperial && !cw.rows.some(l => /Imperial Ambitions/.test(l)), JSON.stringify(cw));
    ok('the war starts next turn', cw.war && cw.truce === 1, JSON.stringify(cw));
    ok('outsiders may not touch either side; Japan may strike its rebels', cw.shieldF && cw.shieldR && cw.mayStrike, JSON.stringify(cw));
    ok('the side you chose always wins', cw.odds === 100, String(cw.odds));
    await p.evaluate(() => {
        const f = '🗾 Japanese Shogunate', rebel = '🏴 Shogunate Loyalists';
        window.__e2 = window.__emitted.length;
        applyBattleResult({ aggressor: f, defender: rebel, aggressorColor: '#e9a9f5', defenderColor: '#777777', attackerWon: true, outcomeId: 10, provinceDelta: 3 });
    });
    await wait(9800);
    const won = await p.evaluate(() => {
        const f = '🗾 Japanese Shogunate';
        const sent = window.__emitted.slice(window.__e2).filter(e => e[0] === 'nationalEvent' && e[1] && e[1].japanVictory).map(e => e[1].japanVictory);
        const t = traitEffects(f);
        const out = { sent, left: __owned('🏴 Shogunate Loyalists').length, imperial: imperialRealm === f, off: t.offenseMult, def: t.defenseMult, war: !!japanCivilWar };
        imperialRealm = window.__keepImp;   // the test's own Japan stays the Meiji crown
        return out;
    });
    ok('crushing the loyalists unites Japan', won.left === 0 && JSON.stringify(won.sent) === '["meiji"]' && !won.war, JSON.stringify(won));
    ok('…and only now: Imperial Ambitions and the Rising Sun', won.imperial && Math.abs(won.off - 1.2) < 1e-9 && Math.abs(won.def - 1.15) < 1e-9, JSON.stringify(won));

    console.log('\n\x1b[1m— a blue-water navy —\x1b[0m');
    const navy = await p.evaluate(() => {
        const me = mySelectedFaction;
        __paint(me, '#e9a9f5', ['region-104', 'region-108', 'region-106', 'region-107']);
        nationCapitals[me] = 'Kyoto';
        const reach = id => imperialReachable(document.getElementById(id), myOwnedProvinces);
        const out = { luzon: reach('region-75'), annam: reach('region-98'), siam: reach('region-88'), papua: reach('region-49'), makassar: reach('region-63'),
                      henan: reach('region-345'), isfahan: reach('region-316'), reachOf: navalReachOf(me) };
        // even from a foothold in Burma, the fleets do not cross into the Bay of Bengal
        __paint(me, '#e9a9f5', ['region-79']);
        out.calcutta = reach('region-90'); out.odisha = reach('region-87'); out.siamFromBurma = reach('region-88');
        localClaimedProvinces['region-79'] = { owner: '🤖 Majapahit', color: '#a93226' }; applyProvinceToNation('region-79', '#a93226', '🤖 Majapahit');
        myOwnedProvinces.splice(myOwnedProvinces.indexOf('region-79'), 1);
        navalAdjCache.clear();
        out.click = checkNavalAdjacency(document.getElementById('region-98'), myOwnedProvinces);
        // a Shogunate's navy reaches nothing of the sort
        const shogun = '🤖 Japanese Shogunate';
        out.shogun = hasImperialReach(shogun) || navalReachOf(shogun) > 100;
        return out;
    });
    ok('from the home islands to the Philippines, Indochina, Siam, Sulawesi and New Guinea', navy.luzon && navy.annam && navy.siam && navy.papua && navy.makassar, JSON.stringify(navy));
    ok('…but not inland China or Persia', !navy.henan && !navy.isfahan, JSON.stringify(navy));
    ok('…and never India, even from Burma', !navy.calcutta && !navy.odisha && navy.siamFromBurma, JSON.stringify(navy));
    ok('the game itself sails there (Annam is reachable to expand into)', navy.click, JSON.stringify(navy));
    ok('the Reformed Shogunate keeps an ordinary navy', !navy.shogun);

    console.log('\n\x1b[1m— a colonial war —\x1b[0m');
    const table = await p.evaluate(() => {
        __clearModal();
        __paint('🤖 Persia', '#1e8449', ['region-316', 'region-57', 'region-55']);
        nationCapitals['🤖 Persia'] = 'Isfahan';
        // Majapahit: Java and its neighbours, beyond the reach of the home islands
        __paint('🤖 Majapahit', '#a93226', ['region-99', 'region-103', 'region-120']);
        nationCapitals['🤖 Majapahit'] = 'Jakarta';
        isMyTurn = true; savedConquests = 12; updateSavedConquestsUI(); colonialAt = {}; colonialLaunchedAt = {}; warDeclaredAt = {}; warClaims = null;
        openImperialScreen();
        const ov = document.getElementById('divided-overlay');
        const rows = Array.from(document.querySelectorAll('#divided-states .dv-state')).map(r => r.innerText.replace(/\s+/g, ' '));
        pickDividedState('🤖 Persia');
        const persiaRefused = dividedPick !== '🤖 Persia', why = document.getElementById('divided-status').innerText;
        pickDividedState('🤖 Majapahit');
        return { open: ov.classList.contains('active') && ov.classList.contains('imperial'), title: document.getElementById('divided-title').innerText,
                 head: document.getElementById('divided-claim-h').innerText, btn: document.getElementById('btn-press-claim').innerText,
                 ready: !document.getElementById('btn-press-claim').disabled, pick: dividedPick, rows, targets: colonialTargetsFor(mySelectedFaction),
                 can: canLaunchColonialNow(), persiaRefused, why };
    });
    ok('the ribbon opens the Rising Sun table', table.open && /The Rising Sun/.test(table.title) && /Colonial War/i.test(table.head), JSON.stringify(table));
    ok('Persia, with no coast on the colonial seas, cannot be marked', table.persiaRefused && !table.targets.includes('🤖 Persia') && /coast/.test(table.why), JSON.stringify([table.targets, table.why]));
    ok('Majapahit, far beyond the home islands but on the sea, can', table.pick === '🤖 Majapahit' && table.targets.includes('🤖 Majapahit'), JSON.stringify(table.targets));
    ok('with 12 saved advances the war can be launched (8)', table.ready && /8 saved advances/.test(table.btn), table.btn);
    ok('…which is a decision, so Auto-Bank would stand aside', table.can);
    const war = await p.evaluate(() => {
        truceTable[mySelectedFaction] = 3;
        const real = buildWarPayload; let base = null;
        buildWarPayload = (...a) => { const pl = real(...a); pl.attackerWon = true; pl.provinceDelta = 4; base = 4; return pl; };
        const before = window.__emitted.length;
        pressMyColonialWar();
        buildWarPayload = real;
        const decl = window.__emitted.slice(before).filter(e => e[0] === 'declareWar').map(e => e[1]);
        const note = window.__emitted.slice(before).filter(e => e[0] === 'nationalEvent' && e[1] && e[1].imperial).length;
        return { decl: decl.length, colonial: decl[0] && decl[0].colonialWar, delta: decl[0] && decl[0].provinceDelta, base, saved: savedConquests, truce: truceTable[mySelectedFaction],
                 claims: warClaims && { enemy: warClaims.enemy, remaining: warClaims.remaining, colonial: warClaims.colonial }, again: canLaunchColonialNow(), note };
    });
    ok('8 advances spent, the war declared as colonial', war.decl === 1 && war.colonial && war.saved === 4 && war.note === 1, JSON.stringify(war));
    ok('won: the usual land, undiminished (4 → 4)', war.delta === 4 && war.claims && war.claims.remaining === 4 && war.claims.colonial, JSON.stringify(war));
    ok('straight through my truce, which is left as it was', war.truce === 3, String(war.truce));
    ok('…and then a cooldown', !war.again, JSON.stringify(war));
    const cool = await p.evaluate(() => {
        const me = mySelectedFaction, out = [colonialAt[me]];
        const savedNow = savedConquests; savedConquests = 14; colonialLaunchedAt = {};
        for (let i = 0; i < 3; i++) { tickColonialCooldown(me); out.push(canLaunchColonialNow()); }
        tickColonialCooldown('🤖 Persia');   // someone else's turn changes nothing
        savedConquests = savedNow;
        return out;
    });
    ok('one colonial war every 3 turns: two turns wait, the third is ready', JSON.stringify(cool) === '[3,false,false,true]', JSON.stringify(cool));
    const oneWar = await p.evaluate(() => {
        const me = mySelectedFaction, savedNow = savedConquests;
        savedConquests = 14; colonialAt = {}; colonialLaunchedAt = {}; warDeclaredAt = {};
        const fresh = canLaunchColonialNow();
        warDeclaredAt[me] = globalTurnTicks;              // a war was declared this turn
        const afterWar = canLaunchColonialNow();
        warDeclaredAt = {};
        colonialLaunchedAt[me] = globalTurnTicks;         // a colonial war was launched this turn
        const before = window.__emitted.length;
        executeDeclareWar('🤖 Persia');
        const declared = window.__emitted.slice(before).filter(e => e[0] === 'declareWar').length;
        const notice = (document.getElementById('game-notice-text') || document.body).innerText;
        colonialLaunchedAt = {}; savedConquests = savedNow;
        try { closeGameNotice && closeGameNotice(); } catch (e) {}
        return { fresh, afterWar, declared, notice: /One War a Turn/i.test(document.body.innerText) };
    });
    ok('no colonial war on a turn a war was declared', oneWar.fresh && !oneWar.afterWar, JSON.stringify(oneWar));
    ok('…and no war on a turn a colonial war was launched', oneWar.declared === 0 && oneWar.notice, JSON.stringify(oneWar));
    const spoils = await p.evaluate(() => {
        const range = attackingRangeOf('🤖 Majapahit');
        document.getElementById('region-99').dispatchEvent(new MouseEvent('click', { bubbles: true }));
        const took = localClaimedProvinces['region-99'] && localClaimedProvinces['region-99'].owner === mySelectedFaction;
        try { closeBattleOverlay(true); } catch (e) {}
        warClaims = null; updateWarTakingsBar();
        return { range: range.length, took };
    });
    ok('a colony can be taken along their shore, beyond the home fleet\'s reach', spoils.range >= 3 && spoils.took, JSON.stringify(spoils));

    console.log('\n\x1b[1m— the machine builds an empire too —\x1b[0m');
    const machine = await p.evaluate(async () => {
        const ai = '🤖 Japanese Shogunate';
        delete displayNameOverrides[ai]; delete japanVictoryDone[ai];
        const keep = imperialRealm;
        applyNationalEvent({ faction: ai, title: 'x', choiceLabel: 'y', mods: [], japanRevolution: 'meiji' });
        // (one Meiji Japan at a time: the test hands the crown to the machine)
        __paint(ai, '#e9a9f5', ['region-92', 'region-80']);
        aiSavedConquests[ai] = 9; colonialAt = {}; colonialLaunchedAt = {}; warDeclaredAt = {};
        const realOdds = computeWinChance, realPause = aiPause;
        computeWinChance = () => 80; aiPause = () => Promise.resolve();
        const before = window.__emitted.length;
        await aiMaybeColonialWar(ai, ownedProvinceIdsOf(ai));
        computeWinChance = realOdds; aiPause = realPause;
        const decl = window.__emitted.slice(before).filter(e => e[0] === 'declareWar').map(e => e[1]);
        const out = { imperial: imperialRealm === ai, decl: decl.length, colonial: decl[0] && decl[0].colonialWar, saved: aiSavedConquests[ai] };
        imperialRealm = keep;
        try { closeBattleOverlay(true); } catch (e) {}
        return out;
    });
    ok('a machine Meiji Japan with 9 saved advances launches a colonial war', machine.imperial && machine.decl === 1 && machine.colonial && machine.saved === 1, JSON.stringify(machine));
    const far = await p.evaluate(() => {
        // the machine's colonial spoils: Majapahit touches nothing of Japan's, yet its shore comes;
        // Persia's inland holdings never would
        const ai = '🤖 Japanese Shogunate';
        const main = f => __owned(f).filter(r => !tinyProvinces.has(r)).length;
        const before = main('🤖 Majapahit');
        transferProvinces('🤖 Majapahit', ai, '#e9a9f5', 2, null, true);
        const pBefore = main('🤖 Persia');
        transferProvinces('🤖 Persia', ai, '#e9a9f5', 2, null, true);
        return { before, after: main('🤖 Majapahit'), persia: pBefore - main('🤖 Persia') };
    });
    ok('…and takes its spoils along a distant shore — never from inland Persia', far.before - far.after === 2 && far.persia === 0, JSON.stringify(far));
    const remote = await p.evaluate(() => {
        const ai = '🤖 Majapahit';
        truceTable[ai] = 0;
        window.__fire('warDeclared', { aggressor: ai, defender: '🤖 Persia', aggressorColor: '#a93226', defenderColor: '#1e8449', battleCity: 'X', winChance: 50, attackerWon: false, outcomeId: 1, provinceDelta: 0, colonialWar: true, spectating: true });
        const t = truceTable[ai] || 0;
        try { closeBattleOverlay(true); } catch (e) {}
        return t;
    });
    ok('a colonial war seen from across the table lays down no truce', remote === 0, String(remote));

    const art = await p.evaluate(() => [paintingFor({ attackerWon: true }, true), paintingFor({ attackerWon: false }, true), paintingFor({ attackerWon: false }, false), paintingFor({ attackerWon: true }, false)]);
    ok('Asian battles are painted in Asia\'s own canvases', JSON.stringify(art) === JSON.stringify(['art/attackervictoryasia.jpg', 'art/attackerlossasia.jpg', 'art/defensevictoryasia.jpg', 'art/defenselossasia.jpg']), JSON.stringify(art));

    console.log('\n\x1b[1m— the save carries it —\x1b[0m');
    const snap = await p.evaluate(() => { const s = serializeGameState(); return { japanDone: s.japanDone, imperial: s.imperial }; });
    ok('a rejoining screen keeps Japan\'s road and its empire', snap.japanDone === true && !!snap.imperial, JSON.stringify(snap));

    ok('no page errors through the whole run', errs.length === 0, errs.slice(0, 3).join(' / '));
    console.log(`\n\x1b[1m${pass} passed, ${fail} failed\x1b[0m`);
    await b.close();
    process.exit(fail ? 1 : 0);
})().catch(e => { console.error('BLEW UP', e); process.exit(2); });
