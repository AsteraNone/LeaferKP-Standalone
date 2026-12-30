import { exec, spawn, toast } from 'kernelsu-alt';
import { modDir, initInfo, MAX_CHUNK_SIZE, escapeHtml, shq, fileKey, linkRedirect } from '../index.js';
import { getString } from '../language.js';
import { setupPullToRefresh } from '../pull-to-refresh.js';
import { navigateToEmbed } from '../route.js';
import { openMenu } from '../popup.js';
import { ICONS } from '../icons.js';

let allKpms = [];
let searchQuery = '';
let clickCount = 0;
let lastClickTime = 0;

async function getKpmInfo(path) {
    const result = await exec(`kptools -l -M ${shq(path)}`, { env: { PATH: `${modDir}/bin` } });
    if (import.meta.env.DEV) { // vite debug
        result.stdout = 'name=Test Module\nversion=1.0.0\ndescription=This is a test module\nauthor=KOWX712\nlicense=MIT\nargs=test';
    }
    const infoLines = result.stdout.trim().split('\n');

    const moduleInfo = {};
    infoLines.forEach(line => {
        const [key, ...valueParts] = line.split('=');
        moduleInfo[key] = valueParts.join('=');
    });

    return moduleInfo;
}

const cli = () => `sh ${shq(`${modDir}/cli/leafer-kp`)}`;

function parseKeyValues(lines) {
    const info = {};
    lines.forEach(line => {
        const i = line.indexOf('=');
        if (i > 0) info[line.slice(0, i)] = line.slice(i + 1);
    });
    return info;
}

// KPMs the kernel runs right now
async function getLoadedKpms() {
    const listResult = await exec(`kpatch kpm list && sh "${modDir}/status.sh"`, { env: { PATH: `${modDir}/bin:$PATH` } });
    const names = listResult.stdout.trim().split('\n').filter(line => line.trim());

    return Promise.all(names.map(async (moduleName) => {
        const infoResult = await exec(`kpatch kpm info ${shq(moduleName)}`, { env: { PATH: `${modDir}/bin` } });
        return { name: moduleName, ...parseKeyValues(infoResult.stdout.trim().split('\n')) };
    }));
}

// KPMs saved in /data/adb/leafer-kp/kpm (loaded at boot unless switched off)
async function getInstalledKpms() {
    const result = await exec(`${cli()} kpm state`);
    return result.stdout.split('[installed]')
        .map(block => parseKeyValues(block.trim().split('\n')))
        .filter(info => info.name);
}

async function getKpmList() {
    if (import.meta.env.DEV) { // vite debug: one of each state
        const base = { version: '1.0.0', author: 'Leafer', license: 'GPL v2', description: 'This is a test module', args: '' };
        return [
            { ...base, name: 'demo-embedded', loaded: true, embedded: true, installed: false, disabled: false },
            { ...base, name: 'demo-installed', loaded: true, embedded: false, installed: true, disabled: false, args: 'key=value' },
            { ...base, name: 'demo-pending', loaded: false, embedded: false, installed: true, disabled: false },
            { ...base, name: 'demo-switched-off', loaded: false, embedded: false, installed: true, disabled: true },
            { ...base, name: 'demo-temporary', loaded: true, embedded: false, installed: false, disabled: false },
        ];
    }

    const [loaded, installed] = await Promise.all([getLoadedKpms(), getInstalledKpms()]);
    const modules = new Map();
    installed.forEach(info => modules.set(info.name, {
        ...info, loaded: false, embedded: false, installed: true, disabled: info.disabled === '1'
    }));
    loaded.forEach(info => {
        const saved = modules.get(info.name);
        modules.set(info.name, {
            ...info,
            loaded: true,
            embedded: info.load_source === 'embedded',
            installed: !!saved,
            disabled: !!saved?.disabled
        });
    });
    return [...modules.values()].sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
}

