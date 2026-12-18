import { getDesign, setDesign } from './design.js'; // first: applies the saved interface style
import '@material/web/all.js';
import { exec, toast } from 'kernelsu-alt';
import { setupRoute } from './route.js';
import { getString, loadTranslations } from './language.js';
import * as patchModule from './page/patch.js';
import * as kpmModule from './page/kpm.js';
import * as excludeModule from './page/exclude.js';
import { initAbout } from './about.js';

export const modDir = '/data/adb/modules/leafer-kp-standalone';
export const persistDir = '/data/adb/leafer-kp';

export let MAX_CHUNK_SIZE = 96 * 1024;

async function updateStatus() {
    const version = await patchModule.getInstalledVersion();
    const versionText = document.getElementById('version');
    const notInstalled = document.getElementById('not-installed');
    const working = document.getElementById('working');
    const installedOnly = document.querySelectorAll('.installed-only');
    if (version) {
        versionText.textContent = version;
        kpmModule.refreshKpmList();
        initRehook();
        installedOnly.forEach(el => el.removeAttribute('hidden'));
    } else {
        installedOnly.forEach(el => el.setAttribute('hidden', ''));
    }
    notInstalled.classList.toggle('hidden', version);
    working.classList.toggle('hidden', !version);
    document.getElementById('brand-sub').textContent = getString(version ? 'brand_sub_working' : 'brand_sub_not_installed');
}

