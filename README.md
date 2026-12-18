# dsh-open-universe

Turn a year of [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) model usage into an explorable local 3D universe — model systems, Token scale scenes, a day-by-day orbit, an observatory, and a foil card pack with three annual achievement cards.

English | [中文说明](README.zh.md)

## Highlights

- **Local 3D journey** — fly between the model system, Token scale scenes and the annual orbit, then open a foil card pack and export a share poster.
- **DSH navigation entry** — DSH 0.3+ shows **年度宇宙** in the left sidebar below New Session and above the workspace/session search, opening in the main panel. Older DSH versions keep the right-sidebar guide entry.
- **Terminal login and editable signature** — the simulated Unix CRT prompts for a name (Chinese / English). A custom name appears as `name@dsh` and in the journey, cards and poster; the blank / `admin` default shows `admin@dsh` in the terminal and keeps cards unsigned. The pencil icon beside the username line on the startup screen returns to the login prompt to edit it.
- **DSH account suggestion** — when signed in, reads only the DSH account display name and ID as a login suggestion.
- **Annual statistics and cards** — Token totals, top models, peak day and hour, plus three achievement cards derived from model share, active hour and active days.
- **Local exports** — annual poster, collection image and single cards are rendered on local canvases.
- **Fallbacks** — reduced-motion preference or missing WebGL2 uses a lightweight 2D recap.
- **Iridescent foil card** — the third card adds a crystal-lattice prismatic shader effect.

## Requirements

- DeepSeek Harness `>= 0.2.2-rc.5` with the Web or Desktop GUI.
- DSH `0.3+` for the left-sidebar main panel entry; older DSH versions use the right-sidebar entry.
- WebGL2 for the 3D journey; reduced motion or no WebGL2 falls back to the 2D recap.

## Install

Paste the repository URL into DSH **Plugins → Add plugin** (设置 → 插件 → 添加插件), then choose **Install → Enable now**:

```text
https://github.com/blkot/dsh-open-universe
```

The repository default branch is `stable`, so this URL installs the latest published stable release. No GitHub account or manual build is needed.

To discover future stable releases inside DSH, add the custom plugin index URL described in [INSTALL.md](INSTALL.md) (Chinese) and install from the index instead:

```text
https://raw.githubusercontent.com/blkot/dsh-open-universe/index/index.json
```

If you previously installed `@local/dsh-open-universe`, remove it before installing `dsh-open-universe`; do not enable both.

## Usage

1. Open the plugin:
   - DSH 0.3+: click **年度宇宙** in the left sidebar, directly below New Session and above the workspace/session search.
   - Older DSH: open a session → right sidebar → **开始 → 年度宇宙**.
2. Complete the CRT `login:` prompt: type a name (Chinese / English supported), or press Enter with an empty field / `admin` for the default admin user.
3. Follow the chapters: intro / observatory → map → models → tokens → year → card pack → share poster.
4. On the startup screen, click the pencil icon to the left of the `YEAR IN TOKENS` line to return to the CRT login prompt; confirm a new name and the journey continues with updated card textures, collection heading and poster.

The plugin adds no settings panel and requires no configuration.

## Username and DSH account

- The login prompt is drawn inside the simulated Unix CRT; a hidden input captures keyboard and IME text so Chinese and English input works without a visible input box. Enter confirms.
- A custom name is shown as `name@dsh` in the terminal and journey, and is engraved on the three cards, the collection export and the annual poster. With the blank/`admin` default, the prompt shows `admin@dsh` and no name is engraved afterward.
- When DSH is signed in and `remote.account.getProfile` is available, the plugin reads only the account display `name` and `id` to suggest a login name and show account information on the login screen. It does not read `contact`, avatar or credentials, and falls back to manual entry when unavailable.

## Data and privacy

- The plugin reads only the visible, non-empty main session history exposed to the current DSH client (`session.list`, `session.follow`, `session.page`), skips blank, subagent and side sessions, and stores no history.
- All statistics and artwork are generated locally in the browser. The plugin makes no additional model requests, needs no OpenRouter account and uploads nothing.
- Tokens are aggregated from `assistant/message` and `compaction/summary` `usage.totalTokens` (falling back to input + output), attributed to the model in `request/context` or the compaction model. Duplicate events are approximately de-duplicated by type, time, usage and message id (or sequence); values may differ from billing.
- PNG export uses local canvas and saves through the browser; nothing is published automatically.

## How it works

| Part | Files | Role |
|---|---|---|
| Bundle | `cordis.patch.yml`, `index.js` | DSH bundle patch; the host entry is intentionally empty. |
| Client entry | `src/plugin.js` → `client.js` | Registers `sidebar.panellist` + `main` for the left panel and keeps `sidebarRightTabs` + `sidebar.right.pane.tab` for older DSH. |
| Journey | `src/story.js`, `src/space/` | Shadow DOM scene, observatory terminal, model/usage/year systems, flight camera, card pack and foil burst. |
| Data | `src/data.js` | Session paging, model attribution and annual aggregation. |
| Artwork | `src/art.js` | Poster layout and canvas export. |
| Username | `src/name.js` | Name normalization, account text formatting and rename dialog. |
| Fallback | `src/fallback.js` | Lightweight 2D recap for reduced motion or missing WebGL2. |

## Development

Requires Node.js 24 and pnpm 11.0.8 (the versions used by CI).

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm test
```

`build.mjs` bundles `src/plugin.js` and its dependencies into `client.js`, embedding Three.js, the Orbitron/VT323 fonts and the WebP illustrations. The built `client.js` is checked in and must be committed with client changes. See [DEVELOPMENT.md](DEVELOPMENT.md) (Chinese) for development and release details.

## Limitations

- Statistics are approximate event-log aggregates, not billing data; online duration and global ranking are not available.
- The DSH account suggestion is best-effort and read-only; signed-out clients or older DSH builds use manual entry.
- [docs/card-pack-expansion.md](docs/card-pack-expansion.md) is a design draft for a 24-card pack; the current release ships three cards, one per dimension.
- The pack tear does not yet follow the pointer continuously; clicking or dragging past the threshold opens the pack.
- PNG download has been verified in DSH Web and Chrome; the desktop WebView download path still needs separate validation.

## Third-party licenses

- Three.js r178 — MIT ([THREE-LICENSE.txt](THREE-LICENSE.txt))
- Orbitron — SIL Open Font License 1.1 ([ORBITRON-LICENSE.txt](ORBITRON-LICENSE.txt))
- VT323 — SIL Open Font License 1.1 ([VT323-LICENSE.txt](VT323-LICENSE.txt))
