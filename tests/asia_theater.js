// 🐉 THE ASIAN THEATER — fourteen crowns on a new chart. The map loads with
// its water removed and its own adjacency; every crown's capital sits in a
// land province; the chart carries its own province names; and NOTHING of
// Europe's leaks onto it — no island groups, no formables, no Horde terror.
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

    console.log('\n\x1b[1m— the lobby offers the chart —\x1b[0m');
    const lobby = await p.evaluate(() => {
        const opt = Array.from(document.querySelectorAll('#theater-selector option')).map(o => o.value);
        populateTheaterDashboard('Asia');
        const grid = Array.from(document.querySelectorAll('#grid-normal button')).map(b => b.innerText.trim());
        const ai = Array.from(document.querySelectorAll('#ai-nation-selector option')).map(o => o.innerText);
        const caps = Array.from(document.querySelectorAll('#ai-capital-selector option')).map(o => o.value);
        const emoji = grid.filter(t => /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(t));
        return { opt, grid, ai, caps, emoji, aiEmoji: ai.filter(t => /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(t)),
                 banners: Array.from(document.querySelectorAll('#grid-normal button img')).length,
                 rec: ['Dzungar Horde', 'Qing Dynasty', 'Japan', 'Australia', 'Chagatai Horde', 'Russia', 'Georgia', 'Oman', 'Khalsa', 'Afghanistan', 'Majapahit', 'Vietnam'].map(n => capitalRecommendationFor(n)) };
    });
    ok('Asia is in the theater list', lobby.opt.includes('Asia'), JSON.stringify(lobby.opt));
    ok('eighteen crowns on the board', lobby.grid.length === 18, JSON.stringify(lobby.grid));
    ok('…and for the machine', lobby.ai.filter(t => /Qing|Majapahit|Pandya/.test(t)).length === 3, JSON.stringify(lobby.ai.slice(0, 20)));
    ok('the capital list is Asian', lobby.caps.includes('Beijing') && lobby.caps.includes('Kyoto') && !lobby.caps.includes('Paris'), JSON.stringify(lobby.caps.slice(0, 12)));
    ok('the Dzungars ride from Ghulja here, the Qing from Beijing', lobby.rec[0] === 'Ghulja' && lobby.rec[1] === 'Beijing' && lobby.rec[2] === 'Kyoto' && lobby.rec[3] === 'Sydney' && lobby.rec[4] === 'Samarkand', JSON.stringify(lobby.rec));
    ok('Russia from Kazan, Georgia from Tbilisi, Oman from Muscat, the Khalsa from Lahore', lobby.rec[5] === 'Kazan' && lobby.rec[6] === 'Tbilisi' && lobby.rec[7] === 'Muscat' && lobby.rec[8] === 'Lahore', JSON.stringify(lobby.rec));
    ok('Afghanistan from Kabul, Majapahit from Jakarta, Vietnam from Hanoi', lobby.rec[9] === 'Kabul' && lobby.rec[10] === 'Jakarta' && lobby.rec[11] === 'Hanoi', JSON.stringify(lobby.rec));
    ok('no emoji beside any name', lobby.emoji.length === 0 && lobby.aiEmoji.length === 0, JSON.stringify(lobby.emoji.concat(lobby.aiEmoji)));
    ok('every crown shows a banner instead', lobby.banners === 18, String(lobby.banners));

    console.log('\n\x1b[1m— the Balance of Powers follows the chart —\x1b[0m');
    const ledger = await p.evaluate(async () => {
        nationStatsData = { 'Spain': { games: 4, wins: 2, aiWins: 1 }, 'Asia::Qing Dynasty': { games: 3, wins: 1, aiWins: 0 }, 'Asia::Dzungar Horde': { games: 3, wins: 2, aiWins: 2 }, 'Asia::Mongol Horde': { games: 9, wins: 9, aiWins: 9 }, 'Mongol Horde': { games: 5, wins: 5, aiWins: 5 } };
        const read = () => ({ text: document.getElementById('nationstats-body').innerText, title: document.getElementById('nationstats-title').textContent });
        populateTheaterDashboard('Asia'); await new Promise(r => setTimeout(r, 30));
        const asia = read();
        populateTheaterDashboard('Europe'); await new Promise(r => setTimeout(r, 30));
        const europe = read();
        populateTheaterDashboard('Asia'); await new Promise(r => setTimeout(r, 30));
        return { asia, europe };
    });
    ok('Asia shows only Asian records (the retired Asian Mongol Horde left out)', /Qing Dynasty/.test(ledger.asia.text) && /Dzungar Horde/.test(ledger.asia.text) && !/Mongol Horde/.test(ledger.asia.text) && !/Spain/.test(ledger.asia.text) && /Asia/.test(ledger.asia.title), JSON.stringify(ledger.asia));
    ok('…with the Dzungars\' tally', /Dzungar Horde\s*3\s*2/.test(ledger.asia.text.replace(/\n/g, ' ')), ledger.asia.text.replace(/\n/g, ' | '));
    ok('Europe shows only European records', /Spain/.test(ledger.europe.text) && /Mongol Horde\s*5\s*5/.test(ledger.europe.text.replace(/\n/g, ' ')) && !/Qing/.test(ledger.europe.text) && /Europe/.test(ledger.europe.title), JSON.stringify(ledger.europe));

    console.log('\n\x1b[1m— the chart loads —\x1b[0m');
    await p.evaluate(() => {
        document.getElementById('game-screen').classList.remove('hidden');
        selectPresetNation('Qing Dynasty', '#f1c40f', '🐉');
        mySelectedCapital = 'Beijing';
        initializeTheaterMap('Asia', [
            { id: 'seat_1', name: 'Me', isHost: true, isAI: false, nation: { name: 'Qing Dynasty', color: '#f1c40f', capital: 'Beijing', flag: '🐉' } },
            { id: 'ai_1', name: '🤖 Dzungar Horde', isHost: false, isAI: true, nation: { name: 'Dzungar Horde', color: '#91d0ed', capital: 'Karakorum', flag: '🏹' } },
            { id: 'ai_2', name: '🤖 Japan', isHost: false, isAI: true, nation: { name: 'Japan', color: '#ecf0f1', capital: 'Kyoto', flag: '🇯🇵' } },
            { id: 'ai_3', name: '🤖 Majapahit', isHost: false, isAI: true, nation: { name: 'Majapahit', color: '#a93226', capital: 'Trowulan', flag: '🇮🇩' } }
        ], 'seat_1', false);
        amIHost = true;
    });
    await p.waitForTimeout(3500);
    const chart = await p.evaluate(() => {
        const paths = Array.from(document.querySelectorAll('#map-svg path[id^="region-"]'));
        const water = (THEATER_WATER['Asia'] || []).map(i => `region-${i}`);
        const adjKeys = Object.keys(adjacencyMap);
        // merged members keep their own rows but are folded out of their leader's — symmetry holds for everything else
        const member = k => !!mergedLeaderOf[k];
        const asym = adjKeys.filter(k => !member(k)).reduce((n, k) => n + adjacencyMap[k].filter(x => !member(x) && !(adjacencyMap[x] || []).includes(k)).length, 0);
        const waterInAdj = adjKeys.filter(k => water.includes(k)).length;
        const cities = cityData.map(c => ({ name: c.name, rid: c.regionId }));
        const capitals = ['Beijing', 'Ghulja', 'Karakorum', 'Samarkand', 'Isfahan', 'Kabul', 'Lahore', 'Vijayanagara', 'Madurai', 'Cuttack', 'Angkor', 'Jakarta', 'Kyoto', 'Hanseong', 'Sydney', 'Kazan', 'Tbilisi', 'Muscat', 'Hanoi']
            .map(n => { const c = cityData.find(x => x.name === n); return { n, rid: c && c.regionId, land: !!(c && c.regionId && document.getElementById(c.regionId)) }; });
        const named = paths.filter(el => PROVINCE_NAMES[el.id]).length;
        return {
            paths: paths.length, waterLeft: paths.filter(el => water.includes(el.id)).length,
            adj: adjKeys.length, asym, waterInAdj, cities: cities.length, cityless: cities.filter(c => !c.rid).map(c => c.name),
            capitals, named, theater: currentActiveTheater,
            vb: document.getElementById('map-svg').getAttribute('viewBox'),
            luzon: provinceDisplayName('region-75'), tarim: provinceDisplayName('region-383'),
            islands: Object.keys(islandParentOf).length, merged: Object.keys(MERGED_GROUPS).length, rebelAreas: Object.keys(REBEL_AREAS).length,
            cebu: islandParentOf['region-118'], van: mergedLeaderOf['region-24'], valencia: islandParentOf['region-174'] === 'region-75',
            tiny: tinyProvinces.size
        };
    });
    ok('the chart has its provinces', chart.paths >= 330, String(chart.paths));
    ok('the sea and the lakes are gone', chart.waterLeft === 0, String(chart.waterLeft));
    ok('the adjacency is loaded and symmetric', chart.adj >= 280 && chart.asym === 0, JSON.stringify([chart.adj, chart.asym]));
    ok('no water sits in the adjacency', chart.waterInAdj === 0, String(chart.waterInAdj));
    ok('the sixty-seven recorded cities stand on the chart, each in a province', chart.cities === 67 && chart.cityless.length === 0, JSON.stringify([chart.cities, chart.cityless]));
    ok('every capital sits on land', chart.capitals.every(c => c.land), JSON.stringify(chart.capitals.filter(c => !c.land)));
    ok('the capitals (and old Karakorum) sit in nineteen different provinces', new Set(chart.capitals.map(c => c.rid)).size === 19, JSON.stringify(chart.capitals));
    ok('the chart carries its own province names', chart.named >= 200 && chart.luzon === 'Luzon' && chart.tarim === 'Tarim', JSON.stringify([chart.named, chart.luzon, chart.tarim]));
    ok('…and its own groups, not Europe\'s', chart.merged === 18 && chart.islands >= 37 && chart.rebelAreas === 0 && chart.cebu === 'region-109' && chart.van === 'region-19' && !chart.valencia, JSON.stringify([chart.islands, chart.merged, chart.rebelAreas, chart.cebu, chart.van, chart.valencia]));
    ok('the theater is set', chart.theater === 'Asia', chart.theater);

    const borders = await p.evaluate(() => {
        const n = (a, b) => (adjacencyMap[a] || []).includes(b);
        return { through: [['region-90', 'region-343'], ['region-87', 'region-349'], ['region-402', 'region-404'], ['region-88', 'region-320']].filter(([a, b]) => n(a, b)),
                 real: [['region-50', 'region-81'], ['region-90', 'region-87'], ['region-68', 'region-160']].every(([a, b]) => n(a, b)),
                 isles: ISLAND_GROUPS['region-63'] && ISLAND_GROUPS['region-63'].length === 11 && islandParentOf['region-153'] === 'region-115',
                 merged: (MERGED_GROUPS['region-86'] || []).join(','),
                 slivers: Object.keys(MERGED_GROUPS).filter(l => tinyProvinces.has(l)) };
    });
    // the steppe: Dzungaria's union is led by the sliver of Khövsgöl — it must still be a real province
    const steppe = await p.evaluate(() => {
        const me = mySelectedFaction, foe = '🤖 Dzungar Horde';
        const saved = JSON.parse(JSON.stringify(localClaimedProvinces)), savedMine = myOwnedProvinces.slice();
        ['region-385'].forEach(r => { localClaimedProvinces[r] = { owner: me, color: '#123456' }; myOwnedProvinces.push(r); });
        ['region-267', 'region-260'].forEach(r => { localClaimedProvinces[r] = { owner: foe, color: '#91d0ed' }; });
        const reach = attackingRangeOf(foe);
        warClaims = { enemy: foe, remaining: 2 };
        document.getElementById('region-267').dispatchEvent(new MouseEvent('click', { bubbles: true }));
        const took = localClaimedProvinces['region-267'] && localClaimedProvinces['region-267'].owner === me;
        warClaims = null;
        for (const k in localClaimedProvinces) delete localClaimedProvinces[k];
        Object.assign(localClaimedProvinces, saved); myOwnedProvinces.length = 0; savedMine.forEach(r => myOwnedProvinces.push(r));
        return { reach, took };
    });
    ok('no merged province is judged by a sliver leader', borders.slivers.length === 0, JSON.stringify(borders.slivers));
    ok('Dzungaria can be reached and taken in war', steppe.reach.includes('region-267') && steppe.took, JSON.stringify(steppe));
    ok('no border runs through a third province (Calcutta–Ava, Odisha–Bengal…)', borders.through.length === 0, JSON.stringify(borders.through));
    ok('…while real borders stand', borders.real, JSON.stringify(borders));
    ok('the recorded island groups and merges are in', borders.isles && borders.merged === 'region-84,region-114', JSON.stringify(borders));

    console.log('\n\x1b[1m— the crowns —\x1b[0m');
    const crowns = await p.evaluate(() => {
        const horde = '🤖 Dzungar Horde';
        const t = traitEffects(horde);
        const real = getNationPower;
        getNationPower = () => 120;
        displayNameOverrides['🤖 Japan'] = 'Meiji Japan';
        const titles = ['🤖 Dzungar Horde', '🐉 Qing Dynasty', '🤖 Japan', '🤖 Majapahit'].map(f => displayTitleOf(f));
        getNationPower = real;
        // hand the Qing their capital's province and ask what they may form
        const cap = cityData.find(c => c.name === 'Beijing');
        localClaimedProvinces[cap.regionId] = { owner: mySelectedFaction, color: mySelectedColor }; applyProvinceToNation(cap.regionId, mySelectedColor, mySelectedFaction);
        nationCapitals[mySelectedFaction] = 'Beijing';
        return { hordeSpread: !!t.hordeSpread, hordeDice: t.diceFixed, titles, formables: formableCandidatesFor(mySelectedFaction).length,
                 flags: ['🤖 Japan', '🤖 Majapahit', '🐉 Qing Dynasty', '🤖 Dzungar Horde', '☬ Khalsa', '🐟 Pandya', '🇰🇭 Khmer'].map(f => flagSrcOf(f)),
                 pennantCard: flagHTML('☬ Khalsa', 40, 26), plainCard: flagHTML('🐉 Qing Dynasty', 40, 26) };
    });
    ok('the Horde is no terror at home', !crowns.hordeSpread && !crowns.hordeDice, JSON.stringify(crowns));
    const stories = await p.evaluate(() => {
        const ru = '🦅 Russia', horde = '🤖 Dzungar Horde';
        nationCapitals[ru] = 'Tobolsk';
        const rt = traitEffects(ru), hd = nationDestinyOf(horde), rd = nationDestinyOf(ru);
        const deck = buildEventDeck(buildEventCtx(ru)).map(e => e.id);
        openNationDossier(horde);
        const rows = Array.from(document.querySelectorAll('#dossier-modal .dsr-row')).map(r => r.innerText.replace(/\s+/g, ' '));
        return { westernizer: !!rt.westernizer, soviet: !!rt.sovietSplit, hordeTitle: hd.title || null, russiaTitle: rd.title || null,
                 russianStories: deck.filter(id => /west1|west2|revolution|soviets/.test(id)), dossierDestiny: rows.filter(r => /Chinggis|Legacy/.test(r)) };
    });
    ok('Russia carries no Looking to the West here — it builds Ostrogs of the Frontier instead', !stories.westernizer && !stories.soviet && /Ostrogs/.test(stories.russiaTitle || ''), JSON.stringify(stories));
    ok('…and none of her European stories are dealt', stories.russianStories.length === 0, JSON.stringify(stories.russianStories));
    ok('the Horde\'s dossier shows no Legacy of Chinggis', stories.hordeTitle === null && stories.dossierDestiny.length === 0, JSON.stringify(stories));
    ok('at a hundred power: Dzungar Khanate, Great Qing, Empire of Japan, Majapahit Empire', JSON.stringify(crowns.titles) === JSON.stringify(['Dzungar Khanate', 'Great Qing', 'Empire of Japan', 'Majapahit Empire']), JSON.stringify(crowns.titles));
    ok('no European formable is offered on this chart', crowns.formables === 0, String(crowns.formables));

    console.log('\n\x1b[1m— Bharat: four Indian crowns, nineteen of twenty-two —\x1b[0m');
    const bharat = await p.evaluate(() => {
        const req = FORMABLE_REQUIREMENTS['Bharat'];
        const give = (f, c, list) => list.forEach(rid => { localClaimedProvinces[rid] = { owner: f, color: c }; applyProvinceToNation(rid, c, f); });
        const lahore = cityData.find(c => c.name === 'Lahore').regionId, delhi = cityData.find(c => c.name === 'Delhi').regionId;
        const khalsa = '☬ Khalsa', durrani = '🤖 Afghanistan';
        give(khalsa, '#c45adb', req); nationCapitals[khalsa] = 'Lahore';
        const k = formableCandidatesFor(khalsa).filter(c => c.title === 'Bharat')[0];
        give(durrani, '#bce362', req); nationCapitals[durrani] = 'Delhi';
        const d = formableCandidatesFor(durrani).filter(c => c.title === 'Bharat').length;
        // once proclaimed, the united realm marches harder
        displayNameOverrides[khalsa] = 'Bharat'; eliminatedNations.delete(khalsa);   // the sim had written the absent Khalsa off
        const tricolour = flagSrcOf(khalsa);
        const united = traitEffects(khalsa).offenseMult, perk = FORMABLE_PERKS['Bharat'] && FORMABLE_PERKS['Bharat'].perkTitle;
        openNationDossier(khalsa);
        const dossier = Array.from(document.querySelectorAll('#dossier-modal .dsr-row')).map(r => r.innerText.replace(/\s+/g, ' ')).join(' | ');
        delete displayNameOverrides[khalsa];
        const grid = Array.from(document.querySelectorAll('#grid-normal button')).map(b => b.innerText.trim());
        return { total: req.length, lahoreIn: req.includes(lahore), delhiIn: req.includes(delhi), k: k && k.prog, d, united, perk, dossier, tricolour,
                 orissa: grid.some(t => /Orissa/.test(t)), odisha: grid.some(t => /Odisha/.test(t)),
                 cities: ['Tashkent', 'Ashgabat', 'Lahore'].map(n => !!cityData.find(c => c.name === n)), capital: historicalCapitals['Orissa'] };
    });
    ok('twenty-two provinces make the subcontinent, Lahore and Delhi among them', bharat.total === 22 && bharat.lahoreIn && bharat.delhiIn, JSON.stringify(bharat));
    ok('the Khalsa may proclaim it at nineteen (85%)', bharat.k && bharat.k.needed === 19 && bharat.k.held === 22, JSON.stringify(bharat.k));
    ok('Afghanistan, even enthroned at Delhi with all of it, may not', bharat.d === 0, String(bharat.d));
    ok('A United Realm: Bharat marches with +10% offence (and +10% defence)', Math.abs(bharat.united - 1.1) < 1e-9 && bharat.perk === '🕉️ A United Realm' && /United Realm[^|]*\+10%/.test(bharat.dossier), JSON.stringify([bharat.united, bharat.perk, bharat.dossier.slice(0, 200)]));
    ok('…under the Indian tricolour', /\/in\.png$/.test(bharat.tricolour || ''), String(bharat.tricolour));
    ok('Odisha is Orissa now, seated at Cuttack', bharat.orissa && !bharat.odisha && bharat.capital === 'Cuttack', JSON.stringify([bharat.orissa, bharat.odisha, bharat.capital]));
    ok('Tashkent and Ashgabat stand for Timur', bharat.cities.every(Boolean), JSON.stringify(bharat.cities));
    ok('every crown flies its painted banner', /meijijapanflag/.test(crowns.flags[0]) && /majapahitflag/.test(crowns.flags[1]) && /qingflag/.test(crowns.flags[2]) && /dzungarbanner\.png/.test(crowns.flags[3]), JSON.stringify(crowns.flags));
    ok('the Khalsa, Pandya and Khmer fly cut pennants', crowns.flags.slice(4).every(f => /banner\.png$/.test(f)), JSON.stringify(crowns.flags.slice(4)));
    ok('a pennant card shows the cloth alone — no sheen, no frame', /flag-pennant/.test(crowns.pennantCard) && !/flag-pennant/.test(crowns.plainCard), crowns.pennantCard);

    console.log('\n\x1b[1m— the chart fits the window, and steps closer on request —\x1b[0m');
    const fit = await p.evaluate(() => {
        const vp = document.getElementById('map-viewport').getBoundingClientRect();
        const r = document.getElementById('panzoom-target').getBoundingClientRect();
        return { scale: pzEngine.getScale(), covers: r.left <= vp.left + 1 && r.right >= vp.right - 1 && r.top <= vp.top + 1 && r.bottom >= vp.bottom - 1,
                 flush: Math.abs(r.width - vp.width) < 2 || Math.abs(r.height - vp.height) < 2,
                 middle: Math.abs((r.top + r.bottom) / 2 - (vp.top + vp.bottom) / 2) < 3 || Math.abs((r.left + r.right) / 2 - (vp.left + vp.right) / 2) < 3,
                 buttons: !!document.getElementById('btn-zoom-in') };
    });
    ok('the chart fills the window edge to edge — no sea bands', fit.covers && fit.flush, JSON.stringify(fit));
    ok('opening on its middle', fit.middle, JSON.stringify(fit));
    ok('with zoom buttons', fit.buttons);
    const sides = await p.evaluate(() => {
        const vw = window.innerWidth;
        const r = id => document.getElementById(id).getBoundingClientRect();
        const panel = r('game-ui-top'), stack = r('right-stack'), log = r('event-log-panel');
        return { panelRight: panel.right > vw - 30 && panel.left > vw / 2, stackLeft: stack.left < 30, logRight: log.right > vw - 30, cls: document.body.classList.contains('theater-asia') };
    });
    ok('Asia is mirrored: the command panel on the right, the powers and chronicle on the left', sides.panelRight && sides.stackLeft && sides.logRight && sides.cls, JSON.stringify(sides));
    const arrows = await p.evaluate(() => {
        const txt = id => document.getElementById(id).innerText.trim();
        const banner = getComputedStyle(document.getElementById('banner-wrapper'));
        return { hide: txt('panel-collapse-btn'), hideAll: txt('right-stack-hide'), reopen: txt('panel-reopen-tab'), reopenAll: txt('right-reopen-tab'),
                 bannerLeft: banner.left, bannerRight: banner.right };
    });
    ok('the tuck-away arrows point the other way', /▶$/.test(arrows.hide) && /^◀/.test(arrows.hideAll) && /^◀/.test(arrows.reopen) && /▶$/.test(arrows.reopenAll), JSON.stringify(arrows));
    ok('the ribbons hang on the left', arrows.bannerLeft === '60px', JSON.stringify(arrows));
    await p.screenshot({ path: '/tmp/asia_map.png' });
    await p.keyboard.press('+'); await p.waitForTimeout(300);
    const closer = await p.evaluate(() => {
        const vp = document.getElementById('map-viewport').getBoundingClientRect();
        const r = document.getElementById('panzoom-target').getBoundingClientRect();
        return { scale: pzEngine.getScale(), covers: r.left <= vp.left + 1 && r.right >= vp.right - 1 && r.top <= vp.top + 1 && r.bottom >= vp.bottom - 1 };
    });
    ok('+ steps closer and still fills the window', closer.scale > fit.scale + 0.05 && closer.covers, JSON.stringify([fit.scale, closer]));
    await p.keyboard.press('-'); await p.keyboard.press('-'); await p.waitForTimeout(300);
    const back = await p.evaluate(() => pzEngine.getScale());
    ok('− steps back out to the window, never below it', Math.abs(back - fit.scale) < 1e-6, String(back));
    await p.screenshot({ path: '/tmp/asia_map_close.png' });
    ok('no page errors through the whole run', errs.length === 0, errs.slice(0, 3).join(' / '));
    console.log(`\n\x1b[1m${pass} passed, ${fail} failed\x1b[0m`);
    await b.close();
    process.exit(fail ? 1 : 0);
})().catch(e => { console.error('BLEW UP', e); process.exit(2); });
