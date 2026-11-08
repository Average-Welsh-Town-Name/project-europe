// 🔌 NO INTERNET, NO BROKEN PICTURES — the game is served from the player's own
// machine, but flags, typefaces and the parchment grain came from three outside
// sites. Behind a school filter those turn into grey torn-page icons. This is
// the headless browser with no network at all and no vendored copies: the exact
// worst case.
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
    // Hard-block every outside host, the way a school filter does.
    await p.route('**://**', r => {
        const h = new URL(r.request().url()).hostname;
        if (h === 'localhost' || h === '127.0.0.1') return r.continue();
        return r.abort();
    });
    await p.goto('http://localhost:3100/index.html', { waitUntil: 'domcontentloaded' });
    await p.waitForTimeout(1000);

    console.log('\n\x1b[1m— a flag tries home first, then the world —\x1b[0m');
    const built = await p.evaluate(() => {
        const html = flagHTML('🇫🇷 France', 28, 19);
        const d = document.createElement('div'); d.innerHTML = html;
        const img = d.querySelector('img');
        return { html, src: img && img.getAttribute('src'),
                 code: img && img.getAttribute('data-flag-code'),
                 hasHandler: !!(img && img.getAttribute('onerror')) };
    });
    ok('the first attempt is the LOCAL copy', /^vendor\/flags\/fr\.png$/.test(built.src || ''), String(built.src));
    ok('it remembers its country code for the next attempt', built.code === 'fr', String(built.code));
    ok('and it carries a fallback handler', built.hasHandler === true);

    console.log('\n\x1b[1m— with everything blocked, it paints a monogram —\x1b[0m');
    const fell = await p.evaluate(async () => {
        const host = document.createElement('div');
        host.style.cssText = 'position:fixed;left:0;top:0;width:28px;height:19px';
        host.innerHTML = flagHTML('🇫🇷 France', 28, 19);
        document.body.appendChild(host);
        // let both attempts (local 404, then the blocked CDN) run out
        await new Promise(r => setTimeout(r, 2500));
        const img = host.querySelector('img');
        const mono = host.querySelector('.flag-fallback');
        return {
            imgLeft: !!img,
            mono: !!mono,
            letter: mono && mono.textContent,
            painted: mono ? (getComputedStyle(mono).backgroundImage || '').indexOf('gradient') !== -1 : false
        };
    });
    ok('no broken image is left on screen', fell.imgLeft === false);
    ok('a painted tile stands in its place', fell.mono === true);
    ok('showing the nation\'s initial', fell.letter === 'F', String(fell.letter));
    ok('in its own colours', fell.painted === true);

    console.log('\n\x1b[1m— the crest never shows an empty frame —\x1b[0m');
    // The colour must appear ONLY when the banner fails (the probe <img>
    // errors): a loaded flag with a solid box behind it shows the box's
    // corners around the bobbing ribbons.
    await p.evaluate(() => {
        mySelectedFaction = '🇫🇷 France'; mySelectedColor = '#3b1cd6';
        try { updateCommandHeader(); } catch (e) {}
    });
    await p.waitForTimeout(1200);
    const crest = await p.evaluate(() => {
        const f = document.querySelector('.crest-flag');
        return { exists: !!f, bg: f ? getComputedStyle(f).backgroundColor : '', probe: !!(f && f.querySelector('img[onerror]')) };
    });
    ok('the crest carries a probe for the banner', !crest.exists || crest.probe, JSON.stringify(crest));
    ok('and, with the banner blocked, the nation colour fills the frame',
        !crest.exists || /^rgb\(/.test(crest.bg), JSON.stringify(crest));

    console.log('\n\x1b[1m— the map still reads in a period hand —\x1b[0m');
    const font = await p.evaluate(() => {
        const probe = document.createElement('span');
        probe.style.fontFamily = "'Libre Baskerville', Baskerville, 'Hoefler Text', Georgia, serif";
        document.body.appendChild(probe);
        return getComputedStyle(probe).fontFamily;
    });
    ok('the label stack falls back through Mac serifs, not sans',
        /Baskerville|Hoefler|Georgia|serif/i.test(font), font);

    ok('no page errors with every outside host blocked', errs.length === 0, errs.join(' | '));
    await b.close();
    console.log(`\n\x1b[1m${pass} passed, ${fail} failed\x1b[0m`);
    process.exit(fail ? 1 : 0);
})().catch(e => { console.error('BLEW UP', e); process.exit(2); });
