// 👑 THE VICTOR'S CLAIM — whoever wins Spain's crown in the Succession chooses
// their provinces BEFORE the neighbours carve. Built to the report: "a player
// will take over spain, but the AI takes over another part that is more
// valuable... if the player defeats spain, they should be able to choose which
// territories they take before the AI do."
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
        selectPresetNation('France', '#3b1cd6', '🇫🇷');
        mySelectedCapital = 'Paris';
        initializeTheaterMap('Europe', [
            { id: 'seat_1', name: 'Me', isHost: true, isAI: false, nation: { name: 'France', color: '#3b1cd6', capital: 'Paris', flag: '🇫🇷' } },
            { id: 'ai_1', name: '🤖 Spain', isHost: false, isAI: true, nation: { name: 'Spain', color: '#e0d01d', capital: 'Madrid', flag: '🇪🇸' } },
            { id: 'ai_2', name: '🤖 Portugal', isHost: false, isAI: true, nation: { name: 'Portugal', color: '#4cd137', capital: 'Lisboa', flag: '🇵🇹' } },
            { id: 'ai_3', name: '🤖 Morocco', isHost: false, isAI: true, nation: { name: 'Morocco', color: '#c23616', capital: 'Casablanca', flag: '🇲🇦' } }
        ], 'seat_1', false);
        amIHost = true;
    });
    await p.waitForTimeout(3000);

    // ---- the board: Spain holds Iberia, France and two machines ring it ----
    const board = await p.evaluate(() => {
        const paint = (f, c, list) => list.forEach(rid => {
            if (!document.getElementById(rid)) return;
            localClaimedProvinces[rid] = { owner: f, color: c };
            applyProvinceToNation(rid, c, f);
            if (f === mySelectedFaction && !myOwnedProvinces.includes(rid)) myOwnedProvinces.push(rid);
        });
        const iberia = FORMABLE_REQUIREMENTS['Hispania'].slice();
        paint('🤖 Spain', '#e0d01d', iberia);
        // France sits on the far side of the Pyrenees; the machines ring the rest
        paint('🇫🇷 France', '#3b1cd6', ['region-76', 'region-86', 'region-97', 'region-95', 'region-445']);
        paint('🤖 Portugal', '#4cd137', ['region-98', 'region-129', 'region-114']);
        paint('🤖 Morocco', '#c23616', ['region-65', 'region-82', 'region-93']);
        nationCapitals['🤖 Portugal'] = 'Lisboa';
        nationCapitals['🤖 Morocco'] = 'Casablanca';
        nationCapitals['🤖 Spain'] = 'Madrid';
        const owned = Object.keys(localClaimedProvinces).filter(r => localClaimedProvinces[r].owner === '🤖 Spain');
        return { spain: owned.length, takers: getBorderingNationsFor('🤖 Spain', owned) };
    });
    ok('Spain holds a real realm', board.spain >= 8, String(board.spain));
    ok('and machine neighbours are at the table', board.takers.filter(t => /🤖/.test(t)).length >= 1, JSON.stringify(board.takers));

    console.log('\n\x1b[1m— the player wins the crown: the CLAIM phase opens first —\x1b[0m');
    const opened = await p.evaluate(() => {
        succession = { spain: '🤖 Spain', ticksLeft: 2 };
        openPartitionSession('🤖 Spain', '🇫🇷 France');
        return {
            phase: partition && partition.phase,
            myPicks: partition && partition.myPicks,
            keep: partition && partition.keep,
            carve: partition && Object.values(partition.shares).reduce((a, x) => a + x, 0),
            all: partition && partition.all.length,
            overlord: partition && partition.overlord,
            btn: (document.getElementById('congress-ready-btn').innerText || ''),
            btnEnabled: !document.getElementById('congress-ready-btn').disabled,
            sub: document.getElementById('congress-sub').innerText
        };
    });
    ok('the session opens in the CLAIM phase', opened.phase === 'claim', String(opened.phase));
    ok('the victor — the player — is the one holding the pen', opened.overlord === '🇫🇷 France', String(opened.overlord));
    ok('and is allotted the whole keep to mark', opened.myPicks === opened.keep && opened.keep > 0,
        `${opened.myPicks} of ${opened.keep}`);
    ok('keep + carve accounts for the whole realm', opened.keep + opened.carve === opened.all,
        `${opened.keep}+${opened.carve} vs ${opened.all}`);
    ok('the subtitle says the player chooses first', /choose FIRST/i.test(opened.sub), opened.sub);
    ok('Ready is live immediately — marking is a right, not a chore', opened.btnEnabled === true);
    ok('and it reads as sealing a claim', /SEAL MY CLAIM/i.test(opened.btn), opened.btn);

    console.log('\n\x1b[1m— and the machines DO NOT touch the map while it is open —\x1b[0m');
    await wait(6000);   // the old build had the AI carving at 2.6s
    const during = await p.evaluate(() => ({
        phase: partition && partition.phase,
        stillSpanish: Object.keys(localClaimedProvinces).filter(r => localClaimedProvinces[r].owner === '🤖 Spain').length,
        portugalGrew: Object.keys(localClaimedProvinces).filter(r => localClaimedProvinces[r].owner === '🤖 Portugal').length,
        moroccoGrew: Object.keys(localClaimedProvinces).filter(r => localClaimedProvinces[r].owner === '🤖 Morocco').length
    }));
    ok('six seconds in, the claim phase still stands', during.phase === 'claim', String(during.phase));
    ok('Spain has lost NOT ONE province to the machines yet',
        during.stillSpanish === board.spain, `${during.stillSpanish} of ${board.spain}`);
    ok('Portugal has taken nothing', during.portugalGrew === 3, String(during.portugalGrew));
    ok('Morocco has taken nothing', during.moroccoGrew === 3, String(during.moroccoGrew));

    console.log('\n\x1b[1m— the player marks the land they actually want —\x1b[0m');
    const marked = await p.evaluate(() => {
        // pick the richest provinces on the board — the ones the AI used to snatch
        const pool = partition.all.filter(r => localClaimedProvinces[r] && localClaimedProvinces[r].owner === '🤖 Spain');
        const ranked = pool.slice().sort((a, c) => partitionProvinceValue(c) - partitionProvinceValue(a));
        const want = ranked.slice(0, Math.min(4, partition.myPicks));
        want.forEach(rid => partitionClaimPick(rid));
        window.__prot = want;   // remembered for after the table closes
        return {
            want,
            protectedCount: partition.protectedSet.size,
            picksLeft: partition.myPicks,
            stillSpanish: want.every(r => localClaimedProvinces[r].owner === '🤖 Spain'),
            goldGone: want.every(r => !partitionPickSet.has(r)),
            painted: document.querySelectorAll('#congress-map-wrap .partition-keep-tint').length
        };
    });
    ok('the marks register', marked.protectedCount === marked.want.length, `${marked.protectedCount}/${marked.want.length}`);
    ok('each mark spends one of the allotment', marked.picksLeft === opened.keep - marked.want.length,
        `${marked.picksLeft} left of ${opened.keep}`);
    ok('a marked province does NOT change hands — it stays with the kneeling crown',
        marked.stillSpanish === true);
    ok('and can not be marked twice', marked.goldGone === true);
    ok('the chart shows the claim in crown gold', marked.painted === marked.want.length,
        `${marked.painted} tints`);

    console.log('\n\x1b[1m— sealing the claim opens the carving —\x1b[0m');
    const sealed = await p.evaluate(() => {
        document.getElementById('congress-ready-btn').click();
        return { phase: partition && partition.phase, sub: document.getElementById('congress-sub').innerText };
    });
    ok('the phase turns to the carve', sealed.phase === 'carve', String(sealed.phase));

    await wait(9000);   // the machines take their shares
    const after = await p.evaluate(() => {
        return {
            open: !!partition,
            protectedHeld: window.__prot.every(r => localClaimedProvinces[r].owner === '🤖 Spain'),
            protectedOwners: window.__prot.map(r => localClaimedProvinces[r].owner),
            spainLeft: Object.keys(localClaimedProvinces).filter(r => localClaimedProvinces[r].owner === '🤖 Spain').length,
            portugal: Object.keys(localClaimedProvinces).filter(r => localClaimedProvinces[r].owner === '🤖 Portugal').length,
            morocco: Object.keys(localClaimedProvinces).filter(r => localClaimedProvinces[r].owner === '🤖 Morocco').length
        };
    }).catch(() => null);
    ok('the machines carved once the claim was sealed',
        after && (after.portugal > 3 || after.morocco > 3),
        after ? `Portugal ${after.portugal}, Morocco ${after.morocco}` : 'no read');
    ok('but EVERY province the player marked is still theirs to inherit',
        after && after.protectedHeld === true, after ? JSON.stringify(after.protectedOwners) : 'no read');

    console.log('\n\x1b[1m— a MACHINE victor claims by the same right —\x1b[0m');
    const aiVictor = await p.evaluate(async () => {
        // fresh board: Portugal wins the crown, the player is merely a neighbour
        partition = null;
        const paint = (f, c, list) => list.forEach(rid => {
            if (!document.getElementById(rid)) return;
            localClaimedProvinces[rid] = { owner: f, color: c };
            applyProvinceToNation(rid, c, f);
        });
        paint('🤖 Spain', '#e0d01d', FORMABLE_REQUIREMENTS['Hispania'].slice());
        paint('🇫🇷 France', '#3b1cd6', ['region-76', 'region-86', 'region-97', 'region-95', 'region-445']);
        paint('🤖 Portugal', '#4cd137', ['region-98', 'region-129', 'region-114']);
        paint('🤖 Morocco', '#c23616', ['region-65', 'region-82', 'region-93']);
        succession = { spain: '🤖 Spain', ticksLeft: 2 };
        openPartitionSession('🤖 Spain', '🤖 Portugal');
        const openedAs = partition && partition.phase;
        const myPicks = partition && partition.myPicks;
        await new Promise(r => setTimeout(r, 4000));   // the machine marks at ~2.6s
        return {
            openedAs, myPicks,
            marked: partition ? partition.protectedSet.size : -1,
            keep: partition ? partition.keep : -1,
            phaseNow: partition ? partition.phase : 'closed'
        };
    });
    ok('a machine victor also opens in the claim phase', aiVictor.openedAs === 'claim', String(aiVictor.openedAs));
    ok('a player who is NOT the victor gets no pen in that phase', aiVictor.myPicks === 0, String(aiVictor.myPicks));
    ok('the machine marks its own keep', aiVictor.marked > 0, `${aiVictor.marked} of ${aiVictor.keep}`);
    ok('…and does not over-claim', aiVictor.marked <= aiVictor.keep, `${aiVictor.marked} vs ${aiVictor.keep}`);
    ok('then opens the carving itself', aiVictor.phaseNow === 'carve' || aiVictor.phaseNow === 'closed',
        String(aiVictor.phaseNow));

    console.log('\n\x1b[1m— 🦅 the Polish Partitions are untouched by any of this —\x1b[0m');
    const poland = await p.evaluate(() => {
        // clear the table from the previous scene before seating a new one
        partition = null; congress = null; hallSceneHold = false;
        const ov = document.getElementById('congress-overlay');
        ov.classList.remove('active', 'closing');
        document.getElementById('congress-flags').innerHTML = '';
        document.getElementById('congress-map-wrap').innerHTML = '';
        const paint = (f, c, list) => list.forEach(rid => {
            if (!document.getElementById(rid)) return;
            localClaimedProvinces[rid] = { owner: f, color: c };
            applyProvinceToNation(rid, c, f);
        });
        const polish = (REBEL_AREAS['Lesser Poland'] || []).concat(REBEL_AREAS['Greater Poland'] || []);
        paint('🤖 Poland', '#a8136f', polish);
        // a partition needs a claimant in reach — ring Poland with Morocco's seat
        const ring = new Set();
        polish.forEach(r => (adjacencyMap[r] || []).forEach(n => { if (!polish.includes(n)) ring.add(n); }));
        paint('🤖 Morocco', '#c23616', [...ring]);
        nationCapitals['🤖 Poland'] = 'Warsaw';
        polandTurns = 0; polandPartitionsDone = 0;
        openPolishPartition('🤖 Poland', 1);
        return {
            kind: partition && partition.kind,
            phase: partition ? (partition.phase || '(none)') : 'no partition',
            treatedAs: typeof partitionPhase === 'function' ? partitionPhase() : '?'
        };
    });
    ok('a Polish partition still opens as its own kind', poland.kind === 'poland', String(poland.kind));
    ok('it sets no claim phase at all', poland.phase === '(none)', String(poland.phase));
    ok('so the table treats it as a straight carve, exactly as before',
        poland.treatedAs === 'carve', String(poland.treatedAs));

    ok('no page errors through the whole run', errs.length === 0, errs.join(' | '));
    await b.close();
    console.log(`\n\x1b[1m${pass} passed, ${fail} failed\x1b[0m`);
    process.exit(fail ? 1 : 0);
})().catch(e => { console.error('BLEW UP', e); process.exit(2); });
