// ✝️ THE PAPAL STATES — a host-enabled terror in white and gold: the Great
// Crusade doubles offence forever, the Vatican banner flies, Rome is home,
// and at a hundred power the realm is not an empire but the KINGDOM OF HEAVEN.
// Also here: the British Protectorate keeps England's colour and its new name.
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

    console.log('\n\x1b[1m— the host\'s switch —\x1b[0m');
    const lobby = await p.evaluate(() => {
        currentActiveTheater = 'Europe';
        const grid = () => Array.from(document.querySelectorAll('#grid-normal button'))
            .map(b => b.innerText.trim());
        const aiOpts = () => Array.from(document.querySelectorAll('#ai-nation-selector option')).map(o => o.innerText);
        window.__fire('papalShifted', { enabled: false });
        const off = { grid: grid().filter(t => /Papal/.test(t)), ai: aiOpts().filter(t => /Papal/.test(t)), sel: document.getElementById('papal-selector').value };
        window.__fire('papalShifted', { enabled: true });
        const on = { grid: grid().filter(t => /Papal/.test(t)), ai: aiOpts().filter(t => /Papal/.test(t)), sel: document.getElementById('papal-selector').value };
        document.getElementById('papal-selector').value = 'off';
        changePapalSetting();
        const sent = window.__emitted.filter(e => e[0] === 'updatePapal').map(e => e[1]);
        return { off, on, sent, hordeStill: !!document.getElementById('horde-selector') };
    });
    ok('disabled: no Papal States on the board', lobby.off.grid.length === 0 && lobby.off.ai.length === 0, JSON.stringify(lobby.off));
    ok('enabled: the Papal States appear for players', lobby.on.grid.length === 1, JSON.stringify(lobby.on.grid));
    ok('…and for the machine', lobby.on.ai.length === 1, JSON.stringify(lobby.on.ai));
    ok('the selector mirrors the room', lobby.off.sel === 'off' && lobby.on.sel === 'on');
    ok('the host\'s change goes to the server', lobby.sent.length === 1 && lobby.sent[0] === false, JSON.stringify(lobby.sent));
    ok('the Horde switch is still there', lobby.hordeStill);

    console.log('\n\x1b[1m— the Church takes the field —\x1b[0m');
    await p.evaluate(() => {
        document.getElementById('game-screen').classList.remove('hidden');
        selectPresetNation('The Papal States', '#f8f1c9', '✝️');
        mySelectedCapital = 'Rome';
        initializeTheaterMap('Europe', [
            { id: 'seat_1', name: 'Me', isHost: true, isAI: false, nation: { name: 'The Papal States', color: '#f8f1c9', capital: 'Rome', flag: '✝️' } },
            { id: 'ai_1', name: '🤖 France', isHost: false, isAI: true, nation: { name: 'France', color: '#3b1cd6', capital: 'Paris', flag: '🇫🇷' } },
            { id: 'ai_2', name: '🤖 England', isHost: false, isAI: true, nation: { name: 'England', color: '#d61c1c', capital: 'London', flag: '🏴' } }
        ], 'seat_1', false);
        amIHost = true;
    });
    await p.waitForTimeout(2800);
    const church = await p.evaluate(() => {
        const me = mySelectedFaction;
        const t = traitEffects(me);
        const base = NATION_TRAITS[rawFactionName(me)] || {};
        // paint a modest realm and read its sums
        const rids = Object.keys(PROVINCE_NAMES).slice(0, 12).filter(r => document.getElementById(r));
        rids.forEach(rid => { localClaimedProvinces[rid] = { owner: me, color: mySelectedColor }; applyProvinceToNation(rid, mySelectedColor, me); });
        const power = getNationPower(me);
        const off = effectiveOffense(me), def = effectiveDefense(me);
        return {
            me, offMult: t.offenseMult, defMult: t.defenseMult || 1, title: base.title, art: base.art, desc: base.desc,
            card: flagHTML(me, 30, 20),
            capital: capitalRecommendationFor('The Papal States'),
            flag: flagSrcOf(me), colour: getFactionColor(me),
            power, off, def, titleNow: displayTitleOf(me),
            preload: ART_REST.includes('petersbasilica.jpg')
        };
    });
    ok('the Great Crusade doubles offence', church.offMult === 2, String(church.offMult));
    ok('…and nothing else', church.defMult === 1);
    ok('named and painted', church.title === '✝️ Great Crusade' && church.art === 'art/petersbasilica.jpg', JSON.stringify([church.title, church.art]));
    ok('the text carries no battle-cry', !/deus vult/i.test(church.desc || ''), church.desc);
    ok('the flag card is matte', church.card && /flag-matte/.test(church.card) && !/flag-sheen[^>]*>\s*<\/span>\s*<\/span>$/.test('') , church.card);
    ok('the painting is on the preload list', church.preload);
    ok('Rome is home', church.capital === 'Rome', String(church.capital));
    ok('the Vatican banner flies', /\/va\.png$/.test(church.flag || ''), String(church.flag));
    ok('in the given colour', church.colour.toLowerCase() === '#f8f1c9', church.colour);
    ok('the sums of war show it: offence is double the power', church.power > 0 && church.off === church.power * 2 && church.def === church.power, JSON.stringify([church.power, church.off, church.def]));
    ok('below a hundred power the name is plain', church.titleNow === 'The Papal States', church.titleNow);

    console.log('\n\x1b[1m— the Church founds no earthly empire —\x1b[0m');
    const form = await p.evaluate(() => {
        // hand the Church the whole of Italy's writ and the Roman capital, and ask what it may proclaim
        const me = mySelectedFaction;
        (FORMABLE_REQUIREMENTS['Italy'] || []).forEach(rid => { if (document.getElementById(rid)) { localClaimedProvinces[rid] = { owner: me, color: mySelectedColor }; applyProvinceToNation(rid, mySelectedColor, me); } });
        nationCapitals[me] = 'Rome';
        const france = '🤖 France';
        return { papal: formableCandidatesFor(me).length, rome: 'Imperium Romanum' in FORMABLE_REQUIREMENTS, old: 'Roman Empire' in FORMABLE_REQUIREMENTS,
                 perks: !!FORMABLE_PERKS['Imperium Romanum'], art: FORMED_FLAG_ART['Imperium Romanum'], cap: historicalCapitals['Imperium Romanum'] };
    });
    ok('the Papal States may proclaim nothing', form.papal === 0, String(form.papal));
    ok('Rome restored is the Imperium Romanum', form.rome && !form.old && form.perks, JSON.stringify(form));
    ok('…with its eagle and its capital', form.art === 'art/romanempireflag.jpg' && form.cap === 'Rome', JSON.stringify([form.art, form.cap]));

    console.log('\n\x1b[1m— at a hundred power: not an empire —\x1b[0m');
    const heaven = await p.evaluate(() => {
        const real = getNationPower;
        // measured by OFFENCE: 60 power is 120 offence under the Crusade
        getNationPower = () => 60;
        const out = { title: displayTitleOf(mySelectedFaction), flag: flagSrcOf(mySelectedFaction) };
        updateCommandHeader();
        out.crest = (document.getElementById('command-crest') || { innerText: '' }).innerText;
        out.matte = !!document.querySelector('#command-crest .crest-flag.crest-matte');
        getNationPower = () => 40;   // 80 offence: not yet
        out.below = displayTitleOf(mySelectedFaction);
        getNationPower = real;
        return out;
    });
    ok('at a hundred OFFENCE the realm is the Kingdom of Heaven', heaven.title === 'Kingdom of Heaven', heaven.title);
    ok('…and not before', heaven.below === 'The Papal States', heaven.below);
    ok('the crest flies the banner matte — no gleam', heaven.matte);
    ok('still under the Vatican banner', /\/va\.png$/.test(heaven.flag || ''), String(heaven.flag));
    ok('the crest says so', /KINGDOM OF HEAVEN/i.test(heaven.crest), heaven.crest);

    console.log('\n\x1b[1m— the dossier —\x1b[0m');
    const dsr = await p.evaluate(() => {
        openNationDossier(mySelectedFaction);
        return Array.from(document.querySelectorAll('#dossier-modal .dsr-row')).map(r => r.innerText.replace(/\s+/g, ' ')).join(' | ');
    });
    ok('shows +100% Offense for the Great Crusade', /Great Crusade[^|]*\+100% Offense/.test(dsr), dsr.slice(0, 300));

    console.log('\n\x1b[1m— the British Protectorate keeps the realm\'s colour —\x1b[0m');
    const prot = await p.evaluate(() => {
        const eng = '🏴 England';
        const before = getFactionColor(eng);
        applyNationalEvent({ faction: eng, ecwProtectorate: true });
        const after = getFactionColor(eng);
        const name = displayNameOverrides[eng];
        const flag = flagSrcOf(eng);
        return { before, after, name, flag, title: displayTitleOf(eng) };
    });
    ok('the name is The British Protectorate', prot.name === 'The British Protectorate', prot.name);
    ok('the colour did not change', prot.before === prot.after, JSON.stringify([prot.before, prot.after]));
    ok('the Protectorate banner flies', prot.flag === 'art/theprotectorateflag.jpg', String(prot.flag));

    console.log('\n\x1b[1m— and when the Roundheads win the war —\x1b[0m');
    const rh = await p.evaluate(() => {
        const rebel = '⚔️ Roundheads';
        rebelParents[rebel] = '🏴 England';
        // the banner holds a province in the old grey, so the recolour has land to paint
        const rid = Object.keys(PROVINCE_NAMES).find(r => document.getElementById(r) && !localClaimedProvinces[r]);
        localClaimedProvinces[rid] = { owner: rebel, color: '#777777' }; applyProvinceToNation(rid, '#777777', rebel);
        ecwTransformVictor(rebel, 'roundheads', '#d61c1c');
        return { name: displayNameOverrides[rebel], colour: getFactionColor(rebel), buff: (permanentBuffs[rebel] || {}).offMult };
    });
    ok('named The British Protectorate', rh.name === 'The British Protectorate', rh.name);
    ok('in England\'s own red, not the old olive', rh.colour.toLowerCase() === '#d61c1c', rh.colour);
    ok('the New Model Army still marches (+20%)', Math.abs(rh.buff - 1.2) < 1e-9, String(rh.buff));

    const euroArt = await p.evaluate(() => paintingFor({ attackerWon: true }, true));
    ok('Europe keeps its own battle canvases', euroArt === 'art/attackervictory.jpg', euroArt);
    ok('no page errors through the whole run', errs.length === 0, errs.slice(0, 3).join(' / '));
    console.log(`\n\x1b[1m${pass} passed, ${fail} failed\x1b[0m`);
    await b.close();
    process.exit(fail ? 1 : 0);
})();
