# Translating Leafer SA

The WebUI's texts are Android string resources, one file per language:

```
webui/public/locales/strings/en.xml      the source (English)
webui/public/locales/strings/<code>.xml  a translation, for example de.xml, pt-BR.xml, zh-CN.xml
```

A string that is missing from a translation is shown in English. The language menu is built from these files, so a new
language needs no code change.

## For translators

Translate in the Crowdin project once it is set up (link it here), or edit a file and open a pull request.

- Keep placeholders such as `%1$s` and `%s`; they are replaced with a name, a number or an error message.
- Keep "KPM", "KernelPatch" and other product names.
- Text is plain text, not HTML: a `<` is shown as a look-alike character and never opens a tag.
- When editing the XML by hand, write an apostrophe as `\'`, a double quote as `\"`, a line break as `\n` and `&` as
  `&amp;`. The translation platforms do this for you.

## For the maintainer: connecting Crowdin

`crowdin.yml` in the repository root already says which file is the source and where translations go. Nothing has to be
installed from the GitHub Marketplace; the connection is made from Crowdin.

1. Push this code to GitHub first, including `crowdin.yml`.
2. At <https://crowdin.com>, create a **public, file-based** project with English as the source language.
3. Add the target languages **before** connecting GitHub, so the existing translations can be imported: Arabic, Bengali,
   Chinese Simplified, Chinese Traditional, Chinese Traditional (Hong Kong), French, German, Indonesian, Italian,
   Japanese, Portuguese (Brazilian), Russian, Turkish, Ukrainian.
4. In the project: **Integrations > GitHub > Set Up Integration > Source and translation files mode**. Sign in to GitHub,
   choose this repository and the `main` branch.
5. Keep **One-time translation import after the branch is connected** selected, and enable **Allow target translation to
   match source** (some words are the same as in English).
6. In the project's export settings, enable **Skip untranslated strings**.

Crowdin then offers its changes as a pull request from the `l10n_main` branch, which the usual GitHub workflow builds.
**Read the first one carefully**: it may reformat every file, but no translation should disappear or turn into English.
Delete the `l10n_main` branch after merging.

**Plans:** the *Free* plan allows 40,000 hosted words; this project uses about 11,000. The free open-source licence
(<https://crowdin.com/product/for-open-source>) asks, among other things, for at least three months of work on the
project and an active community.

## Alternative: Weblate

The same files work with [Hosted Weblate](https://hosted.weblate.org) (free *Libre* plan for public free-software
projects: <https://hosted.weblate.org/hosting/>). Its GitHub app is connected from the Weblate workspace (*Connect GitHub
account*) and is at <https://github.com/apps/hosted-weblate>. Component settings: file format **Android String
Resource**, file mask `webui/public/locales/strings/*.xml`, monolingual base file
`webui/public/locales/strings/en.xml`, template for new translations empty, language code style **BCP style using hyphen
as a separator**, translation licence MIT.

Use only one of the two platforms, or their changes will conflict.

To add or change an English text, edit `en.xml` only. An XML comment on the line above a string is a note for
translators. Avoid editing a translation by hand while the platform has changes for it that are not merged yet.
Translators' text is shown inside a WebUI that runs with root access, so read a pull request before merging it.

## Names in the language menu

A new language is named automatically (for example `es.xml` appears as "Español"). To use another name, add the code to
`webui/public/locales/languages.json`.
