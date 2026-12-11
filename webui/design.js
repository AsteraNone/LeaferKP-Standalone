// Interface style switcher.
//   m3     - Material Design 3 (default)
//   fluent - "Leafer Fluent", the previous look (mica glow, hairline cards, floating dock)
// Each design is a complete, separate stylesheet. Only one is active at a time, injected as <style id="design-style">.
import m3Css from './styles-m3.css?inline';
import fluentCss from './styles-fluent.css?inline';

const KEY = 'leafer-kp_design';
export const DESIGNS = ['m3', 'fluent'];
const SHEETS = { m3: m3Css, fluent: fluentCss };

export function getDesign() {
    try {
        const v = localStorage.getItem(KEY);
        if (DESIGNS.includes(v)) return v;
    } catch (e) { /* storage unavailable */ }
    return 'm3';
}

export function applyDesign(design) {
    const d = DESIGNS.includes(design) ? design : 'm3';
    let el = document.getElementById('design-style');
    if (!el) {
        el = document.createElement('style');
        el.id = 'design-style';
        document.head.appendChild(el);
    }
    el.textContent = SHEETS[d];
    document.documentElement.dataset.design = d;
    window.dispatchEvent(new CustomEvent('lf-design', { detail: d }));
}

export function setDesign(design) {
    try { localStorage.setItem(KEY, design); } catch (e) { /* ignore */ }
    applyDesign(design);
}

// apply immediately (this module is imported first, before the page is shown)
applyDesign(getDesign());