async function controlModule(moduleName, action) {
    const result = await exec(`kpatch kpm ctl0 ${shq(moduleName)} ${shq(action)}`, { env: { PATH: `${modDir}/bin` } });
    toast(result.errno === 0 ? result.stdout : result.stderr);
}

async function loadModule(modulePath, args) {
    const result = await exec(`kpatch kpm load ${shq(modulePath)}${args ? ` ${shq(args)}` : ''}`, { env: { PATH: `${modDir}/bin` } });
    return result.errno === 0;
}

async function refreshKpmList() {
    const emptyMsg = document.getElementById('kpm-empty-msg');
    if (!allKpms.length) {
        emptyMsg.textContent = getString('status_loading');
        emptyMsg.classList.remove('hidden');
    }
    allKpms = await getKpmList();
    renderKpmList();
}

const kpmItemMap = new Map();

function openControlDialog(module) {
    const dialog = document.getElementById('control-dialog');
    const textField = dialog.querySelector('md-outlined-text-field');
    dialog.querySelector('.cancel').onclick = () => dialog.close();
    dialog.querySelector('.confirm').onclick = async () => {
        await controlModule(module.name, textField.value);
        refreshKpmList();
        initInfo();
        textField.value = '';
        dialog.close();
    };
    dialog.show();
}

// loaded KPMs are unloaded (and their installed copy removed); others only lose the installed copy
function openRemoveDialog(module) {
    const unload = module.loaded && !module.embedded;
    const message = !unload ? 'msg_kpm_uninstall' : module.installed ? 'msg_kpm_unload_installed' : 'msg_unload_module';
    const dialog = document.getElementById('unload-dialog');
    dialog.querySelector('[slot=content]').innerHTML = `<div>${getString(message, escapeHtml(module.name))}</div>`;
    const confirm = dialog.querySelector('.confirm');
    confirm.textContent = getString(unload ? 'button_unload' : 'button_remove');
    dialog.querySelector('.cancel').onclick = () => dialog.close();
    confirm.onclick = async () => {
        dialog.close();
        const action = unload ? 'unload' : 'uninstall';
        const result = await exec(`${cli()} kpm ${action} ${shq(module.name)}`);
        if (result.errno !== 0) toast(getString('msg_error', (result.stderr || result.stdout).trim()));
        refreshKpmList();
        initInfo();
    };
    dialog.show();
}

async function setModuleEnabled(module, enabled) {
    const result = await exec(`${cli()} kpm ${enabled ? 'enable' : 'disable'} ${shq(module.name)}`);
    toast(result.errno === 0
        ? getString(enabled ? 'msg_kpm_enabled_ok' : 'msg_kpm_disabled_ok', module.name)
        : getString('msg_error', (result.stderr || result.stdout).trim()));
    refreshKpmList();
}

