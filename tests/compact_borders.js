// 🧩 COMPACT BORDERS — the machines grow realms, not tendrils. Four
// continental AI powers play a dozen rounds on the Asian chart; afterwards no
// unclaimed hole should sit inside a realm, and (wars aside) each realm should
// be one connected body — no enclaves, no lone islands picked up by a hop
// across the sea while the mainland still had room.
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
    const AIS = [
        ['🤖 Qing Dynasty', { name: 'Qing Dynasty', color: '#f1c40f', capital: 'Beijing', flag: '🐉' }],
        ['🤖 Afghanistan', { name: 'Afghanistan', color: '#bce362', capital: 'Kabul', flag: '🏔️' }],
        ['🤖 Khmer', { name: 'Khmer', color: '#66e87a', capital: 'Angkor', flag: '🇰🇭' }],
        ['🤖 Persia', { name: 'Persia', color: '#1e8449', capital: 'Isfahan', flag: '🦁' }]
    ];
    await p.evaluate((AIS) => {
        document.getElementById('game-screen').classList.remove('hidden');
        chooseSpectator();
        initializeTheaterMap('Asia', AIS.map(([id, n], i) => ({ id: 'ai_' + i, name: id, isHost: false, isAI: true, nation: n })).concat([{ id: 'seat_1', name: 'Watcher', isHost: true, isAI: false, nation: null }]), 'ai_0', true);
        amIHost = true; simMode = true;
        // this is a test of EXPANSION: no wars, so a conquest cannot cut a realm in two
        aiWarThreshold = () => Infinity;
    }, AIS);
    await p.waitForTimeout(3200);

    console.log('\n\x1b[1m— twelve rounds of machine expansion —\x1b[0m');
    const rounds = 12;
    for (let r = 0; r < rounds; r++) {
        for (const [id, n] of AIS) {
            await p.evaluate(async ([id, n]) => { campaignGen = campaignGen || 1; await executeAITurn(id, n); }, [id, n]);
        }
    }
    const world = await p.evaluate((AIS) => {
        const owner = rid => localClaimedProvinces[rid] && localClaimedProvinces[rid].owner;
        const isLand = rid => !!document.getElementById(rid) && !tinyProvinces.has(rid);
        const all = Array.from(document.querySelectorAll('#map-layer path[id^="region-"], #claimed-layer path[id^="region-"]')).map(e => e.id).filter(isLand);
        // holes: free land whose every land neighbour belongs to one realm
        const holes = all.filter(rid => {
            if (owner(rid)) return false;
            const nb = (adjacencyMap[rid] || []).filter(isLand);
            if (nb.length < 2) return false;
            const owners = new Set(nb.map(owner));
            return owners.size === 1 && !owners.has(undefined);
        });
        const report = {};
        AIS.forEach(([id]) => {
            const mine = all.filter(rid => owner(rid) === id);
            const seen = new Set(); let comps = 0, continentalComps = 0; const sizes = [];
            mine.forEach(rid => {
                if (seen.has(rid)) return;
                comps++;
                const stack = [rid]; seen.add(rid); let size = 0, continental = false;
                while (stack.length) {
                    const x = stack.pop(); size++;
                    const nb = adjacencyMap[x] || [];
                    if (nb.length) continental = true;
                    nb.forEach(y => { if (!seen.has(y) && owner(y) === id) { seen.add(y); stack.push(y); } });
                }
                if (continental) continentalComps++;
                sizes.push(size);
            });
            report[id] = { provinces: mine.length, components: comps, continental: continentalComps, sizes: sizes.sort((a, c) => c - a) };
        });
        return { holes: holes.map(r => r + ':' + (PROVINCE_NAMES[r] || '')), report };
    }, AIS);
    const grown = Object.values(world.report).every(r => r.provinces >= 8);
    ok('every realm has grown into a real realm', grown, JSON.stringify(Object.fromEntries(Object.entries(world.report).map(([k, v]) => [k, v.provinces]))));
    // a hole is filled first thing next turn — but the very last advance of the run can close one, so one may stand
    ok('no unclaimed hole is left inside any realm (bar one closed on the final move)', world.holes.length <= 1, JSON.stringify(world.holes));
    const exclaves = Object.values(world.report).reduce((n, r) => n + Math.max(0, r.continental - 1), 0);
    ok('the continental realms are each one body', exclaves === 0, JSON.stringify(world.report));
    const strays = Object.values(world.report).reduce((n, r) => n + (r.components - r.continental), 0);
    ok('no lone islands picked up while the mainland had room', strays <= 1, JSON.stringify(world.report));
    await p.screenshot({ path: '/tmp/compact.png' });
    ok('no page errors through the whole run', errs.length === 0, errs.slice(0, 3).join(' / '));
    console.log(`\n\x1b[1m${pass} passed, ${fail} failed\x1b[0m`);
    await b.close();
    process.exit(fail ? 1 : 0);
})().catch(e => { console.error('BLEW UP', e); process.exit(2); });
