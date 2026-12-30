// Single place for names, versions and links (values come from ../version.properties at build time, see vite.config.js)
/* global __LEAFER_SA_VERSION__, __LEAFER_KP_VERSION__, __LEAFER_KP_REPO__, __LEAFER_SA_REPO__ */

export const BRAND = {
    name: 'Leafer KP Standalone',
    shortName: 'Leafer SA',
    engineName: 'Leafer KernelPatch',
    saVersion: __LEAFER_SA_VERSION__,
    kpVersion: __LEAFER_KP_VERSION__,
    links: {
        kp: `https://github.com/${__LEAFER_KP_REPO__}`,
        sa: `https://github.com/${__LEAFER_SA_REPO__}`,
        gallery1: 'https://stellasora.miraheze.org/wiki/Special:Redirect/page/24323',
        gallery2: 'https://stellasora.miraheze.org/wiki/Special:Redirect/page/21727',
        // source of module/banner.png: https://stellasora.miraheze.org/wiki/Special:Redirect/page/24341
    },
};
