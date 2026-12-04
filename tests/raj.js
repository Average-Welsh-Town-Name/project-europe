// 👑 AUSTRALIA — Asia's Italy. No bonus of any kind, until it holds 85% of
// India and proclaims THE BRITISH RAJ: Australia becomes the DOMINION OF
// AUSTRALIA (Britain's red, +50% offence), India its PUPPET on the chart, and
// THE SUN NEVER SETS ON THE EMPIRE! lets it expand the Raj into any neighbour
// for twice the land — all of it the Raj's.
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
    const boot = async () => {
        await p.goto('http://localhost:3100/index.html', { waitUntil: 'domcontentloaded' });
        await p.waitForTimeout(900);
        await p.evaluate(() => {
            document.getElementById('game-screen').classList.remove('hidden');
            selectPresetNation('Australia', '#7e96e6', '🇦🇺');
            mySelectedCapital = 'Sydney';
            initializeTheaterMap('Asia', [
                { id: 'seat_1', name: 'Me', isHost: true, isAI: false, nation: { name: 'Australia', color: '#7e96e6', capital: 'Sydney', flag: '🇦🇺' } },
                { id: 'ai_1', name: '🤖 Khalsa', isHost: false, isAI: true, nation: { name: 'Khalsa', color: '#c45adb', capital: 'Lahore', flag: '☬' } },
                { id: 'ai_2', name: '🤖 Afghanistan', isHost: false, isAI: true, nation: { name: 'Afghanistan', color: '#bce362', capital: 'Kabul', flag: '🏔️' } },
                { id: 'ai_3', name: '🤖 Khmer', isHost: false, isAI: true, nation: { name: 'Khmer', color: '#66e87a', capital: 'Angkor', flag: '🇰🇭' } },
                { id: 'ai_4', name: '🤖 Persia', isHost: false, isAI: true, nation: { name: 'Persia', color: '#1e8449', capital: 'Isfahan', flag: '🦁' } }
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
    };
    await boot();
    console.log('\n\x1b[1m— nothing, until the Raj —\x1b[0m');
    const plain = await p.evaluate(() => ({ d: nationDestinyOf(mySelectedFaction), t: traitEffects(mySelectedFaction), cands: formableCandidatesFor(mySelectedFaction).map(c => c.title) }));
    ok('Australia has no national destiny and no bonus', !plain.d.title && !plain.t.offenseMult && !plain.t.defenseMult && !plain.t.diceUp, JSON.stringify(plain));
    ok('from Sydney, the British Raj is the one title it can reach', JSON.stringify(plain.cands) === '["British Raj"]', JSON.stringify(plain.cands));

    const paintWorld = () => p.evaluate(() => {
        // Australia: its home around Sydney. India: the Khalsa hold it all — then Australia conquers it.
        const me = mySelectedFaction;
        const req = FORMABLE_REQUIREMENTS['British Raj'];
        const bfs = (start, n, taken) => {
            const out = [start], seen = new Set([start, ...taken]);
            for (let i = 0; i < out.length && out.length < n; i++)
                (adjacencyMap[out[i]] || []).forEach(x => { if (out.length < n && !seen.has(x) && !tinyProvinces.has(x) && !mergedLeaderOf[x]) { seen.add(x); out.push(x); } });
            return out;
        };
        const home = bfs(__reg('Sydney'), 6, []);
        __paint(me, '#7e96e6', home);
        __paint('🤖 Khalsa', '#c45adb', req);
        const afg = bfs(__reg('Kabul'), 5, req);
        __paint('🤖 Afghanistan', '#bce362', afg);
        const khmer = bfs(__reg('Angkor'), 5, req.concat(afg));
        __paint('🤖 Khmer', '#66e87a', khmer);
        const persia = bfs(__reg('Isfahan'), 5, req.concat(afg, khmer));
        __paint('🤖 Persia', '#1e8449', persia);
        const before = formableProgress(me, 'British Raj');
        // Australia takes 20 of the 22 (85% of 22 = 18.7 → 19 needed); a merged half comes with its leader
        const withLeaders = rids => Array.from(new Set(rids.flatMap(r => [r, mergedLeaderOf[r]].concat(MERGED_GROUPS[r] || []).filter(Boolean))));
        __paint(me, '#7e96e6', withLeaders(req.slice(0, 20)));
        const after = formableProgress(me, 'British Raj');
        window.__taken = after.held;
        checkFormableBanner();
        return { before, after, ready: myFormableReady, banner: document.getElementById('formable-banner-wrapper').classList.contains('active'), home: home.length };
    });
    const setup = await paintWorld();
    ok('the roll call is Bharat\'s 22, 19 needed', setup.after.total === 22 && setup.after.needed === 19 && setup.before.held === 0 && setup.after.held >= 19, JSON.stringify(setup));
    ok('with 19+ of India held from Sydney, the proclamation banner rises', setup.ready === 'British Raj' && setup.banner, JSON.stringify(setup));

    console.log('\n\x1b[1m— Sydney or Delhi? —\x1b[0m');
    const choice = await p.evaluate(async () => {
        proclaimFormable();
        await new Promise(r => setTimeout(r, 400));
        const out = { shown: document.getElementById('event-modal').classList.contains('visible'), title: document.getElementById('ev-title').innerText,
                      c0: document.getElementById('ev-choice-0').innerText, c1: document.getElementById('ev-choice-1').innerText, art: document.getElementById('ev-art').getAttribute('src'),
                      confirm: !!document.querySelector('#confirm-modal.visible, #game-confirm.visible') };
        __clearModal();
        return out;
    });
    ok('proclaiming the Raj asks where you rule from (no plain confirm)', choice.shown && /BRITISH RAJ/i.test(choice.title) && /Sydney/.test(choice.c0) && /Delhi/.test(choice.c1) && choice.art === 'art/britishrajformation.jpg', JSON.stringify(choice));

    console.log('\n\x1b[1m— the Raj reestablished, from Sydney —\x1b[0m');
    const raj = await p.evaluate(async () => {
        const me = mySelectedFaction;
        landDivided = { since: 1 }; landDividedDone = false;
        const myBefore = __owned(me).length, mineBefore = myOwnedProvinces.length;
        const india = new Set(subcontinentIds());
        const indiaHeld = __owned(me).filter(r => india.has(r)).length;
        const indiaMine = myOwnedProvinces.filter(r => india.has(r)).length;
        const st = FORMABLE_STYLE['British Raj'];
        const before = window.__emitted.length;
        proclaimRaj('australia');
        await new Promise(r => setTimeout(r, 1000));
        const t = traitEffects(me);
        return { name: displayNameOverrides[me], color: getFactionColor(me), off: t.offenseMult, def: t.defenseMult,
                 rajKey: RAJ_KEY, rajOwned: __owned(RAJ_KEY).length, rajCap: nationCapitals[RAJ_KEY], rajColor: getFactionColor(RAJ_KEY),
                 lord: vassalOf[RAJ_KEY], annex: vassalAnnexIn[RAJ_KEY], myNow: __owned(me).length, myBefore, mine: myOwnedProvinces.length, mineBefore, indiaHeld, indiaMine,
                 divided: !!landDivided, dividedDone: landDividedDone, formed: formedTitles['British Raj'],
                 card: document.getElementById('ev-title').innerText, isRaj: rajOf(me), rebel: isRebelFaction(RAJ_KEY), stray: myOwnedProvinces.filter(r => localClaimedProvinces[r] && localClaimedProvinces[r].owner !== me).length,
                 bharat: formableCandidatesFor('🤖 Khalsa').map(c => c.title), ribbon: document.getElementById('raj-banner-wrapper').classList.contains('active'), jack: !!document.querySelector('#raj-banner-wrapper svg.raj-jack'), rajFlag: FORMED_FLAG_ART['British Raj'],
                 share: mapShareOf(me), own: countMainlandProvincesOf(me) / totalMainlandProvinces };
    });
    ok('Australia becomes the Dominion of Australia, in Britain\'s red', raj.name === 'Dominion of Australia' && raj.color.toLowerCase() === '#d61c1c', JSON.stringify([raj.name, raj.color]));
    ok('Reestablishment of the Raj: +50% offence, nothing on defence', Math.abs(raj.off - 1.5) < 1e-9 && !raj.def, JSON.stringify([raj.off, raj.def]));
    ok('India becomes the British Raj — a puppet nation of its own, governed from Delhi', raj.rajOwned === raj.indiaHeld && raj.rajOwned >= 19 && raj.rajCap === 'Delhi' && raj.isRaj === raj.rajKey && raj.lord === '🇦🇺 Australia' && raj.annex === undefined && !raj.rebel, JSON.stringify(raj));
    ok('the Dominion keeps only its own land (the islands follow India)', raj.myNow === raj.myBefore - raj.indiaHeld && raj.stray === 0 && raj.mine < raj.mineBefore, JSON.stringify([raj.myNow, raj.myBefore, raj.mine, raj.mineBefore, raj.stray]));
    ok('the Land Divided ends, and Bharat can rise no more', !raj.divided && raj.dividedDone && !raj.bharat.includes('Bharat'), JSON.stringify([raj.divided, raj.bharat]));
    ok('the painting, and the red ribbon under the Union Jack', /BRITISH RAJ/i.test(raj.card) && raj.ribbon && raj.jack && raj.rajFlag === 'art/britishrajflag.jpg', JSON.stringify([raj.card, raj.ribbon, raj.jack, raj.rajFlag]));
    ok('for hegemony, the Raj\'s land counts for the Dominion', raj.share > raj.own && Math.abs(raj.share - (raj.myNow + raj.rajOwned) / 1) >= 0, JSON.stringify([raj.share, raj.own]));
    const strength = await p.evaluate(() => {
        const me = mySelectedFaction;
        const alone = getNationPower(me), withRaj = effectiveOffense(me), rajDef = effectiveDefense(RAJ_KEY), rajAlone = getNationPower(RAJ_KEY);
        return { alone, withRaj, rajDef, rajAlone, levy: overlordPowerBonus(me), shield: overlordProtection(RAJ_KEY) };
    });
    ok('the Raj marches in the Dominion\'s column…', strength.levy === strength.rajAlone && strength.withRaj >= Math.round((strength.alone + strength.rajAlone) * 1.5) - 1, JSON.stringify(strength));
    ok('…and the Dominion\'s whole strength defends the Raj', strength.shield === strength.alone && strength.rajDef >= strength.rajAlone + strength.alone, JSON.stringify(strength));

    console.log('\n\x1b[1m— The Sun Never Sets on the Empire! —\x1b[0m');
    const table = await p.evaluate(async () => {
        const me = mySelectedFaction;
        for (let i = 0; i < 3; i++) { document.getElementById('ev-choice-0').click(); await new Promise(r => setTimeout(r, 700)); }
        __clearModal(); closeDividedScreen(true);
        isMyTurn = true; truceTable[me] = 0; warDeclaredAt = {}; colonialLaunchedAt = {}; warClaims = null;
        const targets = rajTargetsFor(me);
        const can = canLaunchRajWarNow();
        openRajScreen();
        const ov = document.getElementById('divided-overlay');
        pickDividedState('🤖 Persia');
        const persiaRefused = dividedPick !== '🤖 Persia', why = document.getElementById('divided-status').innerText;
        pickDividedState('🤖 Afghanistan');
        return { targets, can, open: ov.classList.contains('active') && ov.classList.contains('raj'), title: document.getElementById('divided-title').innerText,
                 head: document.getElementById('divided-claim-h').innerText, btn: document.getElementById('btn-press-claim').innerText,
                 ready: !document.getElementById('btn-press-claim').disabled, pick: dividedPick, persiaRefused, why,
                 rows: Array.from(document.querySelectorAll('#divided-states .dv-state')).map(r => r.innerText.replace(/\s+/g, ' ')) };
    });
    ok('the ribbon opens The Sun Never Sets table', table.open && /Sun Never Sets/.test(table.title) && /Raj Expansion/i.test(table.head) && /2x land/.test(table.btn), JSON.stringify([table.title, table.head, table.btn]));
    ok('Afghanistan and the Khalsa border the Raj; Persia does not', table.targets.includes('🤖 Afghanistan') && table.targets.includes('🤖 Khalsa') && !table.targets.includes('🤖 Persia'), JSON.stringify(table.targets));
    ok('Persia cannot be marked, Afghanistan can', table.persiaRefused && /does not border the Raj/.test(table.why) && table.pick === '🤖 Afghanistan' && table.ready, JSON.stringify([table.persiaRefused, table.why, table.pick, table.ready]));
    ok('…which is a decision, so Auto-Bank stands aside', table.can);

    const war = await p.evaluate(() => {
        const me = mySelectedFaction;
        const real = buildWarPayload;
        buildWarPayload = (...a) => { const pl = real(...a); pl.attackerWon = true; pl.provinceDelta = 3; return pl; };
        const before = window.__emitted.length;
        pressMyRajWar();
        buildWarPayload = real;
        const decl = window.__emitted.slice(before).filter(e => e[0] === 'declareWar').map(e => e[1]);
        return { n: decl.length, raj: decl[0] && decl[0].rajExpansion, delta: decl[0] && decl[0].provinceDelta, target: decl[0] && decl[0].defender,
                 claims: warClaims && { enemy: warClaims.enemy, remaining: warClaims.remaining, forFaction: warClaims.forFaction },
                 truce: truceTable[me], warred: warredThisTurn(me), again: canLaunchRajWarNow() };
    });
    ok('Raj Expansion: a war on Afghanistan, twice the land (3 → 6)', war.n === 1 && war.raj && war.delta === 6 && war.target === '🤖 Afghanistan', JSON.stringify(war));
    ok('the spoils are the Raj\'s to take', war.claims && war.claims.forFaction === '🇬🇧 British Raj' && war.claims.remaining === 6, JSON.stringify(war.claims));
    ok('a real war: a truce follows, and no second war this turn', war.truce > 0 && war.warred && !war.again, JSON.stringify(war));
    const spoils = await p.evaluate(() => {
        const me = mySelectedFaction;
        try { closeBattleOverlay(true); } catch (e) {}
        const range = attackingRangeOf('🤖 Afghanistan');
        const rajBefore = __owned(RAJ_KEY).length, myBefore = __owned(me).length;
        const rid = range[0];
        document.getElementById(rid).dispatchEvent(new MouseEvent('click', { bubbles: true }));
        const took = localClaimedProvinces[rid];
        const left = warClaims && warClaims.remaining;
        warClaims = null; updateWarTakingsBar();
        return { range: range.length, owner: took.owner, color: took.color, rajNow: __owned(RAJ_KEY).length, rajBefore, myNow: __owned(me).length, myBefore, left, mine: myOwnedProvinces.includes(rid) };
    });
    ok('a province taken joins the Raj, not the Dominion', spoils.range > 0 && spoils.owner === '🇬🇧 British Raj' && spoils.rajNow === spoils.rajBefore + 1 && spoils.myNow === spoils.myBefore && !spoils.mine && spoils.left === 5, JSON.stringify(spoils));

    console.log('\n\x1b[1m— the machine expands its Raj too —\x1b[0m');
    const machine = await p.evaluate(async () => {
        const me = mySelectedFaction, ai = '🤖 Khmer';
        // hand the Raj to a machine Dominion for the test
        vassalOf[RAJ_KEY] = ai; displayNameOverrides[ai] = 'Dominion of Australia';
        __paint(ai, '#d61c1c', __owned(ai));
        warDeclaredAt = {}; truceTable[ai] = 0;
        const realOdds = computeWinChance, realPause = aiPause, realBuild = buildWarPayload;
        computeWinChance = () => 70; aiPause = () => Promise.resolve();
        buildWarPayload = (...a) => { const pl = realBuild(...a); pl.attackerWon = true; pl.provinceDelta = 2; return pl; };
        const rajBefore = __owned(RAJ_KEY).length, aiBefore = __owned(ai).length;
        const sizes = {}; rajTargetsFor(ai).forEach(t => sizes[t] = __owned(t).length);
        const before = window.__emitted.length;
        await aiMaybeRajWar(ai);
        computeWinChance = realOdds; aiPause = realPause; buildWarPayload = realBuild;
        const decl = window.__emitted.slice(before).filter(e => e[0] === 'declareWar').map(e => e[1]);
        try { closeBattleOverlay(true); } catch (e) {}
        const target = decl[0] && decl[0].defender;
        const out = { n: decl.length, raj: decl[0] && decl[0].rajExpansion, delta: decl[0] && decl[0].provinceDelta, target, had: sizes[target], rajGain: __owned(RAJ_KEY).length - rajBefore, aiGain: __owned(ai).length - aiBefore };
        vassalOf[RAJ_KEY] = me; delete displayNameOverrides[ai];
        return out;
    });
    ok('a machine Dominion marches for the Raj, and the Raj grows (by 4, or all the loser had)', machine.n === 1 && machine.raj && machine.delta === 4 && machine.rajGain === Math.min(4, machine.had) && machine.aiGain === 0, JSON.stringify(machine));

    console.log('\n\x1b[1m— the puppet is never the hegemon —\x1b[0m');
    const heg = await p.evaluate(() => {
        const me = mySelectedFaction;
        const realEff = effectiveOffense;
        effectiveOffense = f => f === RAJ_KEY ? 99999 : realEff(f);
        const top = topPowerFaction();
        effectiveOffense = realEff;
        return { top, elevated: ELEVATED_NAMES['Dominion of Australia'] };
    });
    ok('the Raj, however strong, is never judged hegemon', heg.top !== '🇬🇧 British Raj', heg.top);
    ok('the Dominion can grow into the Grand Dominion of Australia', heg.elevated === 'Grand Dominion of Australia', heg.elevated);

    console.log('\n\x1b[1m— the Raj reestablished, from Delhi —\x1b[0m');
    await boot();
    await paintWorld();
    const delhi = await p.evaluate(async () => {
        const me = mySelectedFaction;
        const india = new Set(subcontinentIds());
        const indiaHeld = __owned(me).filter(r => india.has(r)).length, outside = __owned(me).filter(r => !india.has(r)).length;
        proclaimRaj('raj');
        await new Promise(r => setTimeout(r, 1000));
        const t = traitEffects(me);
        return { name: displayNameOverrides[me], color: getFactionColor(me), off: t.offenseMult, cap: nationCapitals[me], myCap: mySelectedCapital,
                 myNow: __owned(me).length, indiaHeld, outside, puppet: DOMINION_KEY, puppetOwned: __owned(DOMINION_KEY).length, puppetCap: nationCapitals[DOMINION_KEY],
                 lord: vassalOf[DOMINION_KEY], rajIsMe: rajOf(me) === me, ribbon: document.getElementById('raj-banner-wrapper').classList.contains('active'),
                 flag: /britishrajflag/.test(flagHTML(me, 30, 20)), puppetFlag: /australiaflag/.test(flagHTML(DOMINION_KEY, 30, 20)), stray: myOwnedProvinces.filter(r => localClaimedProvinces[r] && localClaimedProvinces[r].owner !== me).length };
    });
    ok('ruling from Delhi: I am the British Raj, in red, +50% offence', delhi.name === 'British Raj' && delhi.color.toLowerCase() === '#d61c1c' && Math.abs(delhi.off - 1.5) < 1e-9 && delhi.flag, JSON.stringify(delhi));
    ok('my throne moves to Delhi, and I keep India', delhi.cap === 'Delhi' && delhi.myCap === 'Delhi' && delhi.myNow === delhi.indiaHeld && delhi.stray === 0, JSON.stringify(delhi));
    ok('Australia becomes the Dominion of Australia — my puppet, seated at Sydney', delhi.puppetOwned === delhi.outside && delhi.puppetCap === 'Sydney' && delhi.lord === '🇦🇺 Australia' && delhi.puppetFlag, JSON.stringify(delhi));
    ok('the Raj is me, and the ribbon rises all the same', delhi.rajIsMe && delhi.ribbon, JSON.stringify(delhi));
    const delhiWar = await p.evaluate(async () => {
        const me = mySelectedFaction;
        for (let i = 0; i < 4; i++) { if (document.getElementById('event-modal').classList.contains('visible')) { document.getElementById('ev-choice-0').click(); await new Promise(r => setTimeout(r, 600)); } }
        __clearModal(); closeDividedScreen(true);
        isMyTurn = true; truceTable[me] = 0; warDeclaredAt = {}; colonialLaunchedAt = {}; warClaims = null;
        const targets = rajTargetsFor(me);
        openRajScreen(); pickDividedState('🤖 Afghanistan');
        const real = buildWarPayload;
        buildWarPayload = (...a) => { const pl = real(...a); pl.attackerWon = true; pl.provinceDelta = 2; return pl; };
        const before = window.__emitted.length;
        pressMyRajWar();
        buildWarPayload = real;
        const decl = window.__emitted.slice(before).filter(e => e[0] === 'declareWar').map(e => e[1]);
        try { closeBattleOverlay(true); } catch (e) {}
        const claims = warClaims && { remaining: warClaims.remaining, forFaction: warClaims.forFaction };
        warClaims = null; updateWarTakingsBar();
        return { targets, n: decl.length, delta: decl[0] && decl[0].provinceDelta, claims };
    });
    ok('my own borders are the Raj\'s; the puppet is never a target', delhiWar.targets.includes('🤖 Afghanistan') && !delhiWar.targets.includes('🇦🇺 Dominion of Australia'), JSON.stringify(delhiWar.targets));
    ok('Raj Expansion from Delhi: twice the land, and the spoils are mine to take', delhiWar.n === 1 && delhiWar.delta === 4 && delhiWar.claims && delhiWar.claims.remaining === 4 && !delhiWar.claims.forFaction, JSON.stringify(delhiWar));

    ok('no page errors through the whole run', errs.length === 0, errs.slice(0, 3).join(' / '));
    console.log(`\n\x1b[1m${pass} passed, ${fail} failed\x1b[0m`);
    await b.close();
    process.exit(fail ? 1 : 0);
})().catch(e => { console.error('BLEW UP', e); process.exit(2); });
