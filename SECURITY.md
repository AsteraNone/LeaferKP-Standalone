# Security

## Trust model

- A **KPM runs inside the kernel**, with full privileges. Only load KPMs you built yourself or whose source and author you
  trust. Leafer KP Standalone does not sandbox or vet KPMs.
- The WebUI runs in your root manager and can execute commands as root. It therefore treats everything it displays that it
  did not create itself — KPM metadata (name, version, author, description, args), app labels, command output — as **untrusted
  text**: it is HTML-escaped before display and shell-quoted before it is used in a command.
- The module bundles `kpatch`, `kpimg` and `kptools` from the Leafer KernelPatch release. The build verifies them against
  the release's `SHA256SUMS` and refuses to package on a mismatch or when the checksums are missing.
  `magiskboot` is taken from the pinned official Magisk release (`version.properties`).

## Reporting a vulnerability

Please use GitHub's private *Security > Report a vulnerability* on this repository rather than a public issue.
