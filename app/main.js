// ============================================================================
//  HEGEMONY — desktop shell (Electron main process)
//
//  The app is the game's own server plus its own browser engine in one box.
//  On launch it:
//     1. picks a free port and starts server.js (the same one Render runs),
//        with the ledgers written to ~/Library/Application Support/Hegemony
//     2. opens a window on http://localhost:<port>
//  Nothing goes through Chrome, Safari or a school web filter: the page is
//  served from inside the app and rendered by the app.
//
//  Friends on the same wifi can join from a browser at the LAN address shown
//  in the Game menu — or, if their browsers are filtered too, from their own
//  copy of this app via  Game → Join a Friend's Game…
// ============================================================================

const { app, BrowserWindow, Menu, dialog, shell, ipcMain, clipboard, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const net = require('net');
const os = require('os');
const http = require('http');

// ---- where things are --------------------------------------------------------
// Packaged: the game folder is copied to Hegemony.app/Contents/Resources/game.
// Unpackaged (`npx electron .` inside app/): the parent folder IS the game.
const GAME_DIR = app.isPackaged
    ? path.join(process.resourcesPath, 'game')
    : path.join(__dirname, '..');
const DATA_DIR = path.join(app.getPath('userData'), 'data');
const LOG_PATH = path.join(app.getPath('userData'), 'hegemony.log');

function log(...parts) {
    const line = `[${new Date().toISOString()}] ${parts.map(p => (p && p.stack) || String(p)).join(' ')}\n`;
    try { fs.appendFileSync(LOG_PATH, line); } catch (e) {}
    process.stdout.write(line);
}

// Chromium's autoplay gate would otherwise swallow the first note of the
// soundtrack until the user clicks; inside our own app there's no reason for it.
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

// ---- the embedded server -----------------------------------------------------
let PORT = 0;
let serverStarted = false;

function portFree(port) {
    return new Promise(resolve => {
        const probe = net.createServer();
        probe.once('error', () => resolve(false));
        probe.once('listening', () => probe.close(() => resolve(true)));
        probe.listen(port, '0.0.0.0');
    });
}

async function pickPort() {
    for (let p = 3000; p <= 3020; p++) if (await portFree(p)) return p;
    return 0;
}

function waitForServer(port, tries = 60) {
    return new Promise((resolve, reject) => {
        const attempt = n => {
            const req = http.get({ host: '127.0.0.1', port, path: '/', timeout: 1000 }, res => {
                res.resume();
                resolve();
            });
            req.on('error', () => n > 0 ? setTimeout(() => attempt(n - 1), 250) : reject(new Error('server never answered')));
            req.on('timeout', () => { req.destroy(); n > 0 ? setTimeout(() => attempt(n - 1), 250) : reject(new Error('server never answered')); });
        };
        attempt(tries);
    });
}

async function startServer() {
    PORT = await pickPort();
    if (!PORT) throw new Error('Ports 3000–3020 are all in use. Close some apps and try again.');
    try { fs.mkdirSync(DATA_DIR, { recursive: true }); } catch (e) {}
    process.env.PORT = String(PORT);
    process.env.HEGEMONY_DATA_DIR = DATA_DIR;
    const serverPath = path.join(GAME_DIR, 'server.js');
    if (!fs.existsSync(serverPath)) throw new Error(`The game files are missing from the app bundle (expected ${serverPath}).`);
    // Keep the server's chatter in our log rather than a terminal nobody sees.
    console.log = (...a) => log('[server]', ...a);
    console.error = (...a) => log('[server!]', ...a);
    require(serverPath);
    await waitForServer(PORT);
    serverStarted = true;
    log(`server up on port ${PORT}, game dir ${GAME_DIR}, data dir ${DATA_DIR}`);
}

// ---- addresses ---------------------------------------------------------------
function lanAddresses() {
    const out = [];
    const ifs = os.networkInterfaces();
    for (const name of Object.keys(ifs)) {
        for (const i of ifs[name] || []) {
            if (i.family === 'IPv4' && !i.internal) out.push(i.address);
        }
    }
    // Wi-Fi / Ethernet first, VPN tunnels and Docker-ish ranges after
    out.sort((a, b) => (a.startsWith('192.168.') || a.startsWith('10.') ? 0 : 1) - (b.startsWith('192.168.') || b.startsWith('10.') ? 0 : 1));
    return out;
}
const myUrl = () => `http://localhost:${PORT}`;
const lanUrl = () => { const a = lanAddresses()[0]; return a ? `http://${a}:${PORT}` : ''; };

// Accepts "10.0.0.5", "10.0.0.5:3001", "http://10.0.0.5:3000/", "joeys-macbook.local"
function normaliseAddress(raw) {
    let s = String(raw || '').trim();
    if (!s) return '';
    s = s.replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
    if (!/^[A-Za-z0-9.\-:\[\]]+$/.test(s)) return '';
    if (!/:\d+$/.test(s)) s += ':3000';
    return `http://${s}`;
}

// ---- windows -----------------------------------------------------------------
let win = null;
let joinWin = null;
let currentServer = '';   // '' = my own server, otherwise a friend's URL

function setTitle() {
    if (!win) return;
    if (currentServer) win.setTitle(`Hegemony  ·  joined ${currentServer.replace(/^http:\/\//, '')}`);
    else {
        const lan = lanUrl();
        win.setTitle(lan ? `Hegemony  ·  friends join at ${lan.replace(/^http:\/\//, '')}` : 'Hegemony');
    }
}

function goTo(url) {
    currentServer = (url === myUrl()) ? '' : url;
    setTitle();
    win.loadURL(url);
}

function createWindow() {
    win = new BrowserWindow({
        width: 1440, height: 900, minWidth: 1024, minHeight: 680,
        title: 'Hegemony',
        backgroundColor: '#15130f',
        show: false,
        webPreferences: {
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
            spellcheck: false,
            backgroundThrottling: false   // battle cinematics keep their timing when the window is behind another
        }
    });
    win.once('ready-to-show', () => win.show());
    // Page zoom stays at 100%: the trackpad pinch and ⌘+/− would otherwise
    // scale the whole interface instead of the map.
    try { win.webContents.setVisualZoomLevelLimits(1, 1); win.webContents.setZoomFactor(1); } catch (e) {}
    win.webContents.on('zoom-changed', () => { try { win.webContents.setZoomFactor(1); } catch (e) {} });
    // The page sets its own <title>; ours carries the LAN address, which is more useful.
    win.webContents.on('page-title-updated', e => { e.preventDefault(); setTitle(); });
    // Links out of the game (if any) open in the default browser, never in-app.
    win.webContents.setWindowOpenHandler(({ url }) => {
        if (/^https?:/i.test(url) && !url.startsWith(myUrl()) && !(currentServer && url.startsWith(currentServer))) shell.openExternal(url);
        return { action: 'deny' };
    });
    win.webContents.on('did-fail-load', (e, code, desc, url, isMainFrame) => {
        if (!isMainFrame || code === -3 /* aborted by a newer navigation */) return;
        log(`load failed ${code} ${desc} ${url}`);
        if (currentServer) {
            dialog.showMessageBox(win, {
                type: 'warning', title: 'Could not reach that game',
                message: `Nothing answered at ${currentServer}.`,
                detail: 'Check that your friend has Hegemony open, that you are both on the same wifi, and that you typed the address exactly as shown in their title bar.',
                buttons: ['Back to my table']
            }).then(() => goTo(myUrl()));
        }
    });
    win.on('closed', () => { win = null; });
    // Build-time smoke test: HEGEMONY_SMOKE_SHOT=/path.png screenshots the loaded game and quits.
    if (process.env.HEGEMONY_SMOKE_SHOT) {
        let loads = 0;
        win.webContents.on('did-finish-load', () => setTimeout(async () => {
            loads++;
            if (loads === 1 && process.env.HEGEMONY_SMOKE_JOIN) { goTo(normaliseAddress(process.env.HEGEMONY_SMOKE_JOIN)); return; }
            try {
                const img = await win.webContents.capturePage();
                fs.writeFileSync(process.env.HEGEMONY_SMOKE_SHOT, img.toPNG());
                const title = await win.webContents.executeJavaScript('location.href + " | " + document.title + " | " + (typeof GAME_BUILD !== "undefined" ? GAME_BUILD : "?") + " | socket=" + (typeof socket !== "undefined" && socket.connected)');
                log('smoke:', title, '| title bar:', win.getTitle());
            } catch (e) { log('smoke failed:', e); }
            app.quit();
        }, 6000));
    }
    goTo(myUrl());
}

function openJoinDialog() {
    if (!win) return;
    if (joinWin) { joinWin.focus(); return; }
    joinWin = new BrowserWindow({
        parent: win, modal: true, width: 460, height: 300, resizable: false, minimizable: false,
        title: 'Join a Friend\'s Game', backgroundColor: '#1d1a14', show: false,
        webPreferences: { preload: path.join(__dirname, 'join-preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true }
    });
    joinWin.setMenuBarVisibility(false);
    joinWin.loadFile(path.join(__dirname, 'join.html'));
    joinWin.once('ready-to-show', () => joinWin.show());
    joinWin.on('closed', () => { joinWin = null; });
}

ipcMain.on('join:submit', (e, raw) => {
    const url = normaliseAddress(raw);
    if (joinWin) joinWin.close();
    if (!url) {
        dialog.showMessageBox(win, { type: 'info', title: 'Hegemony', message: 'That doesn\'t look like an address.', detail: 'It should look like 10.0.0.12:3000 — the numbers in your friend\'s title bar.' });
        return;
    }
    log(`joining ${url}`);
    goTo(url);
});
ipcMain.on('join:cancel', () => { if (joinWin) joinWin.close(); });

// ---- menu --------------------------------------------------------------------
function copyLan() {
    const lan = lanUrl();
    if (!lan) {
        dialog.showMessageBox(win, { type: 'info', title: 'Hegemony', message: 'This Mac isn\'t on a network right now.', detail: 'Join a wifi network and friends can connect to you.' });
        return;
    }
    clipboard.writeText(lan);
    dialog.showMessageBox(win, {
        type: 'info', title: 'Hegemony', message: `Friends join at  ${lan}`,
        detail: 'Copied to the clipboard. Send it to them — they open it in a browser, or in their own Hegemony app under Game → Join a Friend\'s Game… Then give them your 4-letter room code.\n\nEveryone must be on the same wifi.'
    });
}

function buildMenu() {
    const isMac = process.platform === 'darwin';
    const template = [
        ...(isMac ? [{
            label: app.name,
            submenu: [
                { label: 'About Hegemony', click: () => dialog.showMessageBox(win, { type: 'info', title: 'Hegemony', message: 'Hegemony', detail: `A grand-strategy game.\n\nThis copy runs its own server on port ${PORT}.\nLedgers and logs: ${app.getPath('userData')}` }) },
                { type: 'separator' },
                { role: 'hide' }, { role: 'hideOthers' }, { role: 'unhide' },
                { type: 'separator' },
                { role: 'quit' }
            ]
        }] : []),
        {
            label: 'Game',
            submenu: [
                { label: 'My Table', accelerator: 'CmdOrCtrl+1', click: () => win && goTo(myUrl()) },
                { label: 'Join a Friend\'s Game…', accelerator: 'CmdOrCtrl+J', click: openJoinDialog },
                { label: 'Copy My LAN Address', accelerator: 'CmdOrCtrl+L', click: copyLan },
                { type: 'separator' },
                { label: 'Reload', accelerator: 'CmdOrCtrl+R', click: () => win && win.webContents.reload() },
                { label: 'Toggle Full Screen', accelerator: isMac ? 'Ctrl+Cmd+F' : 'F11', click: () => win && win.setFullScreen(!win.isFullScreen()) },
                { type: 'separator' },
                { label: 'Open Logs Folder', click: () => shell.openPath(app.getPath('userData')) },
                { label: 'Developer Tools', accelerator: isMac ? 'Alt+Cmd+I' : 'Ctrl+Shift+I', click: () => win && win.webContents.toggleDevTools() },
                ...(isMac ? [] : [{ type: 'separator' }, { role: 'quit' }])
            ]
        },
        { label: 'Edit', submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
        // No View menu: browser page-zoom (⌘+ / ⌘−) is not the map zoom and only confuses.
        { role: 'windowMenu' }
    ];
    Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// ---- lifecycle ---------------------------------------------------------------
app.whenReady().then(async () => {
    try {
        const iconPng = path.join(__dirname, 'icon.png');
        if (process.platform === 'darwin' && app.dock && fs.existsSync(iconPng)) app.dock.setIcon(nativeImage.createFromPath(iconPng));
    } catch (e) {}
    try {
        await startServer();
    } catch (err) {
        log('server failed to start:', err);
        dialog.showErrorBox('Hegemony could not start', `${err.message}\n\nLog: ${LOG_PATH}`);
        app.quit();
        return;
    }
    // What the renderer actually has to draw with — the first thing to read
    // in the log if the map is slow.
    try { log('gpu:', JSON.stringify(app.getGPUFeatureStatus())); } catch (e) {}
    buildMenu();
    createWindow();
    app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

// A game is a game: closing the window ends the session (and the server).
app.on('window-all-closed', () => app.quit());

process.on('uncaughtException', err => {
    log('uncaught:', err);
    if (!serverStarted) {
        dialog.showErrorBox('Hegemony could not start', `${err.message}\n\nLog: ${LOG_PATH}`);
        app.quit();
    }
});
