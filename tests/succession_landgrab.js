// ✂️ THE SPANISH SUCCESSION IS A LAND GRAB. Built to the report: "about 75% of
// the time one country blocks off Spain from the rest and takes everything…
// Instead they should take the ones closest to them… the winner gets a bit
// more land than the others… if only one country borders Spain it takes 50%
// and the rest becomes the Provisional Spanish Government."
const { chromium } = require('playwright-core');
const chromePath = require('./_chrome');
let pass = 0, fail = 0;
const ok = (n, c, e = '') => {
    if (c) { pass++; console.log(`  \x1b[32m✔\x1b[0m ${n}`); }
    else { fail++; console.log(`  \x1b[31m✘ ${n}\x1b[0m${e ? '  → ' + e : ''}`); }
};
const wait = ms => new Promise(r => setTimeout(r, ms));

async function board(b, withNeighbours) {
    const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
    const errs = []; p.on('pageerror', e => { if (!/Panzoom/.test(e.message)) errs.push(e.message); });
    await p.goto('http://localhost:3100/index.html', { waitUntil: 'domcontentloaded' });
    await p.waitForTimeout(900);
    await p.evaluate((withNeighbours) => {
        document.getElementById('game-screen').classList.remove('hidden');
        selectPresetNation('France', '#3b1cd6', '🇫🇷');
        mySelectedCapital = 'Paris';
        const seats = [
            { id: 'seat_1', name: 'Me', isHost: true, isAI: false, nation: { name: 'France', color: '#3b1cd6', capital: 'Paris', flag: '🇫🇷' } },
            { id: 'ai_1', name: '🤖 Spain', isHost: false, isAI: true, nation: { name: 'Spain', color: '#e0d01d', capital: 'Madrid', flag: '🇪🇸' } }
        ];
        if (withNeighbours) seats.push(
            { id: 'ai_2', name: '🤖 Portugal', isHost: false, isAI: true, nation: { name: 'Portugal', color: '#4cd137', capital: 'Lisboa', flag: '🇵🇹' } },
            { id: 'ai_3', name: '🤖 Morocco', isHost: false, isAI: true, nation: { name: 'Morocco', color: '#c23616', capital: 'Casablanca', flag: '🇲🇦' } });
        initializeTheaterMap('Europe', seats, 'seat_1', false);
        amIHost = true;
    }, withNeighbours);
    await p.waitForTimeout(3000);
    await p.evaluate((withNeighbours) => {
        window.__paint = (f, c, list) => list.forEach(rid => {
            if (!document.getElementById(rid)) return;
            localClaimedProvinces[rid] = { owner: f, color: c };
            applyProvinceToNation(rid, c, f);
            if (f === mySelectedFaction && !myOwnedProvinces.includes(rid)) myOwnedProvinces.push(rid);
        });
        window.__owned = f => Object.keys(localClaimedProvinces).filter(r => localClaimedProvinces[r].owner === f).sort();
        __paint('🤖 Spain', '#e0d01d', FORMABLE_REQUIREMENTS['Hispania'].slice());
        __paint('🇫🇷 France', '#3b1cd6', ['region-76', 'region-86', 'region-97', 'region-95', 'region-445']);
        nationCapitals['🤖 Spain'] = 'Madrid';
        if (withNeighbours) {
            __paint('🤖 Portugal', '#4cd137', REBEL_AREAS['Portugal'].slice());
            __paint('🤖 Morocco', '#c23616', ['region-65', 'region-82', 'region-93']);
            nationCapitals['🤖 Portugal'] = 'Lisboa';
            nationCapitals['🤖 Morocco'] = 'Casablanca';
        }
        succession = { spain: '🤖 Spain', ticksLeft: 3 };
        updateSuccessionBanner();
    }, withNeighbours);
    return { p, errs };
}

