// ============================================================================
//  HEGEMONY — build the standalone app
//
//  Run via "Build Hegemony App.command" (or `node build.js` inside app/).
//
//  1. Stages a lean copy of the game into app/build/game: index.html, the
//     server and its libraries, the map, the vendored fonts/flags, the JPEG
//     art and ONLY the sound files index.html actually plays — not the 170 MB
//     of raw .wav masters.
//  2. Wraps it with Electron (its own Chromium + Node) into Hegemony.app.
//  3. Ad-hoc signs it so Apple Silicon will run it, zips it for sharing, and
//     puts a copy on the Desktop.
//
//  Options:  --arch=arm64|x64|universal   (default: this Mac's chip)
//            --platform=darwin|linux|win32 (default: this machine)
// ============================================================================

const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync, spawnSync } = require('child_process');

const APP = __dirname;
const ROOT = path.join(APP, '..');
const STAGE = path.join(APP, 'build', 'game');
const OUT = path.join(APP, 'dist');

const argv = Object.fromEntries(process.argv.slice(2).map(a => { const m = a.match(/^--([^=]+)=(.*)$/); return m ? [m[1], m[2]] : [a.replace(/^--/, ''), true]; }));
const platform = argv.platform || process.platform;
const arch = argv.arch || (process.arch === 'arm64' ? 'arm64' : 'x64');

const say = s => process.stdout.write(s + '\n');
const rmrf = p => fs.rmSync(p, { recursive: true, force: true });
const exists = p => { try { fs.accessSync(p); return true; } catch (e) { return false; } };
const copy = (from, to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.cpSync(from, to, { recursive: true, dereference: true }); };
const mb = n => (n / 1048576).toFixed(1) + ' MB';
function dirSize(p) {
    let n = 0;
    for (const e of fs.readdirSync(p, { withFileTypes: true })) {
        const q = path.join(p, e.name);
        n += e.isDirectory() ? dirSize(q) : fs.statSync(q).size;
    }
    return n;
}

// ---- 1. stage the game -------------------------------------------------------
say('• Staging the game…');
rmrf(STAGE);
fs.mkdirSync(STAGE, { recursive: true });

const index = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

const files = ['index.html', 'server.js', 'package.json', 'panzoom.min.js', 'favicon.ico', 'robots.txt']
    .concat(fs.readdirSync(ROOT).filter(f => /^neighbor_list.*\.json$/.test(f)));
for (const f of files) if (exists(path.join(ROOT, f))) copy(path.join(ROOT, f), path.join(STAGE, f));

for (const d of ['maps', 'vendor']) if (exists(path.join(ROOT, d))) copy(path.join(ROOT, d), path.join(STAGE, d));

// the server's libraries — install them if this folder has never been run
if (!exists(path.join(ROOT, 'node_modules', 'express')) || !exists(path.join(ROOT, 'node_modules', 'socket.io'))) {
    say('  installing the server libraries first (needs internet once)…');
    const r = spawnSync(npmBin(), ['install', '--omit=dev', '--no-audit', '--no-fund'], { cwd: ROOT, stdio: 'inherit' });
    if (r.status !== 0) { say('✘ npm install failed in the game folder.'); process.exit(1); }
}
copy(path.join(ROOT, 'node_modules'), path.join(STAGE, 'node_modules'));

// art: every JPEG, plus any PNG the page names outright
const artDir = path.join(ROOT, 'art');
if (exists(artDir)) {
    const named = new Set((index.match(/art\/[A-Za-z0-9_.\-]+\.png/g) || []).map(s => s.slice(4)));
    let n = 0;
    for (const f of fs.readdirSync(artDir)) {
        if (/\.(jpe?g|webp|gif|svg)$/i.test(f) || named.has(f)) { copy(path.join(artDir, f), path.join(STAGE, 'art', f)); n++; }
    }
    say(`  art: ${n} files`);
}

