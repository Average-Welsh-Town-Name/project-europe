// 🕉️ A LAND DIVIDED — India's situation. On the third round the four Indian
// crowns are set against each other: an orange ribbon hangs until Bharat is
// proclaimed, the claims table unfurls from it, and 3 saved advances press a
// claim — the target yields 2–3 provinces or it is war, straight through any
// truce and leaving the truce clock alone. Refused claims open on the
// Prepare for War painting, which flies up as the battle rolls in.
// Also here: Vietnam, Afghanistan (→ Durrani Empire), Bharat → Bharat
// Samrajya, and the Congress of Beijing painting in Asia.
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

    console.log('\n\x1b[1m— the new names —\x1b[0m');
    const names = await p.evaluate(() => {
        populateTheaterDashboard('Asia');
        const grid = Array.from(document.querySelectorAll('#grid-normal button')).map(b => b.innerText.trim());
        return { grid, afg: ELEVATED_NAMES['Afghanistan'], bharat: ELEVATED_NAMES['Bharat'], timur: ELEVATED_NAMES['Timurid Horde'],
                 kabul: capitalRecommendationFor('Afghanistan'), hanoi: capitalRecommendationFor('Vietnam'),
                 colours: Object.fromEntries((theaterPresets['Asia'].normal || []).filter(n => /Japan|Vietnam/.test(n.name)).map(n => [n.name, n.color])) };
    });
    ok('Vietnam and Afghanistan take the field — no Dai Nam, no Durrani', names.grid.some(t => /Vietnam/.test(t)) && names.grid.some(t => /Afghanistan/.test(t)) && !names.grid.some(t => /Dai Nam|Durrani/.test(t)), JSON.stringify(names.grid));
    ok('the Japanese Shogunate in #479e7e, Vietnam in #d9432f', names.colours['Japanese Shogunate'] === '#479e7e' && names.colours.Vietnam === '#d9432f', JSON.stringify(names.colours));
    ok('…from Kabul and Hanoi', names.kabul === 'Kabul' && names.hanoi === 'Hanoi', JSON.stringify([names.kabul, names.hanoi]));
    ok('Afghanistan rises to the Durrani Empire, Bharat to Bharat Samrajya, the Timurid Horde to an Empire', names.afg === 'Durrani Empire' && names.bharat === 'Bharat Samrajya' && names.timur === 'Timurid Empire', JSON.stringify(names));

    await p.evaluate(() => {
        document.getElementById('game-screen').classList.remove('hidden');
        selectPresetNation('Khalsa', '#c45adb', '☬');
        mySelectedCapital = 'Lahore';
        initializeTheaterMap('Asia', [
            { id: 'seat_1', name: 'Me', isHost: true, isAI: false, nation: { name: 'Khalsa', color: '#c45adb', capital: 'Lahore', flag: '☬' } },
            { id: 'ai_1', name: '🤖 Vijayanagar', isHost: false, isAI: true, nation: { name: 'Vijayanagar', color: '#faa20a', capital: 'Vijayanagara', flag: '🐘' } },
            { id: 'ai_2', name: '🤖 Pandya', isHost: false, isAI: true, nation: { name: 'Pandya', color: '#8e44ad', capital: 'Madurai', flag: '🐟' } },
            { id: 'ai_3', name: '🤖 Orissa', isHost: false, isAI: true, nation: { name: 'Orissa', color: '#16a085', capital: 'Cuttack', flag: '🐘' } },
            { id: 'ai_4', name: '🤖 Afghanistan', isHost: false, isAI: true, nation: { name: 'Afghanistan', color: '#bce362', capital: 'Kabul', flag: '🏔️' } }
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

    console.log('\n\x1b[1m— the third round: A Land Divided —\x1b[0m');
    const begin = await p.evaluate(() => {
        const me = mySelectedFaction;
        __paint(me, mySelectedColor, ['region-308', 'region-393', 'region-322']);
        __paint('🤖 Afghanistan', '#bce362', ['region-310', 'region-45', 'region-306']);
        __paint('🤖 Vijayanagar', '#faa20a', ['region-319', 'region-46', 'region-311', 'region-61']);
        __paint('🤖 Pandya', '#8e44ad', ['region-77', 'region-95', 'region-115']);
        __paint('🤖 Orissa', '#16a085', ['region-87', 'region-348', 'region-90']);
        ['🤖 Afghanistan', '🤖 Vijayanagar', '🤖 Pandya', '🤖 Orissa'].forEach(f => { nationCapitals[f] = { '🤖 Afghanistan': 'Kabul', '🤖 Vijayanagar': 'Vijayanagara', '🤖 Pandya': 'Madurai', '🤖 Orissa': 'Cuttack' }[f]; });
        nationCapitals[me] = 'Lahore';
        __clearModal();
        const before = window.__emitted.length;
        maybeTriggerLandDivided(2);
        const early = { on: !!landDivided, emitted: window.__emitted.length - before };
        maybeTriggerLandDivided(3);
        const sent = window.__emitted.slice(before).filter(e => e[0] === 'nationalEvent' && e[1] && e[1].divided && e[1].divided.begin);
        updateDividedBanner();
        const wrap = document.getElementById('divided-banner-wrapper');
        return { early, sent: sent.length, on: !!landDivided, card: document.getElementById('ev-title').innerText, art: document.getElementById('ev-art').getAttribute('src'),
                 banner: wrap.classList.contains('active'), cloth: getComputedStyle(wrap.querySelector('.divided-banner-inner')).backgroundColor,
                 crowns: livingIndianCrowns().length, afghanIndian: isIndianCrown('🤖 Afghanistan') };
    });
    ok('nothing in the second round', !begin.early.on && begin.early.emitted === 0, JSON.stringify(begin.early));
    ok('in the third the host proclaims it to the table', begin.sent === 1 && begin.on, JSON.stringify(begin));
    ok('the Indian crowns are told — plainly titled, under the Prepare for War painting', /^a land divided$/i.test(begin.card.trim()) && /prepareforwar\.jpg$/.test(begin.art), JSON.stringify([begin.card, begin.art]));
    ok('an orange ribbon hangs over the court', begin.banner && /rgb\(240, 138, 36\)/.test(begin.cloth), JSON.stringify([begin.banner, begin.cloth]));
    ok('four Indian crowns in the situation — Afghanistan is not one of them', begin.crowns === 4 && !begin.afghanIndian, JSON.stringify(begin));

    console.log('\n\x1b[1m— the claims table —\x1b[0m');
    const table = await p.evaluate(() => {
        __clearModal();
        isMyTurn = true; savedConquests = 5; updateSavedConquestsUI();
        openDividedScreen();
        const ov = document.getElementById('divided-overlay');
        const wrap = document.getElementById('divided-map-wrap');
        const rows = Array.from(document.querySelectorAll('#divided-states .dv-state')).map(r => r.innerText.replace(/\s+/g, ' '));
        const targets = claimTargetsFor(mySelectedFaction);
        const noPick = document.getElementById('btn-press-claim').disabled;
        // click Afghanistan's Kabulistan on the chart itself
        const kab = wrap.querySelector('path[data-rid="region-310"]');
        kab.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        return { open: ov.classList.contains('active'), paths: wrap.querySelectorAll('path[data-rid]').length, off: wrap.querySelectorAll('path.dv-off').length,
                 sub: subcontinentIds().length, rows, targets, noPick, pick: dividedPick, glow: wrap.querySelectorAll('path.dv-pick').length,
                 mine: wrap.querySelectorAll('path.dv-mine').length, ready: !document.getElementById('btn-press-claim').disabled,
                 text: document.getElementById('divided-claim-text').innerText, prog: document.getElementById('divided-progress').innerText };
    });
    ok('the banner unfurls the table, a chart of the subcontinent on it', table.open && table.paths > 100 && table.off > 0 && table.sub >= 24, JSON.stringify([table.open, table.paths, table.off, table.sub]));
    ok('every state with land there is seated — mine marked', table.rows.length === 5 && table.rows.some(r => /\(you\)/.test(r)), JSON.stringify(table.rows));
    ok('only my neighbours can be claimed', table.targets.includes('🤖 Afghanistan') && table.targets.includes('🤖 Vijayanagar') && !table.targets.includes('🤖 Pandya'), JSON.stringify(table.targets));
    ok('nothing marked, nothing to press', table.noPick);
    ok('clicking their province on the chart marks Afghanistan, and it glows', table.pick === '🤖 Afghanistan' && table.glow >= 2 && table.mine >= 3, JSON.stringify([table.pick, table.glow, table.mine]));
    ok('with 5 saved advances the claim can be pressed', table.ready && /2–3 provinces/.test(table.text), table.text);
    ok('the table reads out Bharat\'s roll call', /of the 22 provinces of India/.test(table.prog) && /19/.test(table.prog), table.prog);

    console.log('\n\x1b[1m— a claim yielded —\x1b[0m');
    await p.evaluate(() => { window.__realAccept = aiAcceptsClaim; aiAcceptsClaim = () => true; window.__e0 = window.__emitted.length; pressMyClaim(); });
    await wait(2600);
    const yielded = await p.evaluate(() => {
        const sent = window.__emitted.slice(window.__e0).filter(e => e[0] === 'nationalEvent' && e[1] && e[1].divided).map(e => Object.keys(e[1].divided)[0]);
        const wars = window.__emitted.slice(window.__e0).filter(e => e[0] === 'declareWar').length;
        return { sent, wars, saved: savedConquests, afg: __owned('🤖 Afghanistan'), mine: __owned(mySelectedFaction), pressed: claimPressedThisTurn(mySelectedFaction),
                 closed: !document.getElementById('divided-overlay').classList.contains('active') };
    });
    ok('3 advances spent', yielded.saved === 2, String(yielded.saved));
    ok('the table hears the demand and the yielding — and no war', JSON.stringify(yielded.sent) === JSON.stringify(['press', 'yielded']) && yielded.wars === 0, JSON.stringify(yielded));
    ok('Afghanistan hands over land and keeps its capital (Kabul)', yielded.afg.length === 1 && yielded.afg.includes('region-306') && yielded.mine.length >= 5, JSON.stringify([yielded.afg, yielded.mine]));
    ok('one claim a turn', yielded.pressed);
    const again = await p.evaluate(() => { openDividedScreen(); dividedPick = '🤖 Vijayanagar'; savedConquests = 9; refreshDividedScreen(); return { dis: document.getElementById('btn-press-claim').disabled, why: document.getElementById('divided-status').innerText }; });
    ok('…the button says so', again.dis && /already pressed/.test(again.why), JSON.stringify(again));

    console.log('\n\x1b[1m— a claim refused: war, through the truce —\x1b[0m');
    await p.evaluate(() => {
        claimPressedAt = {}; savedConquests = 5; truceTable[mySelectedFaction] = 3;
        aiAcceptsClaim = () => false;
        openDividedScreen(); pickDividedState('🤖 Vijayanagar');
        window.__e1 = window.__emitted.length;
        pressMyClaim();
    });
    await wait(2200);
    const refused = await p.evaluate(() => {
        const war = window.__emitted.slice(window.__e1).filter(e => e[0] === 'declareWar').map(e => e[1]);
        const pre = document.getElementById('claim-prelude');
        return { war: war.length, claimWar: war[0] && war[0].claimWar, agg: war[0] && war[0].aggressor, def: war[0] && war[0].defender, truce: truceTable[mySelectedFaction],
                 prelude: pre.classList.contains('active'), img: document.getElementById('claim-prelude-img').getAttribute('src'),
                 title: document.getElementById('claim-prelude-title').innerText, battle: document.getElementById('battle-overlay').classList.contains('active') };
    });
    ok('Vijayanagar refuses — and it is war', refused.war === 1 && refused.claimWar && refused.agg === '☬ Khalsa' && refused.def === '🤖 Vijayanagar', JSON.stringify(refused));
    ok('straight through my truce, which is left as it was', refused.truce === 3, String(refused.truce));
    ok('the Prepare for War painting stands first', refused.prelude && /prepareforwar\.jpg$/.test(refused.img) && /^Prepare for War$/.test(refused.title.trim()) && !refused.battle, JSON.stringify(refused));
    // the painting holds ~2.8s after the court's answer, then flies: watch for the battle
    await p.waitForFunction(() => document.getElementById('battle-overlay').classList.contains('active'), null, { timeout: 6000 }).catch(() => {});
    const flown = await p.evaluate(() => ({ fly: document.getElementById('claim-prelude').classList.contains('fly'), battle: document.getElementById('battle-overlay').classList.contains('active'),
        title: document.getElementById('battle-title').innerText }));
    ok('…then flies up as the battle rolls in', flown.battle && flown.fly && /The Battle of/.test(flown.title), JSON.stringify(flown));
    await wait(1400);
    const after = await p.evaluate(() => ({ gone: !document.getElementById('claim-prelude').classList.contains('active') }));
    ok('and the painting is gone from the stage', after.gone);
    await p.evaluate(() => { try { closeBattleOverlay(true); } catch (e) {} warClaims = null; updateWarTakingsBar && updateWarTakingsBar(); });

    console.log('\n\x1b[1m— a claim pressed on ME —\x1b[0m');
    const demand = await p.evaluate(() => {
        __clearModal();
        const before = window.__emitted.length;
        handleDividedMsg({ press: { id: 'claim-1', demander: '🤖 Vijayanagar', target: mySelectedFaction } });
        const shown = { title: document.getElementById('ev-title').innerText, art: document.getElementById('ev-art').getAttribute('src'),
                        c0: document.getElementById('ev-choice-0').innerText, c1: document.getElementById('ev-choice-1').innerText };
        resolveEventChoice(0);
        const ans = window.__emitted.slice(before).filter(e => e[0] === 'nationalEvent' && e[1] && e[1].divided && e[1].divided.answer).map(e => e[1].divided.answer);
        // and on the demander's side, the answer resolves its wait
        let got = null;
        claimWaiters['claim-2'] = v => { got = v; };
        handleDividedMsg({ answer: { id: 'claim-2', accept: false } });
        return { shown, ans, got, closed: !document.getElementById('event-modal').classList.contains('visible') };
    });
    ok('the demand arrives under the same painting', /^vijayanagar presses its claims$/i.test(demand.shown.title.trim()) && /prepareforwar\.jpg$/.test(demand.shown.art), JSON.stringify(demand.shown));
    ok('yield, or refuse', /Yield/.test(demand.shown.c0) && /Refuse/.test(demand.shown.c1), JSON.stringify(demand.shown));
    ok('my answer goes back to the table', demand.ans.length === 1 && demand.ans[0].id === 'claim-1' && demand.ans[0].accept === true && demand.closed, JSON.stringify(demand.ans));
    ok('…and an answer releases the demander\'s wait', demand.got === false, String(demand.got));

    console.log('\n\x1b[1m— the machine presses claims too —\x1b[0m');
    const machine = await p.evaluate(async () => {
        const v = '🤖 Vijayanagar';
        claimPressedAt = {};
        aiSavedConquests[v] = 6;
        const realOdds = computeWinChance, realPause = aiPause;
        computeWinChance = () => 80; aiPause = () => Promise.resolve(); aiAcceptsClaim = () => true;
        const before = window.__emitted.length;
        const pandya = __owned('🤖 Pandya').length + __owned('🤖 Orissa').length;
        // Khalsa is a human — keep the machine to its machine neighbours here
        const realTargets = claimTargetsFor;
        claimTargetsFor = f => realTargets(f).filter(t => t !== mySelectedFaction);
        await aiMaybePressClaim(v);
        claimTargetsFor = realTargets;
        computeWinChance = realOdds; aiPause = realPause; aiAcceptsClaim = window.__realAccept;
        const press = window.__emitted.slice(before).filter(e => e[0] === 'nationalEvent' && e[1] && e[1].divided && e[1].divided.press).map(e => e[1].divided.press);
        return { saved: aiSavedConquests[v], press, lost: pandya - (__owned('🤖 Pandya').length + __owned('🤖 Orissa').length) };
    });
    ok('an Indian machine with 6 saved advances presses a claim', machine.press.length === 1 && machine.press[0].demander === '🤖 Vijayanagar' && machine.saved === 3, JSON.stringify(machine));
    ok('…and takes its land when the neighbour yields', machine.lost >= 2, String(machine.lost));
    const aiRules = await p.evaluate(() => {
        const realOdds = computeWinChance;
        let strong = 0, weak = 0, even = 0;
        computeWinChance = () => 80; for (let i = 0; i < 400; i++) if (aiAcceptsClaim('a', 'b')) strong++;
        computeWinChance = () => 30; for (let i = 0; i < 400; i++) if (aiAcceptsClaim('a', 'b')) weak++;
        computeWinChance = () => 50; for (let i = 0; i < 400; i++) if (aiAcceptsClaim('a', 'b')) even++;
        computeWinChance = realOdds;
        return { strong: strong / 400, weak, even };
    });
    ok('a machine never yields to a weaker (or equal) demander', aiRules.weak === 0 && aiRules.even === 0, JSON.stringify(aiRules));
    ok('…and yields about half the time to a stronger one', aiRules.strong > 0.4 && aiRules.strong < 0.6, JSON.stringify(aiRules));

    console.log('\n\x1b[1m— a two-province crown still pays —\x1b[0m');
    const small = await p.evaluate(() => {
        const pandya = '🤖 Pandya', orissa = '🤖 Orissa';
        // Pandya keeps only its capital and Ceylon — neither touches Orissa
        __owned(pandya).forEach(rid => { if (rid !== 'region-77') __paint(orissa, '#16a085', [rid]); });
        __paint(pandya, '#8e44ad', ['region-100']);
        nationCapitals[pandya] = 'Madurai';
        const before = __owned(pandya);
        const n = yieldClaimProvinces(pandya, orissa, 3);
        return { before, n, after: __owned(pandya).filter(r => !tinyProvinces.has(r)) };
    });
    ok('a crown with its capital and one far province hands over the far one', small.n === 1 && JSON.stringify(small.after) === JSON.stringify(['region-77']), JSON.stringify(small));
    const last = await p.evaluate(() => ({ n: yieldClaimProvinces('🤖 Pandya', '🤖 Orissa', 2), left: __owned('🤖 Pandya').filter(r => !tinyProvinces.has(r)) }));
    ok('…but never its very last province', last.n === 0 && last.left.length === 1, JSON.stringify(last));

    console.log('\n\x1b[1m— Auto-Bank stands down for a claim —\x1b[0m');
    const auto = await p.evaluate(() => {
        __clearModal();
        claimPressedAt = {}; savedConquests = 5; autoBankMode = true; updateAutoBankUI();
        const can = canPressClaimNow();
        handleTurnChange(meId(), 'Me', { name: 'Khalsa', color: '#c45adb', capital: 'Lahore', flag: '☬' }, false, 777001);
        const out = { can, autoBank: autoBankMode, timer: !!autoPassTimer, banner: document.getElementById('turn-status-banner').innerText,
                      chip: document.getElementById('autobank-chip').innerText };
        savedConquests = 1; out.poor = canPressClaimNow();
        return out;
    });
    ok('with 3+ saved advances and a neighbour, a claim can be pressed', auto.can, JSON.stringify(auto));
    ok('so Auto-Bank switches itself off and nothing auto-passes', !auto.autoBank && !auto.timer && /OFF/.test(auto.chip), JSON.stringify(auto));
    ok('the turn banner says why', /press a claim/i.test(auto.banner), auto.banner);
    ok('without the advances, no claim', auto.poor === false);

    console.log('\n\x1b[1m— the Indian dice —\x1b[0m');
    const dice = await p.evaluate(() => {
        const before = ['☬ Khalsa', '🤖 Vijayanagar', '🤖 Pandya', '🤖 Orissa'].map(f => !!traitEffects(f).diceUp);
        const v = '🤖 Vijayanagar'; displayNameOverrides[v] = 'Bharat';
        const t = traitEffects(v); const after = { dice: !!t.diceUp, off: t.offenseMult, def: t.defenseMult }; delete displayNameOverrides[v];
        return { before, after };
    });
    ok('the Indian crowns roll plain dice while India is divided', dice.before.every(x => !x), JSON.stringify(dice));
    ok('Bharat: plain dice, +10% offence and +10% defence', !dice.after.dice && Math.abs(dice.after.off - 1.1) < 1e-9 && Math.abs(dice.after.def - 1.1) < 1e-9, JSON.stringify(dice));

    console.log('\n\x1b[1m— the war chest —\x1b[0m');
    const deck = await p.evaluate(() => {
        const ids = f => buildEventDeck(buildEventCtx(f)).map(c => c.id).filter(id => /^ind_/.test(id));
        const cards = buildEventDeck(buildEventCtx(mySelectedFaction)).filter(c => /^ind_/.test(c.id));
        const allUp = cards.every(c => c.choices.every(ch => ch && (ch.fx.advances || 0) > 0 && !(ch.fx.unrest > 0) && !(ch.fx.mods || []).some(m => m.power < 0)));
        let indianDraws = 0;
        const d = buildEventDeck(buildEventCtx(mySelectedFaction));
        for (let i = 0; i < 400; i++) if (/^ind_/.test(drawEventCard(d).id)) indianDraws++;
        return { mine: ids(mySelectedFaction), afg: ids('🤖 Afghanistan'), allUp, share: indianDraws / 400 };
    });
    ok('the Indian crowns are dealt four war-chest cards', deck.mine.length === 4, JSON.stringify(deck.mine));
    ok('…Afghanistan none', deck.afg.length === 0, JSON.stringify(deck.afg));
    ok('every choice on them banks advances, and none costs anything', deck.allUp);
    ok('they come up most of the time', deck.share > 0.55, String(deck.share));
    const heads = await p.evaluate(() => {
        __clearModal();
        const titles = buildEventDeck(buildEventCtx(mySelectedFaction)).filter(c => /^ind_/.test(c.id)).map(c => c.title);
        const shown = ['⚔️ The Rise of Timur', '🏴󠁧󠁢󠁥󠁮󠁧󠁿 Rule Britannia', '🇬🇧 Rule Britannia', '☦️ City of the World’s Desire'].map(evTitleText);
        fireCeremonyCard('🧱 A Great Wall', 'x', 'ok', null, null);
        const card = document.getElementById('ev-title').innerText;
        __clearModal();
        return { titles, shown, card };
    });
    ok('no emoji beside any event name', heads.titles.every(t => /^[A-Z]/.test(t)) && JSON.stringify(heads.shown) === JSON.stringify(['The Rise of Timur', 'Rule Britannia', 'Rule Britannia', 'City of the World’s Desire']) && /^a great wall$/i.test(heads.card.trim()), JSON.stringify(heads));

    console.log('\n\x1b[1m— the save carries it —\x1b[0m');
    const snap = await p.evaluate(() => { const s = serializeGameState(); return s && { divided: !!s.divided, done: s.dividedDone }; }).catch(() => null);
    ok('a rejoining screen keeps the situation', snap && snap.divided && snap.done === false, JSON.stringify(snap));

    console.log('\n\x1b[1m— India Triumphant —\x1b[0m');
    const formed = await p.evaluate(() => {
        __clearModal(); closeDividedScreen(true);
        applyNationalEvent({ faction: mySelectedFaction, title: '🕉️ BHARAT UNITED', choiceLabel: 'An empire is proclaimed', mods: [], formTransform: { title: 'Bharat', color: '#ff9933' } });
        updateDividedBanner();
        return { on: !!landDivided, done: landDividedDone, banner: document.getElementById('divided-banner-wrapper').classList.contains('active'), art: FORMATION_ART['Bharat'] && FORMATION_ART['Bharat'].art,
                 log: document.getElementById('event-log-body').innerText.slice(0, 600) };
    });
    await wait(900);
    const card = await p.evaluate(() => {
        const real = getNationPower; getNationPower = () => 120;
        const t = displayTitleOf(mySelectedFaction); getNationPower = real;
        return { title: document.getElementById('ev-title').innerText, art: document.getElementById('ev-art').getAttribute('src'), elevated: t, flag: flagSrcOf(mySelectedFaction) };
    });
    ok('Bharat ends the situation, and the ribbon is rolled up', !formed.on && formed.done && !formed.banner, JSON.stringify(formed));
    ok('the chronicle says India Triumphant', /INDIA TRIUMPHANT/.test(formed.log), formed.log.slice(0, 200));
    ok('the proclamation shows the India Triumphant painting', /^india triumphant$/i.test(card.title.trim()) && /indiatriumphant\.jpg$/.test(card.art), JSON.stringify(card));
    ok('at a hundred power, Bharat Samrajya — still under the tricolour', card.elevated === 'Bharat Samrajya' && /\/in\.png$/.test(card.flag || ''), JSON.stringify(card));

    console.log('\n\x1b[1m— the Congress sits in Beijing\'s painting here —\x1b[0m');
    const hall = await p.evaluate(() => {
        __clearModal();
        congress = null; congressDone = false;
        congressConvene('Delhi', [mySelectedFaction, '🤖 Pandya', '🤖 Orissa']);
        const out = { art: document.getElementById('ev-art').getAttribute('src'), text: document.getElementById('ev-text').innerText };
        __clearModal(); congress = null;
        return out;
    });
    ok('the Congress of Beijing painting, and the courts of Asia', /congressofbeijing\.jpg$/.test(hall.art) && /every court in Asia/.test(hall.text), JSON.stringify(hall));
    const paper = await p.evaluate(async () => {
        // the whole chart on the table: the paper is cut to Asia's tall shape
        const wrap = buildHallMap();
        document.getElementById('congress-overlay').classList.add('active');
        await new Promise(r => setTimeout(r, 300));
        const svg = wrap.querySelector('svg');
        const vb = svg.getAttribute('viewBox').split(/[\s,]+/).map(Number);
        const r = svg.getBoundingClientRect();
        const out = { fit: wrap.classList.contains('fit'), drawn: +(r.width / r.height).toFixed(3), chart: +(vb[2] / vb[3]).toFixed(3) };
        document.getElementById('congress-overlay').classList.remove('active');
        return out;
    });
    ok('the Congress paper takes the chart\'s own shape — no empty sides', paper.fit && Math.abs(paper.drawn - paper.chart) / paper.chart < 0.03, JSON.stringify(paper));

    console.log('\n\x1b[1m— a crown reborn paints its spoils in its new colour —\x1b[0m');
    const colour = await p.evaluate(() => {
        const v = '🤖 Vijayanagar', k = '☬ Khalsa';
        __paint(v, '#faa20a', ['region-46', 'region-311']);
        __paint(k, '#c45adb', ['region-319', 'region-61']);
        recolorFaction(v, '#ff9933');                       // reborn as Bharat mid-turn…
        transferProvinces(k, v, '#faa20a', 2);              // …a war declared with the old colour on its papers
        const taken = ['region-319', 'region-61'].filter(r => localClaimedProvinces[r] && localClaimedProvinces[r].owner === v);
        return { taken: taken.length, colours: taken.map(r => localClaimedProvinces[r].color) };
    });
    ok('Bharat\'s spoils wear Bharat\'s colour, not the banner it put away', colour.taken >= 1 && colour.colours.every(c => c.toLowerCase() === '#ff9933'), JSON.stringify(colour));

    ok('no page errors through the whole run', errs.length === 0, errs.slice(0, 3).join(' / '));
    console.log(`\n\x1b[1m${pass} passed, ${fail} failed\x1b[0m`);
    await b.close();
    process.exit(fail ? 1 : 0);
})().catch(e => { console.error('BLEW UP', e); process.exit(2); });