// Metadata of KPMs, app labels and process output are untrusted: never put them in innerHTML / a shell as-is.
export function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// POSIX single-quote escaping: the result is always ONE literal shell word.
export function shq(value) {
    return "'" + String(value ?? '').replace(/'/g, "'\\''") + "'";
}

// File-system safe key for a KPM name (used for /data/adb/leafer-kp/kpm/<key>.kpm); no slashes, quotes or dots-only names.
export function fileKey(name) {
    const key = String(name ?? '').replace(/[^A-Za-z0-9._@+-]/g, '_').replace(/^\.+/, '_');
    return key || '_';
}

// A KPM name that may be passed to kptools as-is (-E <name>).
export function isSafeKpmName(name) {
    return /^[A-Za-z0-9._@+-]+$/.test(String(name ?? ''));
}

export function escapeShell(cmd) {
    if (cmd === '' || cmd === null || cmd === undefined) return '""';
    return '"' + cmd.replace(/[\\"$`'[\]]/g, '\\$&') + '"';
}

export async function initInfo() {
    const result = await exec('uname -r && getprop ro.build.version.release && getprop ro.build.fingerprint && getenforce');
    if (import.meta.env.DEV) { // vite debug
        result.stdout = '6.18.2-linux\n16\nLinuxPC\nEnforcing';
    }
    const info = result.stdout.trim().split('\n');
    document.getElementById('kernel-release').textContent = info[0];
    document.getElementById('system').textContent = info[1];
    document.getElementById('fingerprint').textContent = info[2];
    document.getElementById('selinux').textContent = info[3];
}

async function reboot(reason = "") {
    if (reason === "recovery") {
        // KEYCODE_POWER = 26, hide incorrect "Factory data reset" message
        await exec("/system/bin/input keyevent 26");
    }
    exec(`/system/bin/svc power reboot ${reason} || /system/bin/reboot ${reason}`);
}

async function initRehook() {
    const rehook = document.getElementById('rehook');
    const rehookRipple = rehook.querySelector('md-ripple');
    const rehookSwitch = rehook.querySelector('md-switch');
    const isEnabled = await updateRehookStatus();
    if (isEnabled === null) {
        rehookRipple.disabled = true;
        rehookSwitch.disabled = true;
        return;
    }
    rehookSwitch.addEventListener('change', () => {
        setRehookMode(rehookSwitch.selected);
    });
}

async function updateRehookStatus() {
    const rehook = document.getElementById('rehook');
    const rehookSwitch = rehook.querySelector('md-switch');

    let isEnabled = null;

    const result = await exec(`kpatch rehook_status`, { env: { PATH: `${modDir}/bin` } });
    if (result.errno === 0) {
        const mode = result.stdout.split(':')[1].trim();
        if (mode === 'enabled') {
            isEnabled = true;
        } else if (mode === 'disabled') {
            isEnabled = false;
        }
        rehookSwitch.selected = isEnabled;
    }

    return isEnabled;
}

function setRehookMode(isEnable) {
    const mode = isEnable ? "enable" : "disable";
    exec(`
        kpatch rehook ${mode} && echo ${mode} > ${persistDir}/rehook && sh "${modDir}/status.sh"`,
        { env: { PATH: `${modDir}/bin:$PATH` } }
    ).then((result) => {
        if (result.errno !== 0) {
            toast(getString('msg_error', result.stderr));
            return;
        }
        updateRehookStatus();
    })
}

function getMaxChunkSize() {
    exec('getconf ARG_MAX').then((result) => {
        try {
            const max_arg = parseInt(result.stdout.trim());
            if (!isNaN(max_arg)) {
                // max_arg * 0.75 (base64 size increase) - command length
                MAX_CHUNK_SIZE = Math.floor(max_arg * 0.75) - 1024;
            }
        } catch (e) { }
    });
}

export function linkRedirect(link) {
    toast(getString('msg_redirecting_to', link));
    setTimeout(() => {
        exec(`am start -a android.intent.action.VIEW -d ${link}`)
            .then(({ errno }) => {
                if (errno !== 0) {
                    toast(getString('msg_failed_open_link'));
                    window.open(link, "_blank");
                }
            });
    }, 100);
}


// ---- Tap a row to copy its value ----
async function copyText(text) {
    try {
        await navigator.clipboard.writeText(text);
    } catch (e) {
        const area = document.createElement('textarea');
        area.value = text;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        try { document.execCommand('copy'); } catch (err) { /* ignore */ }
        area.remove();
    }
    toast(getString('msg_copied'));
}

function setupCopyRows() {
    document.querySelectorAll('.row.copyable').forEach(row => {
        row.addEventListener('click', () => {
            const value = document.getElementById(row.dataset.copy)?.textContent?.trim();
            if (value) copyText(value);
        });
    });
}

// ---- Appearance: Leafer palette (default) or Material You colors from the manager ----
const COLORS_KEY = 'leafer-kp_system_colors';

function applyColorMode(system) {
    document.documentElement.dataset.colors = system ? 'system' : 'leafer';
}

function setupAppearance() {
    let system = false;
    try { system = localStorage.getItem(COLORS_KEY) === 'true'; } catch (e) { /* storage unavailable */ }
    applyColorMode(system);
    const toggle = document.getElementById('system-colors-switch');
    toggle.selected = system;
    toggle.addEventListener('change', () => {
        applyColorMode(toggle.selected);
        try { localStorage.setItem(COLORS_KEY, String(toggle.selected)); } catch (e) { /* ignore */ }
    });
}

// ---- Interface style: Material Design 3 <-> Leafer Fluent (previous design) ----
function setupDesign() {
    const row = document.getElementById('design');
    const dialog = document.getElementById('design-dialog');
    const label = document.getElementById('current-design');
    const radios = dialog.querySelectorAll('md-radio[name="design"]');

    const refresh = () => {
        const d = getDesign();
        radios.forEach(r => { r.checked = r.value === d; });
        label.textContent = getString(d === 'fluent' ? 'design_fluent' : 'design_m3');
    };
    refresh();
    row.onclick = () => { refresh(); dialog.show(); };
    dialog.querySelector('.cancel').onclick = () => dialog.close();
    radios.forEach(r => r.addEventListener('change', () => {
        if (!r.checked) return;
        setDesign(r.value);
        refresh();
        setTimeout(() => dialog.close(), 150);
    }));
}

// ---- Bootloop protection (the logic lives in cli/leafer-kp -> patch/bootloop.sh) ----
const bootloopCli = (args) => exec(`sh ${shq(`${modDir}/cli/leafer-kp`)} bootloop ${args}`);

async function refreshBootloop() {
    const detail = document.getElementById('bootloop-detail');
    const sw = document.getElementById('bootloop-switch');
    const info = {};
    try {
        const r = await bootloopCli('info');
        if (r.errno === 0) r.stdout.split('\n').forEach(l => { const i = l.indexOf('='); if (i > 0) info[l.slice(0, i)] = l.slice(i + 1).trim(); });
    } catch (e) { /* module scripts not available: leave the defaults */ }
    const enabled = info.enabled !== '0';
    sw.selected = enabled;
    let text;
    if (!enabled) text = getString('bootloop_off');
    else if (info.has_good === '1') text = getString('bootloop_saved', new Date(Number(info.good_time) * 1000).toLocaleString());
    else text = getString('bootloop_none');
    if (enabled && info.last_event) text += ' · ⚠ ' + info.last_event;
    detail.textContent = text;
}

function setupBootloop() {
    const sw = document.getElementById('bootloop-switch');
    const dialog = document.getElementById('bootloop-restore-dialog');
    refreshBootloop();
    sw.addEventListener('change', async () => {
        await bootloopCli(sw.selected ? 'enable' : 'disable');
        refreshBootloop();
    });
    document.getElementById('bootloop-backup').onclick = async () => {
        toast(getString('msg_bootloop_saving'));
        const r = await bootloopCli('snapshot');
        toast(r.errno === 0 ? getString('msg_bootloop_saved') : (r.stderr || r.stdout).trim());
        refreshBootloop();
    };
    document.getElementById('bootloop-restore').onclick = () => dialog.show();
    dialog.querySelector('.cancel').onclick = () => dialog.close();
    dialog.querySelector('.confirm').onclick = async () => {
        dialog.close();
        const r = await bootloopCli('restore -y');
        toast(r.errno === 0 ? getString('msg_bootloop_restored') : (r.stderr || r.stdout).trim());
        refreshBootloop();
    };
}

document.addEventListener('DOMContentLoaded', async () => {
    document.querySelectorAll('[unresolved]').forEach(el => el.removeAttribute('unresolved'));
    const splash = document.getElementById('splash');
    if (splash) setTimeout(() => splash.querySelector('.splash-icon').classList.add('show'), 20);

    setupAppearance();
    initAbout();
    setupCopyRows();
    setupRoute();

    // language
    const language = document.getElementById('language');
    const languageDialog = document.getElementById('language-dialog');
    language.onclick = () => languageDialog.show();
    languageDialog.querySelector('.cancel').onclick = () => languageDialog.close();

    // patch/unpatch
    document.getElementById('embed').onclick = patchModule.embedKPM;
    document.getElementById('start').onclick = () => {
        document.querySelector('.trailing-btn').style.display = 'none';
        patchModule.patch("patch");
    }
    document.getElementById('unpatch').onclick = () => {
        document.querySelector('.trailing-btn').style.display = 'none';
        patchModule.patch("unpatch");
    }

    // reboot
    const rebootMenu = document.getElementById('reboot-menu');
    document.getElementById('reboot-btn').onclick = () => {
        rebootMenu.open = !rebootMenu.open;
    }
    rebootMenu.querySelectorAll('md-menu-item').forEach(item => {
        item.onclick = () => {
            reboot(item.getAttribute('data-reason'));
        }
    });
    document.getElementById('reboot-fab').onclick = () => reboot();

    getMaxChunkSize();

    await loadTranslations();
    setupDesign();
    setupBootloop();
    await Promise.all([updateStatus(), initInfo()]);

    excludeModule.initExcludePage();
    kpmModule.initKPMPage();

    // splash screen
    if (splash) {
        setTimeout(() => splash.classList.add('exit'), 50);
        setTimeout(() => splash.remove(), 400);
    }
});

// Overwrite default dialog animation
document.querySelectorAll('md-dialog').forEach(dialog => {
    const defaultOpenAnim = dialog.getOpenAnimation;
    const defaultCloseAnim = dialog.getCloseAnimation;

    dialog.getOpenAnimation = () => {
        const defaultAnim = defaultOpenAnim.call(dialog);
        const customAnim = {};
        Object.keys(defaultAnim).forEach(key => customAnim[key] = defaultAnim[key]);

        customAnim.dialog = [
            [
                [{ opacity: 0, transform: 'translateY(50px)' }, { opacity: 1, transform: 'translateY(0)' }],
                { duration: 300, easing: 'ease' }
            ]
        ];
        customAnim.scrim = [
            [
                [{ 'opacity': 0 }, { 'opacity': 0.32 }],
                { duration: 300, easing: 'linear' },
            ],
        ];
        customAnim.container = [];

        return customAnim;
    };

    dialog.getCloseAnimation = () => {
        const defaultAnim = defaultCloseAnim.call(dialog);
        const customAnim = {};
        Object.keys(defaultAnim).forEach(key => customAnim[key] = defaultAnim[key]);

        customAnim.dialog = [
            [
                [{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(-50px)' }],
                { duration: 300, easing: 'ease' }
            ]
        ];
        customAnim.scrim = [
            [
                [{ 'opacity': 0.32 }, { 'opacity': 0 }],
                { duration: 300, easing: 'linear' },
            ],
        ];
        customAnim.container = [];

        return customAnim;
    };
});
