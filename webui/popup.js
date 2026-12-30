// Floating menu of the concept: a small card of "icon + text" rows that opens next to its anchor.
let current = null;

export function closeMenu() {
    if (!current) return;
    const { layer, anchor } = current;
    current = null;
    anchor?.setAttribute('aria-expanded', 'false');
    layer.classList.add('closing');
    setTimeout(() => layer.remove(), 180);
}

/**
 * @param {HTMLElement} anchor element the menu is attached to
 * @param {Array<{label: string, icon?: string, swatch?: string, checked?: boolean, onClick: Function}>} items
 * @param {string} [title]
 *
 * onClick runs synchronously inside the click, so it may open a file picker.
 */
export function openMenu(anchor, items, title) {
    closeMenu();
    const layer = document.createElement('div');
    layer.className = 'popup-layer';
    const menu = document.createElement('div');
    menu.className = 'popup-menu';
    menu.setAttribute('role', 'menu');
    if (title) {
        const head = document.createElement('div');
        head.className = 'popup-title';
        head.textContent = title;
        menu.appendChild(head);
    }
    items.forEach(item => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'popup-item';
        button.setAttribute('role', item.checked === undefined ? 'menuitem' : 'menuitemradio');
        if (item.checked !== undefined) button.setAttribute('aria-checked', String(item.checked));
        const icon = document.createElement('span');
        icon.className = 'popup-icon';
        if (item.swatch) {
            const dot = document.createElement('i');
            dot.style.background = item.swatch;
            icon.appendChild(dot);
        } else {
            icon.innerHTML = item.icon || ''; // static markup from icons.js only
        }
        const label = document.createElement('span');
        label.className = 'popup-label';
        label.textContent = item.label;
        button.append(icon, label);
        button.onclick = () => {
            closeMenu();
            item.onClick();
        };
        menu.appendChild(button);
    });
    layer.appendChild(menu);
    layer.addEventListener('click', e => { if (e.target === layer) closeMenu(); });
    layer.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
    document.body.appendChild(layer);

    // below the anchor if it fits, otherwise above; always inside the screen
    const a = anchor.getBoundingClientRect();
    const w = menu.offsetWidth, h = menu.offsetHeight, gap = 8, edge = 12;
    const above = a.bottom + gap + h > window.innerHeight - edge && a.top - gap - h > edge;
    const top = above ? a.top - gap - h : Math.max(edge, Math.min(a.bottom + gap, window.innerHeight - edge - h));
    const left = Math.max(edge, Math.min(a.right - w, window.innerWidth - edge - w));
    menu.style.top = `${top}px`;
    menu.style.left = `${left}px`;
    menu.style.transformOrigin = `${a.right - a.width / 2 - left}px ${above ? '100%' : '0'}`;

    current = { layer, anchor };
    anchor.setAttribute('aria-expanded', 'true');
    menu.querySelector('.popup-item')?.focus({ preventScroll: true });
}
