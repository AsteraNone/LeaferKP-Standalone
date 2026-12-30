// Icons used by the floating menus (Material Symbols paths)
const sym = (d) => `<svg viewBox="0 -960 960 960"><path d="${d}"/></svg>`;
const line = (body) => `<svg class="s" viewBox="0 0 24 24">${body}</svg>`;

export const ICONS = {
    // power menu
    system: line('<path d="M12 3v9"/><path d="M6.3 7a8 8 0 1 0 11.4 0"/>'),
    recovery: line('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 8v5l3 2"/>'),
    bootloader: line('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8 9 3 3-3 3"/><path d="M13 15h3"/>'),
    edl: line('<path d="M13 2 4 14h6l-1 8 9-12h-6z"/>'),
    download: line('<path d="M12 4v11"/><path d="m7 11 5 5 5-5"/><path d="M5 20h14"/>'),
    // KPM add menu
    embed: sym('M480-320 280-520l56-58 104 104v-326h80v326l104-104 56 58-200 200ZM240-160q-33 0-56.5-23.5T160-240v-120h80v120h480v-120h80v120q0 33-23.5 56.5T720-160H240Z'),
    install: sym('M440-280h80v-160h160v-80H520v-160h-80v160H280v80h160v160ZM200-120q-33 0-56.5-23.5T120-200v-560q0-33 23.5-56.5T200-840h560q33 0 56.5 23.5T840-760v560q0 33-23.5 56.5T760-120H200Zm0-80h560v-560H200v560Z'),
    load: sym('M320-200v-560l440 280-440 280Zm80-280Zm0 134 210-134-210-134v268Z'),
    // interface style / theme
    fluent: line('<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="8" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/>'),
    m3: line('<circle cx="7" cy="7" r="4"/><rect x="13" y="3" width="8" height="8" rx="2"/><path d="m7 13 4 8H3z"/><path d="M13 17h8M17 13v8"/>'),
    dark: line('<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>'),
    light: line('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5"/>'),
    auto: line('<circle cx="12" cy="12" r="9"/><path d="M12 3v18"/><path d="M12 7h6M12 12h9M12 17h6"/>'),
    // custom picture
    image: line('<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="m4 18 5-5 4 4 3-3 5 5"/>'),
    trash: line('<path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13"/>'),
};
