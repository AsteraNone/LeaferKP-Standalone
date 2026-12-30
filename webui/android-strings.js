// The string files are Android resource XML, which is what translation tools such as Weblate write.
// This turns the text of one <string> element into the text to show, following Android's escaping rules.
export function unescapeAndroid(raw) {
    let out = '';
    let quoted = false; // inside "..." white space is kept as it is
    let gap = '';       // white space waiting to be collapsed into one space
    const flush = () => {
        // a real line break that only follows an escaped one is layout, not text
        if (gap && out && !(out.endsWith('\n') && gap.includes('\n'))) out += ' ';
        gap = '';
    };
    for (let i = 0; i < raw.length; i++) {
        const c = raw[i];
        if (!quoted && /\s/.test(c)) { gap += c; continue; }
        if (c === '"') { flush(); quoted = !quoted; continue; }
        flush();
        if (c !== '\\' || i + 1 >= raw.length) { out += c; continue; }
        const next = raw[++i];
        if (next === 'n') out += '\n';
        else if (next === 't') out += '\t';
        else if (next === 'u' && /^[0-9a-fA-F]{4}$/.test(raw.slice(i + 1, i + 5))) {
            out += String.fromCharCode(parseInt(raw.slice(i + 1, i + 5), 16));
            i += 4;
        } else out += next; // \' \" \\ \? \@
    }
    // Translations are contributed text, and some are placed into HTML in a root WebUI: never let them open a tag.
    return out.replace(/</g, '\uFF1C');
}