// sound: only what index.html plays
const soundDir = path.join(ROOT, 'sound');
if (exists(soundDir)) {
    const used = new Set((index.match(/sound\/[A-Za-z0-9_.\-]+\.(?:mp3|wav|ogg|m4a)/g) || []).map(s => s.slice(6)));
    let n = 0, missing = [];
    for (const f of used) {
        if (exists(path.join(soundDir, f))) { copy(path.join(soundDir, f), path.join(STAGE, 'sound', f)); n++; }
        else missing.push(f);
    }
    say(`  sound: ${n} files${missing.length ? ' (missing: ' + missing.join(', ') + ')' : ''}`);
}
say(`  staged ${mb(dirSize(STAGE))}`);

// ---- 2. icon -----------------------------------------------------------------
let icon;
if (platform === 'darwin') {
    const icns = path.join(APP, 'build', 'icon.icns');
    try {
        const set = path.join(APP, 'build', 'icon.iconset');
        rmrf(set); fs.mkdirSync(set, { recursive: true });
        const src = path.join(APP, 'icon.png');
        for (const [name, px] of [['16x16', 16], ['16x16@2x', 32], ['32x32', 32], ['32x32@2x', 64], ['128x128', 128], ['128x128@2x', 256], ['256x256', 256], ['256x256@2x', 512], ['512x512', 512], ['512x512@2x', 1024]]) {
            execFileSync('sips', ['-z', String(px), String(px), src, '--out', path.join(set, `icon_${name}.png`)], { stdio: 'ignore' });
        }
        execFileSync('iconutil', ['-c', 'icns', set, '-o', icns], { stdio: 'ignore' });
        icon = icns;
    } catch (e) { say('  (no .icns — the app will use the plain Electron icon)'); }
} else if (platform === 'win32' && exists(path.join(APP, 'icon.ico'))) icon = path.join(APP, 'icon.ico');
else if (platform === 'linux') icon = path.join(APP, 'icon.png');

// ---- 3. package --------------------------------------------------------------
say(`• Packaging for ${platform}/${arch}…`);
const { packager } = require('@electron/packager');
packager({
    dir: APP,
    out: OUT,
    name: 'Hegemony',
    executableName: 'Hegemony',
    platform, arch,
    overwrite: true,
    asar: false,
    prune: true,
    icon,
    extraResource: [STAGE],
    appBundleId: 'com.joeyross.hegemony',
    appCategoryType: 'public.app-category.strategy-games',
    appCopyright: 'Joseph Ross',
    ignore: [/^\/build($|\/)/, /^\/dist($|\/)/, /^\/\.git/, /^\/Build Hegemony App\.command$/]
}).then(paths => {
    const appDir = paths[0];
    say(`  built ${appDir}`);
    if (platform === 'darwin') finishMac(appDir);
    else say(`\nDone. The app is in ${appDir}`);
}).catch(err => { say('✘ packaging failed: ' + (err && err.message || err)); process.exit(1); });

function finishMac(appDir) {
    const appPath = path.join(appDir, 'Hegemony.app');
    // Ad-hoc signature: Apple Silicon refuses to launch an unsigned binary at all.
    const cs = spawnSync('codesign', ['--force', '--deep', '--sign', '-', appPath], { stdio: 'ignore' });
    say(cs.status === 0 ? '  signed (ad-hoc)' : '  (codesign not available — the app may still open; if not, run the Build again after installing Xcode Command Line Tools)');

    const desk = path.join(os.homedir(), 'Desktop', 'Hegemony.app');
    try { rmrf(desk); copy(appPath, desk); say(`  copied to ${desk}`); } catch (e) { say('  (could not copy to the Desktop: ' + e.message + ')'); }

    const zip = path.join(OUT, `Hegemony-mac-${arch}.zip`);
    rmrf(zip);
    const z = spawnSync('ditto', ['-c', '-k', '--keepParent', appPath, zip], { stdio: 'ignore' });
    if (z.status === 0) say(`  zipped for sharing: ${zip} (${mb(fs.statSync(zip).size)})`);

    say('');
    say('Done. Hegemony.app is on your Desktop — double-click it to play.');
    say('Drag it into Applications if you like; it works from anywhere.');
    spawnSync('open', ['-R', desk], { stdio: 'ignore' });
}

function npmBin() {
    const dir = path.dirname(process.execPath);
    for (const c of [path.join(dir, 'npm'), '/opt/homebrew/bin/npm', '/usr/local/bin/npm']) if (exists(c)) return c;
    return 'npm';
}
