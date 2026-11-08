// Finds the Chromium that playwright-core shipped, wherever this environment
// put it. Hard-coding the build number (…/chromium-1194/…) meant every test in
// the suite died the day the image was rebuilt.
const fs = require('fs'), path = require('path');
module.exports = function chromePath() {
    if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH;
    const roots = [process.env.PLAYWRIGHT_BROWSERS_PATH || '/opt/pw-browsers'];
    const names = ['chrome-linux64/chrome', 'chrome-linux/chrome', 'chrome-headless-shell-linux64/chrome-headless-shell'];
    for (const root of roots) {
        let dirs = [];
        try { dirs = fs.readdirSync(root).filter(d => /^chromium/.test(d)).sort().reverse(); } catch (e) {}
        for (const d of dirs) for (const n of names) {
            const p = path.join(root, d, n);
            if (fs.existsSync(p)) return p;
        }
    }
    try { return require('playwright-core').chromium.executablePath(); } catch (e) {}
    throw new Error('no chromium found under ' + roots.join(', '));
};