(async () => {
    const b = await chromium.launch({ executablePath: chromePath() });

    console.log('\n\x1b[1m— three crowns border Spain: the realm is carved by nearness —\x1b[0m');
    const A = await board(b, true);
    const before = await A.p.evaluate(() => ({
        spain: __owned('🤖 Spain').length, fr: __owned('🇫🇷 France').length, pt: __owned('🤖 Portugal').length, ma: __owned('🤖 Morocco').length,
        takers: getBorderingNationsFor('🤖 Spain', __owned('🤖 Spain')).sort()
    }));
    ok('Spain holds a real realm', before.spain >= 8, String(before.spain));
    ok('Portugal and Morocco sit at the table with France', before.takers.includes('🤖 Portugal') && before.takers.includes('🤖 Morocco'), JSON.stringify(before.takers));

    const plan = await A.p.evaluate(() => {
        const all = __owned('🤖 Spain');
        const takers = ['🇫🇷 France', '🤖 Morocco', '🤖 Portugal'];
        const a = planSuccessionCarve('🤖 Spain', '🇫🇷 France', takers, all);
        const b2 = planSuccessionCarve('🤖 Spain', '🇫🇷 France', takers, all);
        const counts = {}; all.forEach(r => { if (a.assign[r]) counts[a.assign[r]] = (counts[a.assign[r]] || 0) + 1; });
        return { same: JSON.stringify(a) === JSON.stringify(b2), taken: a.taken, counts, rump: a.rump.length,
                 n: all.length, main: all.filter(r => !tinyProvinces.has(r)).length, assign: a.assign };
    });
    ok('the plan is deterministic', plan.same);
    ok('nothing is left over when neighbours sit at the table', plan.rump === 0, String(plan.rump));
    ok('the victor takes the largest share', plan.taken['🇫🇷 France'] >= Math.max(plan.taken['🤖 Morocco'] || 0, plan.taken['🤖 Portugal'] || 0), JSON.stringify(plan.taken));
    ok('…but never past 60% of the mainland', plan.taken['🇫🇷 France'] <= Math.ceil(plan.main * 0.6), JSON.stringify([plan.taken, plan.main]));
    ok('the others are not shut out', (plan.taken['🤖 Morocco'] || 0) >= 1 && (plan.taken['🤖 Portugal'] || 0) >= 1, JSON.stringify(plan.taken));
    const aragonToFrance = ['region-423', 'region-75', 'region-100'].every(r => !(r in plan.assign) || plan.assign[r] === '🇫🇷 France');
    ok('Aragon goes to France', aragonToFrance, JSON.stringify(['region-423', 'region-75', 'region-100'].map(r => plan.assign[r])));
    ok('Eastern Andalucía goes to Morocco, across the strait', plan.assign['region-84'] === '🤖 Morocco', String(plan.assign['region-84']));
    ok('Western Andalucía to Portugal, its land neighbour', plan.assign['region-90'] === '🤖 Portugal', String(plan.assign['region-90']));

    // the hook: a claimant's victory on the field runs the grab
    await A.p.evaluate(() => applyBattleResult({ aggressor: '🇫🇷 France', defender: '🤖 Spain', attackerWon: true }));
    const armed = await A.p.evaluate(() => ({ succession, done: successionDone, hold: hallSceneHold, kneeling: Object.keys(vassalOf).length }));
    ok('the crisis is over the moment the realm breaks', armed.succession === null && armed.done === true);
    ok('nobody kneels — no vassal is made', armed.kneeling === 0);
    ok('the turns hold for the scene', armed.hold === true);
    console.log('  (the battle clears, the hall opens, the ink flows — ~20s)');
    await wait(9600);
    const scene = await A.p.evaluate(() => ({
        open: document.getElementById('congress-overlay').classList.contains('active'),
        title: document.getElementById('congress-title').innerText
    }));
    ok('the partition is shown at the table', scene.open && /Partition of Spain/.test(scene.title), JSON.stringify(scene));
    await wait(8500);
    const after = await A.p.evaluate(() => ({
        spain: __owned('🤖 Spain').length,
        dead: eliminatedNations.has('🤖 Spain'),
        fr: __owned('🇫🇷 France').length, pt: __owned('🤖 Portugal').length, ma: __owned('🤖 Morocco').length,
        frList: __owned('🇫🇷 France'),
        ledgerOk: __owned('🇫🇷 France').every(r => myOwnedProvinces.includes(r)),
        ledgerMissing: __owned('🇫🇷 France').filter(r => !myOwnedProvinces.includes(r)),
    }));
    ok('no Spain is left', after.spain === 0 && after.dead === true, JSON.stringify([after.spain, after.dead]));
    ok('France holds its share', after.fr === before.fr + plan.counts['🇫🇷 France'], JSON.stringify([after.fr, plan.counts, after.frList.filter(r => plan.assign[r] !== '🇫🇷 France')]));
    ok('…and my own ledger knows it (so the new land can reach into wars)', after.ledgerOk, JSON.stringify(after.ledgerMissing));
    ok('Portugal holds its share', after.pt === before.pt + plan.counts['🤖 Portugal'], JSON.stringify([after.pt, plan.counts]));
    ok('Morocco holds its share', after.ma === before.ma + plan.counts['🤖 Morocco'], JSON.stringify([after.ma, plan.counts]));
    await wait(11000);
    const card = await A.p.evaluate(() => {
        const t = document.getElementById('ev-title');
        return t ? t.innerText : '';
    });
    ok('the victor is handed the inheritance card', /Spanish Inheritance/i.test(card), card);
    ok('no page errors (three crowns)', A.errs.length === 0, A.errs.slice(0, 3).join(' / '));
    await A.p.close();

    console.log('\n\x1b[1m— France alone: the nearest half, and a Provisional Spanish Government —\x1b[0m');
    const B = await board(b, false);
    const solo = await B.p.evaluate(() => {
        const all = __owned('🤖 Spain');
        const a = planSuccessionCarve('🤖 Spain', '🇫🇷 France', ['🇫🇷 France'], all);
        return { n: all.length, main: all.filter(r => !tinyProvinces.has(r)).length, fr: a.taken['🇫🇷 France'], rump: a.rump, assign: a.assign,
                 islands: all.filter(r => tinyProvinces.has(r)), parents: Object.fromEntries(all.filter(r => tinyProvinces.has(r)).map(r => [r, islandParentOf[r] || null])) };
    });
    ok('the victor takes half the mainland', solo.fr === Math.round(solo.main * 0.5), JSON.stringify([solo.fr, solo.main]));
    const north = ['region-423', 'region-75', 'region-100', 'region-130'];
    ok('…the nearest half: Aragon, Valencia, Catalonia, Navarre', north.every(r => solo.assign[r] === '🇫🇷 France'), JSON.stringify(north.map(r => solo.assign[r])));
    ok('…and Andalucía stays Spanish', ['region-84', 'region-90'].every(r => solo.rump.includes(r)), JSON.stringify(solo.rump));
    ok('…and the islets go with their mainland', solo.islands.every(r => (solo.assign[r] || null) === (solo.parents[r] ? solo.assign[solo.parents[r]] || null : null)), JSON.stringify(solo.islands));
    await B.p.evaluate(() => runSuccessionLandGrab('🤖 Spain', '🇫🇷 France'));
    console.log('  (~17s)');
    await wait(16500);
    const rump = await B.p.evaluate(() => {
        const sp = '🤖 Spain';
        const t = traitEffects(sp);
        return {
            left: __owned(sp).length, dead: eliminatedNations.has(sp), list: __owned(sp), grab: window.__lastSuccessionGrab && { takers: __lastSuccessionGrab.takers, rump: __lastSuccessionGrab.plan.rump },
            name: displayNameOverrides[sp], title: displayTitleOf(sp),
            off: t.offenseMult, def: t.defenseMult,
            capital: nationCapitals[sp],
            capitalHeld: (() => { const c = cityData.find(x => x.name === nationCapitals[sp]); return !!c && localClaimedProvinces[c.regionId] && localClaimedProvinces[c.regionId].owner === sp; })(),
            colour: getFactionColor(sp), flag: flagSrcOf(sp),
            rows: (permanentBuffs[sp] && permanentBuffs[sp].rows || []).map(r => r.label)
        };
    });
    ok('Spain survives', rump.left === solo.rump.length && rump.dead === false, JSON.stringify([rump.left, solo.rump.length, rump.dead, solo.fr, solo.main, solo.n, solo.rump, rump.list, rump.grab]));
    ok('as the Provisional Spanish Government', rump.name === 'Provisional Spanish Government' && rump.title === 'Provisional Spanish Government', JSON.stringify([rump.name, rump.title]));
    ok('at −30% in every war', Math.abs(rump.off - 0.7) < 1e-9 && Math.abs(rump.def - 0.7) < 1e-9, JSON.stringify([rump.off, rump.def]));
    ok('with the reason on its dossier', rump.rows.some(l => /Provisional/.test(l)), JSON.stringify(rump.rows));
    ok('its capital is a city it still holds', !!rump.capital && rump.capitalHeld, JSON.stringify([rump.capital, rump.capitalHeld]));
    ok('still under the Spanish flag', /\/es\.png$/.test(rump.flag || ''), String(rump.flag));
    ok('no page errors (alone)', B.errs.length === 0, B.errs.slice(0, 3).join(' / '));

    console.log('\n\x1b[1m— the Ottomans win from Tripoli: the African coast first, not a foothold\'s hinterland —\x1b[0m');
    const C = await board(b, true);
    const ott = await C.p.evaluate(() => {
        const ot = '🤖 The Ottomans';
        nationCapitals[ot] = 'Istanbul';
        __paint('🤖 Spain', '#e0d01d', REBEL_AREAS['Morocco'].concat(REBEL_AREAS['Algiers']));
        __paint(ot, '#3dab2e', REBEL_AREAS['Tunis'].concat(['region-84']));   // Tunis, and one foothold in Eastern Andalucía
        // Morocco and Portugal sit this one out: the Ottomans and France are the only crowns at the table
        __paint('🤖 Spain', '#e0d01d', __owned('🤖 Morocco').concat(__owned('🤖 Portugal')));
        delete nationCapitals['🤖 Morocco']; delete nationCapitals['🤖 Portugal'];
        const all = __owned('🤖 Spain');
        const takers = [ot].concat(getBorderingNationsFor('🤖 Spain', all).filter(f => f !== ot && f !== '🤖 Spain' && !isRebelFaction(f)).sort());
        const a = planSuccessionCarve('🤖 Spain', ot, takers, all);
        const africa = REBEL_AREAS['Morocco'].concat(REBEL_AREAS['Algiers']).filter(r => all.includes(r));
        const iberia = FORMABLE_REQUIREMENTS['Hispania'].filter(r => all.includes(r) && !tinyProvinces.has(r));
        return { takers, taken: a.taken, main: all.filter(r => !tinyProvinces.has(r)).length,
                 africaToOttomans: africa.filter(r => a.assign[r] === ot).length, africa: africa.length,
                 iberiaToOttomans: iberia.filter(r => a.assign[r] === ot).length,
                 iberiaToFrance: iberia.filter(r => a.assign[r] === '🇫🇷 France').length };
    });
    ok('the Ottomans and France sit at the table', ott.takers.length === 2 && ott.takers.includes('🤖 The Ottomans') && ott.takers.includes('🇫🇷 France'), JSON.stringify(ott.takers));
    ok('the whole African coast goes to the Ottomans', ott.africaToOttomans === ott.africa && ott.africa >= 6, JSON.stringify([ott.africaToOttomans, ott.africa]));
    ok('…and more of Africa than of Iberia', ott.iberiaToOttomans < ott.africaToOttomans, JSON.stringify([ott.iberiaToOttomans, ott.africaToOttomans]));
    ok('France takes the north', ott.iberiaToFrance >= 4, JSON.stringify([ott.iberiaToFrance, ott.taken]));
    ok('the victor stays under its cap', ott.taken['🤖 The Ottomans'] <= Math.ceil(ott.main * 0.6), JSON.stringify([ott.taken, ott.main]));
    ok('no page errors (Ottomans)', C.errs.length === 0, C.errs.slice(0, 3).join(' / '));

    console.log(`\n\x1b[1m${pass} passed, ${fail} failed\x1b[0m`);
    await b.close();
    process.exit(fail ? 1 : 0);
})().catch(e => { console.error('BLEW UP', e); process.exit(2); });
