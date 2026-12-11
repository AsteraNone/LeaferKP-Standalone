import { BRAND } from './brand.js';
import { linkRedirect } from './index.js';

let gallery = null;

async function loadGallery() {
    try {
        const res = await fetch('./gallery/manifest.json');
        const json = await res.json();
        gallery = (json.images || []).filter(Boolean);
    } catch (e) {
        gallery = [];
    }
}

function pickRandom(exclude) {
    const pool = gallery.filter(name => name !== exclude);
    const list = pool.length ? pool : gallery;
    return list[Math.floor(Math.random() * list.length)];
}

function applyBackground(el, name) {
    if (!el || !name) return;
    const url = `./gallery/${encodeURIComponent(name)}`;
    const img = new Image();
    img.onload = () => {
        // keep the CSS gradient underneath as a fallback layer
        el.style.backgroundImage = `url("${url}")`;
        el.style.animation = 'none';
        void el.offsetWidth;
        el.style.animation = '';
    };
    img.src = url;
}

/** Pick two different random pictures for the hero and the gallery card (called every time About opens). */
export async function refreshGallery() {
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
    set('about-summary', `${BRAND.name} · v${BRAND.saVersion}`);

    document.querySelectorAll('.link-card').forEach(card => {
        card.onclick = () => linkRedirect(BRAND.links[card.dataset.link]);
    });
}
