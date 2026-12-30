import * as patchModule from './page/patch.js';
import { getString } from './language.js';
import { refreshGallery } from './about.js';
import { closeMenu } from './popup.js';

const backBtn = document.getElementById('back-btn');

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
    window.addEventListener('lf-appearance', () => { setTimeout(refresh, 50); setTimeout(refresh, 400); });
    refresh();
    setTimeout(refresh, 400);
}

// Header text of the current page. Kept as a string key: the translations arrive after the first page is shown.
let header = 'title_home';

export function refreshHeader() {
    const title = getString(header);
    document.querySelector('.title').textContent = title;
    document.getElementById('brand-sub').textContent = `KP-Standalone - ${title}`;
}

// Page switcher
function switchPage(pageId, titleKey, navId = null, onBack = navigateToHome) {
    document.getElementById('close-kpm-search-btn')?.click();
    document.getElementById('close-app-search-btn')?.click();
    document.querySelector('.top-bar').classList.remove('scrolled');
    document.querySelectorAll('.page').forEach(p => p.classList.toggle('active', p.id === pageId));

    closeMenu();

    // Logo + page name on the four main pages, back button + title on the others
    const isPrimary = navId !== null;
    const titleEl = document.querySelector('.title');
    header = titleKey;
    refreshHeader();
    titleEl.classList.toggle('hidden', isPrimary);
    document.getElementById('brand').classList.toggle('hidden', !isPrimary);

    // Icon
    document.getElementById('home-icon').style.display = (pageId === 'home-page' ? 'flex' : 'none');
    document.getElementById('kpm-icon').style.display = (pageId === 'kpm-page' ? 'flex' : 'none');
    document.getElementById('exclude-icon').style.display = (pageId === 'exclude-page' ? 'flex' : 'none');

    document.getElementById('power-icon').style.display = (pageId === 'home-page' || pageId === 'appearance-page' ? 'flex' : 'none');

    // Bottom Bar
    document.querySelector('.bottom-bar').classList.toggle('hide', !isPrimary);
    document.querySelector('.content').classList.toggle('no-bottom-bar', !isPrimary);

    if (isPrimary) {
        updateBottomBar(navId);
        backBtn.style.display = 'none';
        backBtn.onclick = null;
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
    switchPage('home-page', 'title_home', 'home');
}

function navigateToKPM() {
    switchPage('kpm-page', 'title_kpmodule', 'KPM');
}

function navigateToExclude() {
    switchPage('exclude-page', 'title_exclude', 'exclude');
}

function navigateToSettings() {
    switchPage('settings-page', 'title_settings', 'settings');
}

function navigateToAppearance() {
    switchPage('appearance-page', 'title_back', null, navigateToSettings);
}

function navigateToAbout() {
    switchPage('about-page', 'title_about', null, navigateToSettings);
    refreshGallery();
}

function navigateToPatch() {
    preparePatchUI('title_patch', false);
    patchModule.getKpimgInfo();
    patchModule.extractAndParseBootimg();
}

// "Embed" on the KPM page: the patch page with the file picker open. Must run directly in the click handler.
export function navigateToEmbed() {
    preparePatchUI('title_patch', false, navigateToKPM);
    patchModule.getKpimgInfo();
    patchModule.extractAndParseBootimg();
    patchModule.embedKPM();
}

function navigateToUnPatch() {
    preparePatchUI('title_unpatch', true);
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
    document.getElementById('appearance-btn').onclick = navigateToAppearance;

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
