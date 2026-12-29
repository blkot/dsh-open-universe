# DSH Open Universe

[![License: MITNC-1.1](https://img.shields.io/badge/License-MITNC--1.1-red.svg)](https://github.com/the-shop/mitnc/blob/v1.1/LICENSE)

English · [简体中文](README.md)　 [Latest release](https://github.com/blkot/dsh-open-universe/releases/latest) · [Installation](INSTALL.md) · [MITNC-1.1 license](LICENSE)

**An unofficial recreation of [OpenRouter Universe](https://openrouter.ai/universe) for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness).** Boot up a CRT terminal, fly through three star systems built from your DSH history, and return to the observatory to open your annual card pack.

![The model system, usage system and annual orbit](docs/screenshots/map.jpg)

OpenRouter Universe inspired the journey and visual style. This independent implementation includes the 3D scenes, local statistics, card selection rules and all 24 illustrations. It has no official affiliation with OpenRouter and requires no OpenRouter account or API key.

## Install

**[DSH Market](https://github.com/dsh-market/dsh-market) (recommended)**

Search for `dsh-open-universe` in the market, select `blkot/dsh-open-universe`, then install and enable it. Check for updates under **Installed**.

**GitHub URL**

In DSH, open **Settings → Plugins → Add plugin**, paste the repository URL and select **Install → Enable now**. No build or GitHub login is required.

```text
https://github.com/blkot/dsh-open-universe
```

- **Open the plugin** from the left sidebar under New Session in DSH 0.3+. On earlier versions, open a session and choose **开始 → 年度宇宙** in the right sidebar. Requires DSH 0.2.2-rc.5 or later.
- **Native DSH updates** are available through the [DSH plugin index](https://raw.githubusercontent.com/blkot/dsh-open-universe/index/index.json). Install from this index to discover new versions in DSH. Both the repository URL and the index track published stable releases only.
- **Display options** include a WebGL2 journey on web and desktop. A lightweight recap opens automatically when reduced motion is enabled or WebGL2 is unavailable.

## A year in orbit

These screenshots show the plugin running with sample data.

| Boot sequence | Model system |
| --- | --- |
| ![CRT title screen](docs/screenshots/crt.jpg) | ![Model planets and personal rankings](docs/screenshots/models.jpg) |
| Enter a name to sign your cards. Leave the prompt blank or enter `admin` for unsigned exports. | Fly up to a planet to see how much of your annual token usage went to that model. |
| **Usage system** | **Annual orbit** |
| ![Four ways to picture token usage](docs/screenshots/usage.jpg) | ![Peak day highlighted on the orbit](docs/screenshots/year.jpg) |
| If every token were a person, how many New York Cities would they fill? | Each column marks a day. Pick an active date or jump to your busiest day. |
| **Silver pack** | **Annual collection** |
| ![Sealed pack at the observatory](docs/screenshots/pack.jpg) | ![Three annual cards with a foil finish on the last](docs/screenshots/cards.jpg) |
| Drag from either edge at any height. The tear follows your finger or cursor and finishes when you let go. You can also click to open the pack. | Reveal the cards one at a time. Save a single card, the collection, or a landscape or portrait PNG with your stats and all three cards. |

**Want to skip ahead?** Use the navigation dots to jump to Annual Orbit. Visit your busiest day, return to the map and head back to the observatory to collect your pack.

**Listen in.** The original score starts on your first click or keypress and opens up as you leave the terminal. The foil rustles as you drag, and a chime marks the final card. Mute sound in the upper right. The plugin remembers your preference locally and plays all audio offline.

**Three cards from a set of 24.** Model preferences, time of day and activity patterns each select one of eight cards. Your cards can change as the year unfolds. The reveal order stays the same as long as the year and earliest visible message timestamp stay the same. Any series can land the final foil slot.

## Annual star chart

Save your top model, token comparisons and active days alongside all three cards. The foil card takes center stage with a subtle prismatic finish. The nameplate shows the year and your optional signature. Select either image to see it at full size.

<table>
  <tr>
    <td width="76%" align="center"><a href="https://github.com/blkot/dsh-open-universe/blob/stable/docs/screenshots/annual-landscape.png"><img src="docs/screenshots/annual-landscape.jpg" alt="Annual star chart · Landscape" width="100%"></a></td>
    <td width="24%" align="center"><a href="https://github.com/blkot/dsh-open-universe/blob/stable/docs/screenshots/annual-portrait.png"><img src="docs/screenshots/annual-portrait.jpg" alt="Annual star chart · Portrait" width="100%"></a></td>
  </tr>
  <tr>
    <td align="center">Landscape · 2400 × 1350</td>
    <td align="center">Portrait · 1350 × 2400</td>
  </tr>
</table>

## Scanning and recovery

**The first launch after upgrading to 0.3.6 runs one fresh scan.** Later launches reuse the local report. Editing your signature keeps the cached results and foil card.

- **Refresh** — Select `RESCAN` on the entry screen to check the scan time, session count and cache status. Select `RESCAN` again to confirm.
- **Recover** — If some sessions fail, choose `RETRY FAILED`. The host keeps successful usage records in memory for five minutes, then falls back to a full scan. Choose `LAST REPORT` if a complete report is available, or `CONTINUE` to view partial results. Partial results leave the cache intact and trigger a warning before export.
- **Clear** — Choose `CLEAR` in the `RESCAN` menu, then `DELETE`. This removes the report on this client and keeps your signature and DSH sessions.

## Data and privacy

The plugin processes visible, nonempty main sessions locally. It does not retain chat history, make extra model calls or upload your report. If signed in, your DSH display name and ID help suggest a signature. A saved signature skips the login prompt on subsequent launches. Use the pencil on the entry screen to edit it, or clear it by submitting a blank name or admin. Check the signature, model names and usage figures before sharing an image.

The 2026 report covers January 1 through December 19, excluding 06:00 and later on December 19, in the DSH host’s time zone. Where supported, the DSH host processes sessions locally and sends only progress and the report to the UI. The client caches the annual summary and cards after a complete scan. Deleted, hidden and subagent sessions are excluded, as are records without usage data. Totals may differ from billing. The scale comparisons are illustrative.

## License and credits

Thanks to the OpenRouter Universe team for the original concept. This project uses the [MITNC-1.1 source-available license](LICENSE). [Three.js](THREE-LICENSE.txt), [@noble/hashes](NOBLE-HASHES-LICENSE.txt), [Orbitron](ORBITRON-LICENSE.txt) and [VT323](VT323-LICENSE.txt) retain their own licenses.

[Changelog](CHANGELOG.md) · [Development](DEVELOPMENT.md) · [Report an issue](https://github.com/blkot/dsh-open-universe/issues)
