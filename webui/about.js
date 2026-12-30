import { BRAND } from './brand.js';
import { linkRedirect } from './index.js';

let gallery = null;

// ---- the user's own picture (Settings > Interface style) replaces the bundled art ----
const CUSTOM_KEY = 'leafer-kp_picture';

function customPicture() {
    try { return localStorage.getItem(CUSTOM_KEY); } catch (e) { return null; }
}

export const hasCustomPicture = () => !!customPicture();

/** Stores a down-scaled JPEG copy of the file, or removes it when file is null. */
export async function setCustomPicture(file) {
    if (!file) {
        try { localStorage.removeItem(CUSTOM_KEY); } catch (e) { /* ignore */ }
    } else {
        const bitmap = await createImageBitmap(file);
        const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        bitmap.close();
        localStorage.setItem(CUSTOM_KEY, canvas.toDataURL('image/jpeg', 0.85)); // throws when storage is full
    }
}

async function loadGallery() {
    try {
        const res = await fetch('./gallery/manifest.json');
        const json = await res.json();
        // an entry is a file name, or { file, position, bright }
        gallery = (json.images || [])
            .map(item => typeof item === 'string' ? { file: item } : item)
            .filter(item => item && item.file);
    } catch (e) {
        gallery = [];
    }
}

function pickRandom(exclude) {
    const pool = gallery.filter(item => item !== exclude);
    const list = pool.length ? pool : gallery;
    return list[Math.floor(Math.random() * list.length)];
}

function applyBackground(el, item) {
    if (!el || !item) return;
    const url = item.data || `./gallery/${encodeURIComponent(item.file)}`;
    const img = new Image();
    img.onload = () => {
        // keep the CSS gradient underneath as a fallback layer
        el.style.backgroundImage = `url("${url}")`; // a data: URL or a bundled file
        // where the subject is, so that the crop keeps it
        el.style.backgroundPosition = item.position || '';
        // light artwork needs a darker scrim under the white text
        el.parentElement.classList.toggle('bright', !!item.bright);
        el.style.animation = 'none';
        void el.offsetWidth;
        el.style.animation = '';
    };
    img.src = url;
}

/** Pick two different random pictures for the hero and the gallery card (called every time About opens). */
export async function refreshGallery() {
    const own = customPicture();
    // the credit under the card belongs to the bundled art only
    document.querySelector('.gallery-source').classList.toggle('hidden', !!own);
    if (own) {
        const item = { data: own, bright: true };
        applyBackground(document.getElementById('about-hero-bg'), item);
        applyBackground(document.getElementById('about-gallery-bg'), item);
        return;
    }
    if (gallery === null) await loadGallery();
    if (!gallery.length) return;
    const first = pickRandom();
    const second = pickRandom(first);
    applyBackground(document.getElementById('about-hero-bg'), first);
    applyBackground(document.getElementById('about-gallery-bg'), second);
}

export function initAbout() {
    const set = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
    set('kp-version', BRAND.kpVersion);
    set('sa-version', BRAND.saVersion);
    set('about-kp-version', BRAND.kpVersion);
    set('about-sa-version', BRAND.saVersion);

    document.querySelectorAll('[data-link]').forEach(card => {
        card.onclick = () => linkRedirect(BRAND.links[card.dataset.link]);
    });
}
