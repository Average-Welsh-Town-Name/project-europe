// ⚖️ THE BALANCE LEDGER records STARTING crowns: the Cavaliers who restored
// England are England on the books, and Europe's board shows only Europe's
// crowns (no Asian strays from before the charts were kept apart).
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
        selectPresetNation('England', '#d61c1c', '🏴󠁧󠁢󠁥󠁮󠁧󠁿');
        mySelectedCapital = 'London';
        initializeTheaterMap('Europe', [
            { id: 'seat_1', name: 'Me', isHost: true, isAI: false, nation: { name: 'England', color: '#d61c1c', capital: 'London', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿' } },
            { id: 'ai_1', name: '🤖 France', isHost: false, isAI: true, nation: { name: 'France', color: '#3b1cd6', capital: 'Paris', flag: '🇫🇷' } },
            { id: 'ai_2', name: '🤖 Spain', isHost: false, isAI: true, nation: { name: 'Spain', color: '#f1c40f', capital: 'Madrid', flag: '🇪🇸' } }
        ], 'seat_1', false);
        amIHost = true;
    });
    await p.waitForTimeout(3000);

    console.log('\n\x1b[1m— the Cavaliers win: England is credited —\x1b[0m');
    const ecw = await p.evaluate(() => {
        const me = mySelectedFaction, cav = '🏴 The Cavaliers';
        const seatsAtStart = startingSeats.map(s => s.name);
        // the civil war: a banner breaks from England, wins, takes England's seat (as the server does)
        factionAncestry[cav] = me;
        displayNameOverrides[cav] = 'England';
        nationCapitals[cav] = 'London';
        lastRoster = lastRoster.map(pl => pl.id === 'seat_1' ? Object.assign({}, pl, { isAI: true, name: cav, nation: { name: cav, color: '#d61c1c', capital: 'London', flag: '' } }) : pl);
        const before = window.__emitted.length;
        const realShow = showHegemonyScreen; showHegemonyScreen = () => {};
        declareHegemony(cav);
        showHegemonyScreen = realShow;
        const res = window.__emitted.slice(before).find(e => e[0] === 'gameResult');
        return { seatsAtStart, payload: res && res[1], origin: originFactionOf(cav) };
    });
    ok('the starting seats were England, France and Spain', JSON.stringify(ecw.seatsAtStart) === '["England","France","Spain"]', JSON.stringify(ecw.seatsAtStart));
    ok('the lineage leads from the Cavaliers back to England\'s seat', /England$/.test(ecw.origin), ecw.origin);
    ok('the result credits ENGLAND (not "The Cavaliers"), as a human win', ecw.payload && ecw.payload.winnerNation === 'England' && ecw.payload.winnerAI === false, JSON.stringify(ecw.payload));
    ok('…and every STARTING crown gets its game — no rebel banner on the books', ecw.payload && JSON.stringify(ecw.payload.nations.map(n => n.name)) === '["England","France","Spain"]', JSON.stringify(ecw.payload && ecw.payload.nations));

    console.log('\n\x1b[1m— the Battle of London: whichever side you choose, you win —\x1b[0m');
    const london = await p.evaluate(() => {
        const me = mySelectedFaction, rebels = '🏴 The Cavaliers';
        hegemonyDeclared = false;   // (the ledger check above crowned a hegemon)
        const out = [];
        for (const side of ['roundheads', 'cavaliers']) {
            ecwState = { parent: me, enemyKey: rebels, side, phase: 'split', origColor: '#d61c1c' };
            const before = window.__emitted.length;
            const realLocal = handleECWBattleLocal; handleECWBattleLocal = () => {};
            maybeTriggerECWBattle();
            handleECWBattleLocal = realLocal;
            const war = window.__emitted.slice(before).find(e => e[0] === 'declareWar');
            out.push({ side, me, found: !!war, winner: war && war[1].winner, aggressor: war && war[1].aggressor, chance: war && war[1].winChance, won: war && war[1].attackerWon, heg: hegemonyDeclared });
            ecwState = null;
        }
        return out;
    });
    ok('standing with Parliament, the crown takes London at 100%', london[0] && london[0].winner === '🏴󠁧󠁢󠁥󠁮󠁧󠁿 England' && london[0].chance === 100 && london[0].won, JSON.stringify(london[0]));
    ok('standing with the King, the crown takes London at 100%', london[1] && london[1].winner === '🏴󠁧󠁢󠁥󠁮󠁧󠁿 England' && london[1].chance === 100 && london[1].won, JSON.stringify(london[1]));

    console.log('\n\x1b[1m— the British Protectorate keeps England\'s red —\x1b[0m');
    const pro = await p.evaluate(async () => {
        const me = mySelectedFaction, red = getFactionColor(me), rebels = '🏴 The Cavaliers';
        hegemonyDeclared = false;
        ecwState = { parent: me, enemyKey: rebels, side: 'roundheads', phase: 'split', origColor: red };
        nationCapitals[rebels] = null;
        handleECWBattleLocal({ ecwBattle: true, aggressor: me, defender: rebels, winner: me, battleCity: 'London', winChance: 100, attackerWon: true, outcomeId: 9, provinceDelta: 0 });
        const afterBattle = getFactionColor(me);
        const deck = buildEventDeck(buildEventCtx(me)).find(c => c.id === 'protectorate');
        applyNationalEvent({ faction: me, title: '🛡️ The British Protectorate', choiceLabel: 'God with us', mods: [], ecwProtectorate: true });
        await new Promise(r => setTimeout(r, 300));
        ecwBattleHold = false;
        const log = document.getElementById('event-log-body').innerText;
        return { red, afterBattle, after: getFactionColor(me), name: displayNameOverrides[me], card: deck && deck.title, log: /BRITISH PROTECTORATE/.test(log) && !/Lord Protectorate of Great Britain/.test(log) };
    });
    ok('Parliament takes London and the realm stays red (no Parliament gold)', pro.afterBattle === pro.red, JSON.stringify(pro));
    ok('the card is "The British Protectorate", and so is the realm — still red', pro.card === '🛡️ The British Protectorate' && pro.name === 'The British Protectorate' && pro.after === pro.red && pro.log, JSON.stringify(pro));

    console.log('\n\x1b[1m— Europe\'s board shows Europe\'s crowns —\x1b[0m');
    const board = await p.evaluate(() => {
        nationStatsData = {
            'England': { games: 10, wins: 3, aiWins: 1 }, 'Great Britain': { games: 2, wins: 1, aiWins: 0 }, 'France': { games: 12, wins: 4, aiWins: 4 },
            'Qing Dynasty': { games: 50, wins: 9, aiWins: 9 }, 'Majapahit': { games: 50, wins: 2, aiWins: 2 }, '🏴 The Cavaliers': { games: 3, wins: 2, aiWins: 0 },
            'Asia::Qing Dynasty': { games: 50, wins: 9, aiWins: 9 }
        };
        currentActiveTheater = 'Europe'; renderNationStats();
        const text = document.getElementById('nationstats-body').innerText;
        const rows = Array.from(document.querySelectorAll('#nationstats-body tr')).map(r => Array.from(r.querySelectorAll('td,th')).map(c => c.innerText.trim()).join(' | '));
        currentActiveTheater = 'Asia'; renderNationStats();
        const asia = document.getElementById('nationstats-body').innerText;
        return { text, rows, asia };
    });
    ok('no Qing, no Majapahit, no Cavaliers on the Europe board', !/Qing|Majapahit|Cavaliers/.test(board.text), board.rows.slice(0, 6).join(' | '));
    ok('England and Great Britain fold into one row of 12 games and 4 wins', board.rows.some(r => /^England \| 12 \| 4/.test(r)), board.rows.slice(0, 6).join(' | '));
    ok('the Asia board still shows the Qing', /Qing/.test(board.asia) && !/France/.test(board.asia), board.asia.slice(0, 120));

    ok('no page errors through the whole run', errs.length === 0, errs.slice(0, 3).join(' / '));
    console.log(`\n\x1b[1m${pass} passed, ${fail} failed\x1b[0m`);
    await b.close();
    process.exit(fail ? 1 : 0);
})().catch(e => { console.error('BLEW UP', e); process.exit(2); });
