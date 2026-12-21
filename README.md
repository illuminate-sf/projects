# WaveGrid projects

Historical WaveGrid project files and their local plugins:

- [June Civic Center](2026-06-civic-center/)
- [Embarcadero / Market Street](2026-06-embarcadero-market-street/)
- [Burning Man](2026-08-burning-man/)
- [Grace Cathedral](2026-08-grace-cathedral/)
- [Palace of Fine Arts](2026-11-palace-of-fine-arts/)
- [December Civic Center](2026-12-civic-center/)
- [Phoenix](2026-12-phoenix/)
- [Sutro Baths](2026-12-sutro-baths/)

Open a `.wavegrid` file in WaveGrid or with `wavegrid projects open <file.wavegrid>`.
Keep each project's `plugins/` directory beside its project files. Routing
placeholders are not deployment settings; review routing before using hardware.

With Node.js 22 and pnpm 10, validate all project files and their plugin entries:

```sh
pnpm install --frozen-lockfile
pnpm run validate
```