function createModuleCard(module) {
    const tags = [
        module.embedded ? `<div class="tag">${getString('info_embedded')}</div>` : '',
        module.installed ? `<div class="tag system">${getString('info_installed')}</div>` : '',
        module.disabled ? `<div class="tag off">${getString('info_disabled')}</div>` : ''
    ].join('');

    let note = '';
    if (module.disabled) note = getString(module.loaded ? 'msg_kpm_off_running' : 'msg_kpm_off');
    else if (!module.loaded) note = getString('msg_kpm_pending');
    else if (module.embedded && !module.installed) note = getString('msg_kpm_embedded_only');

    const hasSwitch = module.installed && !module.embedded;
    const canRemove = module.installed || (module.loaded && !module.embedded);
    const removeLabel = getString(module.loaded && !module.embedded ? 'button_unload' : 'button_remove');

    const item = document.createElement('div');
    item.className = 'card module-card';
    item.innerHTML = `
        <div class="module-card-header">
            <div class="flex-header">
                <div class="module-card-title">${escapeHtml(module.name)}</div>
                <div class="tag-wrapper">${tags}</div>
            </div>
            <div class="module-card-subtitle">${escapeHtml(module.version)}, ${getString('info_author', escapeHtml(module.author || getString('msg_unknown')))}</div>
            <div class="module-card-subtitle">${getString('info_args', escapeHtml(module.args ? module.args : '(null)'))}</div>
            ${note ? `<div class="module-card-note">${escapeHtml(note)}</div>` : ''}
        </div>
        <div class="module-card-content">
            <div class="module-card-text">${escapeHtml(module.description || getString('info_no_description'))}</div>
        </div>
        ${hasSwitch || canRemove || module.loaded ? `
        <md-divider></md-divider>
        <div class="module-card-actions">
            ${hasSwitch ? `<md-switch aria-label="${escapeHtml(getString('label_kpm_enabled'))}" ${module.disabled ? '' : 'selected'}></md-switch>` : ''}
            ${module.loaded ? `<md-outlined-button class="control">${getString('button_control')}</md-outlined-button>` : ''}
            ${canRemove ? `<md-filled-tonal-button class="unload">${removeLabel}</md-filled-tonal-button>` : ''}
        </div>` : ''}
    `;

    const enableSwitch = item.querySelector('md-switch');
    if (enableSwitch) enableSwitch.addEventListener('change', () => setModuleEnabled(module, enableSwitch.selected));
    const control = item.querySelector('.control');
    if (control) control.onclick = () => openControlDialog(module);
    const remove = item.querySelector('.unload');
    if (remove) remove.onclick = () => openRemoveDialog(module);
    return item;
}

function renderKpmList() {
    const container = document.getElementById('kpm-list');
    // keep the card of an upload that is still running
    container.querySelectorAll('.module-card:not(.uploading)').forEach(card => card.remove());
    kpmItemMap.clear();

    allKpms.forEach(module => {
        const item = createModuleCard(module);
        kpmItemMap.set(module.name, item);
        container.appendChild(item);
    });

    applyFilters();
}

function applyFilters() {
    const query = searchQuery.toLowerCase();
    let visibleCount = 0;

    allKpms.forEach(module => {
        const item = kpmItemMap.get(module.name);
        if (!item) return;

        const isVisible = (module.name || '').toLowerCase().includes(query) ||
            (module.description || '').toLowerCase().includes(query);

        item.classList.toggle('search-hidden', !isVisible);
        if (isVisible) visibleCount++;
    });

    const emptyMsg = document.getElementById('kpm-empty-msg');
    if (visibleCount === 0) {
        emptyMsg.textContent = getString(query ? 'msg_no_module_found' : 'msg_no_module_loaded');
        emptyMsg.classList.remove('hidden');
    } else {
        emptyMsg.classList.add('hidden');
    }
}

async function uploadFile(file, targetPath, onProgress, signal) {
    const CHUNK_SIZE = file.size > MAX_CHUNK_SIZE * 4 ? MAX_CHUNK_SIZE : Math.max(1, Math.ceil(file.size / 4));
    const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
    const CONCURRENCY = 8;

    await exec(`mkdir -p "$(dirname "${targetPath}")"`);

    let uploadedBytes = 0;
    let nextChunkIdx = 0;

    const processChunk = async (index) => {
        if (signal?.aborted) return;

        const start = index * CHUNK_SIZE;
        const end = Math.min(start + CHUNK_SIZE, file.size);
        const chunk = file.slice(start, end);

        const base64 = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result.split(',')[1]);
            reader.onerror = reject;
            reader.readAsDataURL(chunk);
        });

        const partPath = `${targetPath}.part${index.toString().padStart(8, '0')}`;
        const result = await new Promise((resolve) => {
            const child = spawn(`echo '${base64}' | base64 -d > "${partPath}"`);
            child.on('exit', (code) => resolve({ errno: code }));
        });

        if (result.errno !== 0) {
            throw new Error(`Write error at chunk ${index}`);
        }

        uploadedBytes += (end - start);
        if (onProgress) {
            onProgress(uploadedBytes / file.size);
        }
    };

    try {
        const workers = [];
        for (let i = 0; i < Math.min(CONCURRENCY, totalChunks); i++) {
            workers.push((async () => {
                while (nextChunkIdx < totalChunks && !signal?.aborted) {
                    const index = nextChunkIdx++;
                    await processChunk(index);
                }
            })());
        }

        await Promise.all(workers);

        if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');

        if (totalChunks === 0) {
            await exec(`: > "${targetPath}"`);
            return;
        }

        const combineResult = await new Promise((resolve) => {
            const child = spawn(`cat "${targetPath}.part"* > "${targetPath}" && rm -f "${targetPath}.part"*`);
            child.on('exit', (code) => resolve({ errno: code }));
        });
        if (combineResult.errno !== 0) {
            throw new Error('Merge error');
        }
    } catch (err) {
        await exec(`rm -f "${targetPath}.part"*`);
        throw err;
    }
}

