// 🎶 A CHART'S OWN MUSIC — Asia plays the European bed's paper-and-murmur
// texture (looped, music-free) with its own songs laid over it one at a time,
// shuffled, with plain texture between them; Europe keeps the mixed bed. The
// atmosphere layer treats a playing song as a song: no rustles over it.
const { chromium } = require('playwright-core');
const chromePath = require('./_chrome');
let pass = 0, fail = 0;
const ok = (n, c, e = '') => {
    if (c) { pass++; console.log(`  \x1b[32m✔\x1b[0m ${n}`); }
    else { fail++; console.log(`  \x1b[31m✘ ${n}\x1b[0m${e ? '  → ' + e : ''}`); }
};
(async () => {
    const b = await chromium.launch({ executablePath: chromePath(), args: ['--autoplay-policy=no-user-gesture-required'] });
    const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
    const errs = []; p.on('pageerror', e => { if (!/Panzoom/.test(e.message)) errs.push(e.message); });
    await p.goto('http://localhost:3100/index.html', { waitUntil: 'domcontentloaded' });
    await p.waitForTimeout(900);

    console.log('\n\x1b[1m— the files are on the shelf —\x1b[0m');
    const files = await p.evaluate(async () => {
        const out = {};
        for (const f of THEATER_MUSIC['Asia'].songs.concat([THEATER_MUSIC['Asia'].texture])) {
            const r = await fetch(f, { method: 'HEAD' }); out[f] = r.ok;
        }
        return out;
    });
    ok('four Asian songs and the texture loop answer', Object.values(files).every(Boolean), JSON.stringify(files));

    console.log('\n\x1b[1m— Asia: the texture, then the songs —\x1b[0m');
    const asia = await p.evaluate(async () => {
        document.getElementById('game-screen').classList.remove('hidden');
        selectPresetNation('Persia', '#1e8449', '🦁'); mySelectedCapital = 'Isfahan'; audioEnabled = true;
        initializeTheaterMap('Asia', [{ id: 'seat_1', name: 'Me', isHost: true, isAI: false, nation: { name: 'Persia', color: '#1e8449', capital: 'Isfahan', flag: '🦁' } }], 'seat_1', false);
        await new Promise(r => setTimeout(r, 2000));
        const bed = ambientAudio.src, pending = songPlaying(), music = !!theaterMusic, preloaded = songPreloaded && songPreloaded.src.split('/').pop();
        const playing = songPlaying(), src = songAudio && songAudio.src, inSong = ambientInSong(), vol = songAudio && songAudio.volume, texture = ambientAudio.volume;
        const before = atmosphereVoices.size; playAtmosphere('sound/paper_rustling1.wav', 0.5); const refused = atmosphereVoices.size === before;
        // the song ends: a gap, then the next
        songAudio.dispatchEvent(new Event('ended'));
        await new Promise(r => setTimeout(r, 100));
        const gapSet = !!songTimer && !songAudio;
        await new Promise(r => setTimeout(r, 1800));
        const textureBack = ambientAudio.volume;
        // a war dips the bed and the song together
        if (songTimer) { clearTimeout(songTimer); songTimer = null; }
        playNextSong(); await new Promise(r => setTimeout(r, 800));
        const second = songAudio && songAudio.src;
        fadeAmbientTo(0.08); await new Promise(r => setTimeout(r, 3000));
        const dipped = { bed: ambientAudio.volume, song: songAudio && songAudio.volume };
        fadeAmbientTo(0.4); await new Promise(r => setTimeout(r, 3000));
        const back = { bed: ambientAudio.volume, song: songAudio && songAudio.volume };
        // in order: 1, 2, then 3 and 4 still to come
        const seen = [src, second].map(x => x && x.split('/').pop()).concat(songQueue.map(x => x.split('/').pop()));
        return { bed, pending, music, preloaded, playing, src, inSong, vol, texture, textureBack, refused, gapSet, second, dipped, back, seen };
    });
    ok('the bed is the music-free texture, and the first song opens with the chart', /ambient_texture\.mp3$/.test(asia.bed) && asia.pending && asia.music, JSON.stringify([asia.bed, asia.pending]));
    ok('the next song is already fetched', asia.preloaded === 'asiasong2.mp3', String(asia.preloaded));
    ok('a song plays, at the bed\'s level', asia.playing && /asiasong[1-4]\.mp3$/.test(asia.src) && Math.abs(asia.vol - 0.4) < 0.01, JSON.stringify([asia.playing, asia.src, asia.vol]));
    ok('while it plays, the atmosphere layer holds its rustles', asia.inSong && asia.refused);
    ok('…and the paper-and-murmur texture itself is ducked almost to silence under the song', asia.texture <= 0.05, String(asia.texture));
    ok('when the song ends the texture eases back up', asia.textureBack > 0.3, String(asia.textureBack));
    ok('when it ends, a gap is set before the next', asia.gapSet);
    ok('the war dips the song (the texture stays under it), and restores it', asia.dipped.song < 0.12 && asia.dipped.bed <= asia.dipped.song + 0.01 && Math.abs(asia.back.song - 0.4) < 0.04 && asia.back.bed <= 0.05, JSON.stringify([asia.dipped, asia.back]));
    ok('the songs play in order: 1, 2, 3, 4', JSON.stringify(asia.seen) === JSON.stringify(['asiasong1.mp3', 'asiasong2.mp3', 'asiasong3.mp3', 'asiasong4.mp3']), JSON.stringify(asia.seen));

    console.log('\n\x1b[1m— the lobby, then Europe —\x1b[0m');
    const eu = await p.evaluate(async () => {
        stopSongs();
        const stopped = !songAudio && !songTimer;
        initializeTheaterMap('Europe', [{ id: 'seat_1', name: 'Me', isHost: true, isAI: false, nation: { name: 'France', color: '#3498db', capital: 'Paris', flag: '🇫🇷' } }], 'seat_1', false);
        await new Promise(r => setTimeout(r, 600));
        return { stopped, bed: ambientAudio.src, music: !!theaterMusic, pending: !!songTimer || songPlaying() };
    });
    ok('back in the lobby the band packs up', eu.stopped);
    ok('Europe keeps its mixed bed, with no song player', /ambient_audio_track\.mp3$/.test(eu.bed) && !eu.music && !eu.pending, JSON.stringify(eu));

    ok('no page errors through the whole run', errs.length === 0, errs.slice(0, 3).join(' / '));
    console.log(`\n\x1b[1m${pass} passed, ${fail} failed\x1b[0m`);
    await b.close();
    process.exit(fail ? 1 : 0);
})().catch(e => { console.error('BLEW UP', e); process.exit(2); });
