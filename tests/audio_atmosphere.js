// 🎼 PAPER BELONGS IN THE GAPS — the scene sounds (rustling charts, a pen, a
// murmuring hall) must never talk over the music. Built to the report: "the
// sounds that are supposed to play during the intermissions between the songs,
// like the rustling of the paper, is happening during the songs."
const { chromium } = require('playwright-core');
const chromePath = require('./_chrome');
let pass = 0, fail = 0;
const ok = (n, c, e = '') => {
    if (c) { pass++; console.log(`  \x1b[32m✔\x1b[0m ${n}`); }
    else { fail++; console.log(`  \x1b[31m✘ ${n}\x1b[0m${e ? '  → ' + e : ''}`); }
};
(async () => {
    const b = await chromium.launch({ executablePath: chromePath() });
    const p = await b.newPage({ viewport: { width: 1200, height: 800 } });
    const errs = []; p.on('pageerror', e => { if (!/Panzoom/.test(e.message)) errs.push(e.message); });
    await p.goto('http://localhost:3100/index.html', { waitUntil: 'domcontentloaded' });
    await p.waitForTimeout(800);

    // A spy on every Audio the page creates, so we can see what actually fires.
    await p.evaluate(() => {
        window.__played = [];
        const Real = window.Audio;
        window.Audio = function (src) {
            const a = new Real(src);
            a.play = () => { window.__played.push(String(src || '')); return Promise.resolve(); };
            return a;
        };
        // put the bed under our control: "playing", at a time we choose
        ambientStarted = true;
        Object.defineProperty(ambientAudio, 'paused', { get: () => window.__bedPaused === true });
        window.__bedPaused = false;
        window.__setBed = t => Object.defineProperty(ambientAudio, 'currentTime',
            { configurable: true, get: () => t });
    });

    console.log('\n\x1b[1m— the track\'s own shape is known —\x1b[0m');
    const map = await p.evaluate(() => ({
        windows: AMBIENT_SONGS,
        inSongAt40: (window.__setBed(40), ambientInSong()),      // mid first song
        inSongAt95: (window.__setBed(95), ambientInSong()),      // first intermission
        inSongAt150: (window.__setBed(150), ambientInSong()),    // second song
        inSongAt200: (window.__setBed(200), ambientInSong()),    // second intermission
        inSongAt240: (window.__setBed(240), ambientInSong()),    // third song
        inSongAt300: (window.__setBed(300), ambientInSong())     // closing intermission
    }));
    ok('three song windows are mapped', map.windows.length === 3, JSON.stringify(map.windows));
    ok('0:40 reads as a SONG', map.inSongAt40 === true);
    ok('1:35 reads as an intermission', map.inSongAt95 === false);
    ok('2:30 reads as a SONG', map.inSongAt150 === true);
    ok('3:20 reads as an intermission', map.inSongAt200 === false);
    ok('4:00 reads as a SONG', map.inSongAt240 === true);
    ok('5:00 reads as an intermission', map.inSongAt300 === false);

    console.log('\n\x1b[1m— paper never starts over a song —\x1b[0m');
    const during = await p.evaluate(() => {
        window.__setBed(40); window.__played = [];
        playAtmosphere('sound/paper_rustling1.wav', 0.9);
        playAtmosphere('sound/murmur.wav', 0.55);
        playAtmosphere('sound/pen_on_paper.wav', 0.7);
        playAtmosphere('sound/paper_rustling2.wav', 0.8);
        return { played: window.__played.slice(), voices: atmosphereVoices.size };
    });
    ok('not one papery sound fires mid-song', during.played.length === 0, JSON.stringify(during.played));
    ok('and none is left running', during.voices === 0, String(during.voices));

    console.log('\n\x1b[1m— but they play freely in the gaps —\x1b[0m');
    const gap = await p.evaluate(() => {
        window.__setBed(95); window.__played = [];
        playAtmosphere('sound/paper_rustling1.wav', 0.9);
        playAtmosphere('sound/murmur.wav', 0.55);
        return { played: window.__played.slice(), voices: atmosphereVoices.size };
    });
    ok('the rustle and the murmur both sound', gap.played.length === 2, JSON.stringify(gap.played));
    ok('and are tracked while they run', gap.voices === 2, String(gap.voices));

    console.log('\n\x1b[1m— a 66-second murmur is shown out when a song begins —\x1b[0m');
    const spill = await p.evaluate(async () => {
        // the murmur from the gap above is still running; now the song starts
        window.__setBed(120);
        await new Promise(r => setTimeout(r, 1200));   // the watchman ticks at 250ms
        return { voices: atmosphereVoices.size };
    });
    ok('the hall falls quiet as the strings come in', spill.voices === 0, String(spill.voices));

    console.log('\n\x1b[1m— UI clicks are never muzzled —\x1b[0m');
    const click = await p.evaluate(() => {
        window.__setBed(40); window.__played = [];
        playSfx('sound/UIclick.wav', 1.0);
        return window.__played.slice();
    });
    ok('a button still clicks mid-song', click.length === 1, JSON.stringify(click));

    console.log('\n\x1b[1m— a hidden tab stops competing with the one you are watching —\x1b[0m');
    const hidden = await p.evaluate(async () => {
        window.__setBed(95);
        playAtmosphere('sound/murmur.wav', 0.55);
        const before = atmosphereVoices.size;
        let paused = false;
        ambientAudio.pause = () => { paused = true; };
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
        document.dispatchEvent(new Event('visibilitychange'));
        await new Promise(r => setTimeout(r, 900));
        return { before, paused, voices: atmosphereVoices.size };
    });
    ok('its atmosphere was running first', hidden.before === 1, String(hidden.before));
    ok('hiding the tab pauses its music bed', hidden.paused === true);
    ok('…and silences its atmosphere too', hidden.voices === 0, String(hidden.voices));

    const shown = await p.evaluate(async () => {
        let resumed = false;
        ambientAudio.play = () => { resumed = true; return Promise.resolve(); };
        document.getElementById('game-screen').classList.remove('hidden');
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
        document.dispatchEvent(new Event('visibilitychange'));
        await new Promise(r => setTimeout(r, 200));
        return { resumed };
    });
    ok('and coming back resumes it where it left off', shown.resumed === true);

    ok('no page errors through the whole run', errs.length === 0, errs.join(' | '));
    await b.close();
    console.log(`\n\x1b[1m${pass} passed, ${fail} failed\x1b[0m`);
    process.exit(fail ? 1 : 0);
})().catch(e => { console.error('BLEW UP', e); process.exit(2); });