function checkFileUploadApi() {
    // If we reach here 3 times in 2 seconds, upload api is likely available
    const currentTime = Date.now();
    clickCount = (currentTime - lastClickTime > 2000) ? 1 : clickCount + 1;
    lastClickTime = currentTime;

    if (clickCount === 3) {
        clickCount = 0;
        linkRedirect('https://github.com/KOWX712/KsuWebUIStandalone/releases/latest');
    }
}

async function handleFileUpload(accept, containerId, onSelected) {
    checkFileUploadApi();
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (accept && !file.name.endsWith(accept)) {
            toast(getString('msg_please_select_file', accept));
            return;
        }

        const abortController = new AbortController();
        const loadingCard = document.createElement('div');
        loadingCard.className = 'card module-card uploading';
        loadingCard.innerHTML = `
            <div class="module-card-header flex-header">
                <div class="header-info">
                    <div class="module-card-title">${escapeHtml(file.name)}</div>
                    <div class="module-card-subtitle" id="upload-progress-text">${getString('msg_please_wait')}</div>
                </div>
                <md-outlined-icon-button id="cancel-upload">
                    <md-icon><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -960 960 960"><path d="m256-200-56-56 224-224-224-224 56-56 224 224 224-224 56 56-224 224 224 224-56 56-224-224-224 224Z"/></svg></md-icon>
                </md-outlined-icon-button>
            </div>
            <div class="module-card-content">
                <md-linear-progress indeterminate></md-linear-progress>
            </div>
        `;
        const container = document.getElementById(containerId);
        container.prepend(loadingCard);

        const progressBar = loadingCard.querySelector('md-linear-progress');
        const progressText = loadingCard.querySelector('#upload-progress-text');
        const cancelBtn = loadingCard.querySelector('#cancel-upload');

        cancelBtn.onclick = () => {
            abortController.abort();
        };

        const onProgress = (percent) => {
            const p = Math.round(percent * 100);
            progressBar.value = percent;
            progressBar.indeterminate = false;
            progressText.textContent = getString('msg_uploading', p + '%');
        };

        try {
            await onSelected(file, onProgress, abortController.signal);
        } catch (err) {
            if (err.name === 'AbortError') {
                toast(getString('msg_upload_cancelled'));
            } else {
                toast(getString('msg_error', err.message));
            }
        } finally {
            loadingCard.remove();
        }
    };
    input.click();
}

