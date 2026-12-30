# Translating Leafer SA

The WebUI's texts are Android string resources, one file per language:

```
webui/public/locales/strings/en.xml      the source (English)
webui/public/locales/strings/<code>.xml  a translation, for example de.xml, pt-BR.xml, zh-CN.xml
```

A string that is missing from a translation is shown in English. The language menu is built from these files, so a new
language needs no code change.

## For translators

Translate on Weblate once the project is set up (link it here), or edit a file and open a pull request.

- Keep placeholders such as `%1$s` and `%s`; they are replaced with a name, a number or an error message.
- Keep "KPM", "KernelPatch" and other product names.
- Text is plain text, not HTML: a `<` is shown as a look-alike character and never opens a tag.
- When editing the XML by hand, write an apostrophe as `\'`, a double quote as `\"`, a line break as `\n` and `&` as
  `&amp;`. Weblate does this for you.

## For the maintainer: connecting Weblate

Push the current code to GitHub **before** creating the component, so that Weblate starts from these files.

1. Sign in at <https://hosted.weblate.org>. Public free-software projects can request the free *Libre* plan at
   <https://hosted.weblate.org/hosting/> (up to 160,000 hosted strings; this project uses a few thousand).
2. Install the [Weblate GitHub app](https://github.com/apps/weblate) on this repository, so Weblate hears about pushes.
3. Create a component with these settings:

   | Setting | Value |
   | --- | --- |
   | Version control system | GitHub (pull requests) |
   | Source code repository | `https://github.com/AsteraNone/LeaferKP-Standalone.git` |
   | Repository branch | `main` |
   | Push branch | empty |
   | File format | Android String Resource |
   | File mask | `webui/public/locales/strings/*.xml` |
   | Monolingual base language file | `webui/public/locales/strings/en.xml` |
   | Edit base file | off |
   | Template for new translations | empty |
   | Adding new translation | Create new language file |
   | Language code style | BCP style using hyphen as a separator |
   | Translation license | MIT |

With an empty push branch, Weblate opens pull requests from its own fork and needs no write access here. (To let it push
into this repository itself, add the GitHub user `weblate` as a collaborator with write access.)

The pull requests are built by the usual GitHub workflow. Weblate checks placeholders on its own; read the changed text
before merging anyway, because it is shown inside a WebUI that runs with root access.

To add or change an English text, edit `en.xml` only. An XML comment on the line above a string is shown to translators
as an explanation. Avoid editing a translation by hand while Weblate has changes for it that are not merged yet, or the
two will conflict.

## Names in the language menu

A new language is named automatically (for example `es.xml` appears as "Español"). To use another name, add the code to
`webui/public/locales/languages.json`.
