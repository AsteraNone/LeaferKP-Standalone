// Settings > Interface style: theme, accent colour, blur, animation, navigation bar and the custom picture.
// Everything is a data-* attribute on <html>, which the stylesheets react to. Imported early, so the saved
// look is in place before the first paint.
import { toast } from 'kernelsu-alt';
import { getDesign, setDesign } from './design.js';
import { getString } from './language.js';
import { openMenu } from './popup.js';
import { ICONS } from './icons.js';
import { setCustomPicture, hasCustomPicture } from './about.js';

const KEYS = {
    theme: 'leafer-kp_theme', accent: 'leafer-kp_accent', blur: 'leafer-kp_reduce_blur',
    motion: 'leafer-kp_reduce_motion', nav: 'leafer-kp_floating_nav', oldSystemColors: 'leafer-kp_system_colors',
};
export const THEMES = ['dark', 'light', 'system'];
export const ACCENTS = {
    system: null, // Material You colours of the manager (Monet)
    jade: '#00A86B', royalblue: '#4169E1', crimson: '#DC143C', carrot: '#ED9121', grape: '#6F2DA8',
};

function read(key, fallback) {
    try { return localStorage.getItem(key) ?? fallback; } catch (e) { return fallback; }
}
function write(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* storage unavailable */ }
}

const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

function state() {
    const theme = read(KEYS.theme, 'system');
    // before there were accent colours, this was a "Use system colors" switch
    const accent = read(KEYS.accent, read(KEYS.oldSystemColors, 'false') === 'true' ? 'system' : 'jade');
    return {
        theme: THEMES.includes(theme) ? theme : 'system',
        accent: accent in ACCENTS ? accent : 'jade',
        reduceBlur: read(KEYS.blur, 'false') === 'true',
        reduceMotion: read(KEYS.motion, 'false') === 'true',
        floatingNav: read(KEYS.nav, 'true') === 'true',
    };
}

export function applyAppearance() {
    const s = state();
    const data = document.documentElement.dataset;
    data.theme = s.theme === 'system' ? (darkQuery.matches ? 'dark' : 'light') : s.theme;
    data.accent = s.accent;
    data.colors = s.accent === 'system' ? 'system' : 'leafer';
    data.blur = s.reduceBlur ? 'off' : 'on';
    data.motion = s.reduceMotion ? 'reduced' : 'full';
    data.nav = s.floatingNav ? 'floating' : 'docked';
    window.dispatchEvent(new CustomEvent('lf-appearance'));
}

export const reducedMotion = () => document.documentElement.dataset.motion === 'reduced';

applyAppearance();
darkQuery.addEventListener('change', applyAppearance);

export function setupAppearancePage() {
    const $ = (id) => document.getElementById(id);

    const refresh = () => {
        const s = state();
        $('current-design').textContent = getString(getDesign() === 'fluent' ? 'design_fluent' : 'design_m3');
        $('blur-switch').selected = s.reduceBlur;
        $('motion-switch').selected = s.reduceMotion;
        $('nav-switch').selected = s.floatingNav;
        $('picture-detail').textContent = getString(hasCustomPicture() ? 'desc_picture_set' : 'desc_picture');
    };

    const choose = (key, value) => { write(key, value); applyAppearance(); refresh(); };

    $('design-row').onclick = () => openMenu($('design-row'), ['fluent', 'm3'].map(d => ({
        label: getString(`design_${d}`),
        icon: ICONS[d],
        checked: getDesign() === d,
        onClick: () => { setDesign(d); refresh(); },
    })));

    $('theme-row').onclick = () => openMenu($('theme-row'), THEMES.map(t => ({
        label: getString(`theme_${t}`),
        icon: ICONS[t === 'system' ? 'auto' : t],
        checked: state().theme === t,
        onClick: () => choose(KEYS.theme, t),
    })));

    $('accent-row').onclick = () => openMenu($('accent-row'), Object.entries(ACCENTS).map(([name, colour]) => ({
        label: getString(`accent_${name}`),
        swatch: colour || 'conic-gradient(#EA4335, #FBBC04, #34A853, #4285F4, #EA4335)',
        checked: state().accent === name,
        onClick: () => choose(KEYS.accent, name),
    })));

    const bindSwitch = (id, key) => $(id).addEventListener('change', () => choose(key, String($(id).selected)));
    bindSwitch('blur-switch', KEYS.blur);
    bindSwitch('motion-switch', KEYS.motion);
    bindSwitch('nav-switch', KEYS.nav);

    const pick = () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.onchange = async () => {
            const file = input.files[0];
            if (!file) return;
            try {
                await setCustomPicture(file);
                toast(getString('msg_picture_saved'));
            } catch (e) {
                toast(getString('msg_picture_failed'));
            }
            refresh();
        };
        input.click();
    };

    $('picture-row').onclick = () => {
        if (!hasCustomPicture()) { pick(); return; }
        openMenu($('picture-row'), [
            { label: getString('button_picture_change'), icon: ICONS.image, onClick: pick },
            { label: getString('button_picture_remove'), icon: ICONS.trash, onClick: async () => { await setCustomPicture(null); refresh(); } },
        ]);
    };

    refresh();
}
