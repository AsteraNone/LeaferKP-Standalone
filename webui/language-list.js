// Vite plugin: the language menu follows the files in public/locales/strings, so a language added by a
// translator (Weblate) appears without editing anything else. public/locales/languages.json only holds the
// names preferred for the menu; a language missing from it gets its own name from Intl.DisplayNames.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const locales = new URL('./public/locales/', import.meta.url);

function displayName(code) {
    try {
        const name = new Intl.DisplayNames([code], { type: 'language' }).of(code);
        return name.charAt(0).toLocaleUpperCase(code) + name.slice(1);
    } catch (e) {
        return code;
    }
}

export function languageList() {
    const preferred = JSON.parse(readFileSync(new URL('languages.json', locales), 'utf8'));
    const list = {};
    for (const file of readdirSync(new URL('strings/', locales)).sort()) {
        const code = file.match(/^([A-Za-z0-9-]+)\.xml$/)?.[1];
        if (!code) continue;
        // a file that was just created and has nothing translated yet is not offered
        if (!/<string [^>]*[^/]>[^<]/.test(readFileSync(new URL('strings/' + file, locales), 'utf8'))) continue;
        list[code] = preferred[code] || displayName(code);
    }
    return JSON.stringify(list, null, 4) + '\n';
}

export default function languageListPlugin() {
    let config;
    return {
        name: 'leafer-language-list',
        configResolved(resolved) { config = resolved; },
        configureServer(server) {
            server.middlewares.use('/locales/languages.json', (req, res) => {
                res.setHeader('Content-Type', 'application/json; charset=utf-8');
                res.end(languageList());
            });
        },
        closeBundle() {
            // replaces the copy of languages.json that came from public/
            const out = resolve(config.root, config.build.outDir, 'locales');
            if (config.command === 'build' && existsSync(out)) writeFileSync(resolve(out, 'languages.json'), languageList());
        },
    };
}
