// 🦅 ROME IS ITALY'S ROAD — Rome's old writ runs through Iberia, so Spain could
// proclaim Imperium Romanum outright, or climb to it from Hispania, and in the
// simulations it did far too often. Spain keeps Hispania; Rome stays open to
// Italy (and to the other crowns that may reach for it).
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
        selectPresetNation('Spain', '#e0d01d', '🇪🇸');
        mySelectedCapital = 'Madrid';
        initializeTheaterMap('Europe', [
            { id: 'seat_1', name: 'Me', isHost: true, isAI: false, nation: { name: 'Spain', color: '#e0d01d', capital: 'Madrid', flag: '🇪🇸' } },
            { id: 'ai_1', name: '🤖 Italy', isHost: false, isAI: true, nation: { name: 'Italy', color: '#2ecc71', capital: 'Rome', flag: '🇮🇹' } },
            { id: 'ai_2', name: '🤖 Portugal', isHost: false, isAI: true, nation: { name: 'Portugal', color: '#4cd137', capital: 'Lisbon', flag: '🇵🇹' } }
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
    });
    await p.waitForTimeout(3000);

    console.log('\n\x1b[1m— Spain holds all of Rome\'s old writ —\x1b[0m');
    const spain = await p.evaluate(() => {
        const me = mySelectedFaction, rome = FORMABLE_REQUIREMENTS['Imperium Romanum'], hisp = FORMABLE_REQUIREMENTS['Hispania'];
        const withLeaders = rids => Array.from(new Set(rids.flatMap(r => [r, mergedLeaderOf[r]].concat(MERGED_GROUPS[r] || []).filter(Boolean))));
        __paint(me, '#e0d01d', withLeaders(rome.concat(hisp)));
        const madridInRome = rome.includes(capitalRegionOf(me));
        const plain = formableCandidatesFor(me).map(c => c.title + ' ' + c.prog.held + '/' + c.prog.needed);
        checkFormableBanner();
        const banner = myFormableReady;
        displayNameOverrides[me] = 'Hispania'; delete rawNameCache[me];
        const asHispania = formableCandidatesFor(me).map(c => c.title);
        delete displayNameOverrides[me]; delete rawNameCache[me];
        return { madridInRome, plain, banner, asHispania, held: formableProgress(me, 'Imperium Romanum') };
    });
    ok('Madrid really does sit inside Rome\'s roll call (this was the hole)', spain.madridInRome, JSON.stringify(spain));
    ok('Spain, holding every province of Rome, is not offered Imperium Romanum — Hispania is', !spain.plain.some(t => /^Imperium Romanum/.test(t)) && spain.plain.some(t => /^Hispania/.test(t)) && spain.banner !== 'Imperium Romanum', JSON.stringify(spain));
    ok('a Hispania can no longer climb to Rome', !spain.asHispania.includes('Imperium Romanum'), JSON.stringify(spain.asHispania));

    console.log('\n\x1b[1m— Italy\'s road stays open —\x1b[0m');
    const italy = await p.evaluate(() => {
        const it = '🤖 Italy', rome = FORMABLE_REQUIREMENTS['Imperium Romanum'];
        const withLeaders = rids => Array.from(new Set(rids.flatMap(r => [r, mergedLeaderOf[r]].concat(MERGED_GROUPS[r] || []).filter(Boolean))));
        __paint(it, '#2ecc71', withLeaders(rome));
        const it_c = formableCandidatesFor(it).map(c => c.title + ' ' + c.prog.held + '/' + c.prog.needed);
        // the other climbers keep their road too
        const ladders = { byz: FORMABLE_UPGRADES['Byzantine Empire'], hre: FORMABLE_UPGRADES['Holy Roman Empire'], ggc: FORMABLE_UPGRADES['Grand German Confederation'] };
        return { it_c, ladders };
    });
    ok('Italy holding Rome\'s writ may proclaim Imperium Romanum', italy.it_c.some(t => /^Imperium Romanum/.test(t)), JSON.stringify(italy.it_c));
    ok('Byzantium, the Holy Romans and the Confederation may still climb to Rome', ['byz', 'hre', 'ggc'].every(k => (italy.ladders[k] || []).includes('Imperium Romanum')), JSON.stringify(italy.ladders));

    ok('no page errors through the whole run', errs.length === 0, errs.slice(0, 3).join(' / '));
    console.log(`\n\x1b[1m${pass} passed, ${fail} failed\x1b[0m`);
    await b.close();
    process.exit(fail ? 1 : 0);
})().catch(e => { console.error('BLEW UP', e); process.exit(2); });