// "Install" keeps a copy that is loaded at every boot, "Load" runs the file now only
function pickAndAddModule(mode) {
    const buttons = [document.getElementById('kpm-add')];
    handleFileUpload('.kpm', 'kpm-list', async (file, onProgress, signal) => {
        buttons.forEach(b => { b.disabled = true; });
        const loadDir = `${modDir}/tmp-load`; // not tmp/: the patch page keeps its files there
        const tmpPath = `${loadDir}/${fileKey(file.name)}`;
        const cleanup = () => exec(`rm -rf ${loadDir}`);
        try {
            await exec(`rm -rf ${loadDir} && mkdir -p ${loadDir}`);
            await uploadFile(file, tmpPath, onProgress, signal);
            const info = await getKpmInfo(tmpPath);
            if (!info || !info.name) {
                toast(getString('msg_failed_get_module_info'));
                cleanup();
                return;
            }

            const dialog = document.getElementById('load-dialog');
            const argsField = dialog.querySelector('.kpm-dialog-args');
            const confirm = dialog.querySelector('.confirm');
            const title = getString(mode === 'install' ? 'button_kpm_install' : 'button_kpm_load');
            dialog.querySelector('.kpm-dialog-title').textContent = title;
            confirm.textContent = title;
            argsField.value = '';
            let message = getString(mode === 'install' ? 'msg_kpm_install_confirm' : 'msg_kpm_load_confirm', info.name);
            if (mode === 'install' && allKpms.some(m => m.name === info.name && m.installed)) {
                message += ' ' + getString('msg_kpm_replace_installed');
            }
            dialog.querySelector('.kpm-dialog-msg').textContent = message;

            dialog.querySelector('.cancel').onclick = () => {
                dialog.close();
                cleanup();
            };
            confirm.onclick = async () => {
                dialog.close();
                const args = argsField.value;
                if (mode === 'install') {
                    const result = await exec(`${cli()} kpm install ${shq(tmpPath)}${args ? ` --args ${shq(args)}` : ''}`);
                    if (result.errno === 0) toast(getString('msg_kpm_installed_ok', info.name));
                    else toast(getString('msg_kpm_install_failed', info.name));
                } else {
                    const success = await loadModule(tmpPath, args);
                    toast(getString(success ? 'msg_successfully_loaded' : 'msg_failed_load_module', info.name));
                }
                cleanup();
                refreshKpmList();
                initInfo();
            };
            dialog.show();
        } catch (e) {
            cleanup();
            throw e;
        } finally {
            buttons.forEach(b => { b.disabled = false; });
        }
    });
}

export function initKPMPage() {
    const searchBtn = document.getElementById('kpm-search-btn');
    const searchBar = document.getElementById('kpm-search-bar');
    const closeBtn = document.getElementById('close-kpm-search-btn');
    const searchInput = document.getElementById('kpm-search-input');
    const menuBtn = document.getElementById('kpm-menu-btn');
    const menu = document.getElementById('kpm-menu');

    searchBtn.onclick = () => {
        searchBar.classList.add('show');
        document.querySelectorAll('.search-bg').forEach(el => el.classList.add('hide'));
        searchInput.focus();
    };

    closeBtn.onclick = () => {
        searchBar.classList.remove('show');
        document.querySelectorAll('.search-bg').forEach(el => el.classList.remove('hide'));
        searchQuery = '';
        searchInput.blur();
        searchInput.value = '';
        applyFilters();
    };

    searchInput.addEventListener('input', () => {
        searchQuery = searchInput.value;
        applyFilters();
    });

    menuBtn.onclick = () => menu.show();

    document.getElementById('refresh-kpm-list-menu').onclick = () => refreshKpmList();

    const controlDialog = document.getElementById('control-dialog');
    const controlTextField = controlDialog.querySelector('md-outlined-text-field');
    controlTextField.addEventListener('input', () => {
        controlDialog.querySelector('.confirm').disabled = !controlTextField.value;
    });

    const add = document.getElementById('kpm-add');
    add.onclick = () => openMenu(add, [
        { label: getString('button_kpm_embed'), icon: ICONS.embed, onClick: () => navigateToEmbed() },
        { label: getString('button_kpm_install'), icon: ICONS.install, onClick: () => pickAndAddModule('install') },
        { label: getString('button_kpm_load'), icon: ICONS.load, onClick: () => pickAndAddModule('load') },
    ]);

    setupPullToRefresh(document.querySelector('#kpm-page .page-content'), () => refreshKpmList());
}

export { loadModule, refreshKpmList, handleFileUpload, uploadFile }
