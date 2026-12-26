import * as patchModule from './page/patch.js';
import { getString } from './language.js';
import { refreshGallery } from './about.js';

const backBtn = document.getElementById('back-btn');

function setupExitBtn() {
    const ksuExit = typeof window.ksu?.exit === 'function';
    const webuiExit = typeof window.webui?.exit === 'function';

    if (ksuExit || webuiExit) {
        backBtn.style.display = 'inline-flex';
        backBtn.onclick = (e) => {
            e.stopPropagation();
            setTimeout(() => ksuExit ? window.ksu.exit() : window.webui.exit(), 0);
        };
    } else {
        backBtn.style.display = 'none';
        backBtn.onclick = null;
    }
}

// ---- Top app bar: tint to surface-container while the page is scrolled (M3 "on scroll" behaviour) ----
function setupScrollTint() {
    const bar = document.querySelector('.top-bar');
    // scroll events do not bubble: listen in the capture phase on the content area
    document.querySelector('.content').addEventListener('scroll', (e) => {
        if (e.target.classList?.contains('page-content')) {
            bar.classList.toggle('scrolled', e.target.scrollTop > 2);
        }
    }, true);
}

// ---- Dock: gliding capsule behind the selected tab (Fluent design only; hidden by the M3 stylesheet) ----
let glideReady = false;

function positionGlide() {
    const bar = document.querySelector('.bottom-bar');
    const glide = document.getElementById('nav-glide');
    const selected = bar.querySelector('.bottom-bar-item[selected]:not([hidden])');
    if (!glide || !selected || !selected.offsetWidth) return;
    if (!glideReady) {
        glide.style.transition = 'none';
    }
    glide.style.width = `${selected.offsetWidth}px`;
    glide.style.translate = `${selected.offsetLeft}px 0`;
    if (!glideReady) {
        glideReady = true;
        requestAnimationFrame(() => requestAnimationFrame(() => { glide.style.transition = ''; }));
    }
}

function setupGlide() {
    const bar = document.querySelector('.bottom-bar');
    const refresh = () => requestAnimationFrame(positionGlide);
    new MutationObserver(refresh).observe(bar, { attributes: true, subtree: true, attributeFilter: ['hidden', 'selected', 'class'] });
    window.addEventListener('resize', refresh);
    window.addEventListener('lf-design', () => { setTimeout(refresh, 50); setTimeout(refresh, 400); });
    refresh();
    setTimeout(refresh, 400);
}

// Page switcher
function switchPage(pageId, title, navId = null, onBack = navigateToHome) {
    document.getElementById('close-kpm-search-btn')?.click();
    document.getElementById('close-app-search-btn')?.click();
    document.querySelector('.top-bar').classList.remove('scrolled');
    document.querySelectorAll('.page').forEach(p => p.classList.toggle('active', p.id === pageId));

    // Brand block on Home, plain title everywhere else
    const isHome = pageId === 'home-page';
    const titleEl = document.querySelector('.title');
    titleEl.textContent = title;
    titleEl.classList.toggle('hidden', isHome);
    document.getElementById('brand').classList.toggle('hidden', !isHome);

    // Icon
    document.getElementById('home-icon').style.display = (pageId === 'home-page' ? 'flex' : 'none');
    document.getElementById('kpm-icon').style.display = (pageId === 'kpm-page' ? 'flex' : 'none');
    document.getElementById('exclude-icon').style.display = (pageId === 'exclude-page' ? 'flex' : 'none');

    // Bottom Bar
    const isPrimary = navId !== null;
    document.querySelector('.bottom-bar').classList.toggle('hide', !isPrimary);
    document.querySelector('.content').classList.toggle('no-bottom-bar', !isPrimary);

    if (isPrimary) {
        updateBottomBar(navId);
        setupExitBtn();
        setTimeout(() => {
            document.querySelectorAll('.animated').forEach(el => el.classList.add('animate-hidden'));
        }, 200);
    } else {
        backBtn.style.display = 'inline-flex';
        backBtn.onclick = (e) => {
            e.stopPropagation();
            onBack();
        };
    }
}

// Patch/UnPatch
function preparePatchUI(title, isUnpatch, onBack) {
    switchPage('patch-page', title, null, onBack);
    document.querySelector('.trailing-btn').style.display = 'flex';
    document.getElementById('patch-terminal').innerHTML = '';
    document.getElementById('reboot-fab').classList.add('hide');

    document.querySelectorAll('.patch-only').forEach(p => p.classList.toggle('hidden', isUnpatch));
    document.querySelectorAll('.unpatch-only').forEach(p => p.classList.toggle('hidden', !isUnpatch));
}

function navigateToHome() {
    switchPage('home-page', 'Leafer KP Standalone', 'home');
}

function navigateToKPM() {
    switchPage('kpm-page', getString('title_kpmodule'), 'KPM');
}

function navigateToExclude() {
    switchPage('exclude-page', getString('title_exclude'), 'exclude');
}

function navigateToSettings() {
    switchPage('settings-page', getString('title_settings'), 'settings');
}

function navigateToAbout() {
    switchPage('about-page', getString('title_about'), null, navigateToSettings);
    refreshGallery();
}

function navigateToPatch() {
    preparePatchUI(getString('title_patch'), false);
    patchModule.getKpimgInfo();
    patchModule.extractAndParseBootimg();
}

// "Embed" on the KPM page: the patch page with the file picker open. Must run directly in the click handler.
export function navigateToEmbed() {
    preparePatchUI(getString('title_patch'), false, navigateToKPM);
    patchModule.getKpimgInfo();
    patchModule.extractAndParseBootimg();
    patchModule.embedKPM();
}

function navigateToUnPatch() {
    preparePatchUI(getString('title_unpatch'), true);
    patchModule.extractAndParseBootimg();
}

function updateBottomBar(activeId) {
    document.querySelectorAll('.bottom-bar-item').forEach(item => {
        item.toggleAttribute('selected', item.id === activeId);
    });
}

export function setupRoute() {
    document.getElementById('patch-btn').onclick = navigateToPatch;
    document.getElementById('uninstall').onclick = navigateToUnPatch;
    document.getElementById('not-installed').onclick = navigateToPatch;
    document.getElementById('about-btn').onclick = navigateToAbout;

    document.querySelectorAll('.bottom-bar-item').forEach(item => {
        item.addEventListener('click', () => {
            const routes = { home: navigateToHome, KPM: navigateToKPM, exclude: navigateToExclude, settings: navigateToSettings };
            routes[item.id]?.();
        });
    });

    setupScrollTint();
    setupGlide();
    navigateToHome();
}
