import { defineConfig } from 'vite';
import { createHtmlPlugin } from 'vite-plugin-html';
import { readFileSync } from 'node:fs';

// version.properties (repo root) is the single source of truth for versions and repo names
function readProps() {
    const props = {};
    try {
        const text = readFileSync(new URL('../version.properties', import.meta.url), 'utf8');
        for (const line of text.split('\n')) {
            const m = line.match(/^\s*([\w.-]+)\s*=\s*"?([^"#]*)"?\s*$/);
            if (m) props[m[1]] = m[2].trim();
        }
    } catch (e) { /* defaults below */ }
    return props;
}
const props = readProps();

export default defineConfig({
    base: './',
    build: {
        outDir: '../module/webroot',
        chunkSizeWarningLimit: 900, // both interface styles are bundled
    },
    define: {
        __LEAFER_SA_VERSION__: JSON.stringify(props['module-version'] || '0.0.1'),
        __LEAFER_KP_VERSION__: JSON.stringify(props['kernelpatch-version'] || '0.14.0'),
        __LEAFER_KP_REPO__: JSON.stringify(props['leafer-kp-repo'] || 'AsteraNone/LeaferKernelPatch'),
        __LEAFER_SA_REPO__: JSON.stringify((props['leafer-kp-repo'] || 'AsteraNone/LeaferKernelPatch').split('/')[0] + '/LeaferKP-Standalone'),
    },
    plugins: [
        createHtmlPlugin({
            minify: true
        })
    ]
});
