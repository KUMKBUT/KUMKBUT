# Local profile preview

Development tooling only; not part of the rendered Profile README.
Requirements: Node.js 20+, npm, Python 3.9+ for the offline audit, and Chromium
with its system libraries for screenshots. Dependencies are pinned in
`package-lock.json`: Marked 17.0.1 and Playwright 1.58.2.

## Setup and rendering

Run from the repository root:

```sh
npm ci --ignore-scripts
npm run preview
```

Initial `npm ci` downloads packages from the public npm registry. It does not
download a browser. Once dependencies are installed, building the preview
performs no network requests. `npm ci --offline --ignore-scripts` also works
if the pinned packages are already in the npm cache.

Open `preview/index.html` or `preview/desktop.html` directly in a browser.
Both pages work offline; their relative images come from `assets/`.
No runtime JavaScript, CDN, web font or statistics service is used.
The build resolves project files relative to the script, not a local home path.
An error produces a diagnostic and nonzero exit status.

## Screenshots and checks

Install the Playwright browser explicitly (network access; Linux libraries
may also be required):

```sh
npx playwright install chromium
npm run screenshots
python3 scripts/audit-profile.py
git diff --check
```

Alternatively set `PREVIEW_BROWSER` to an existing compatible Chromium
executable. No machine-specific browser path is stored in this repository.
`capture-preview.mjs` sets the browser context offline and checks decoded
images, alt texts, clipping and horizontal overflow at 1440, 1024, 390 and
320 px in both themes. Browser/font versions can change raster output.

Current Stage 4.1 screenshots:

- `profile-dark.png`: isolated README, 1440 px, dark.
- `profile-light.png`: isolated README, 1440 px, light.
- `profile-mobile.png`: isolated README, 390 px, dark.
- `profile-desktop-dark.png`, `profile-desktop-light.png`: full-page desktop
  composition with a 280 px sidebar and 912 px README card (862 px content).
  Avatar is a neutral circle; metrics, repositories and followers are omitted.

The desktop shell is a composition study, not a captured GitHub page.
Generated HTML, current screenshots, comparison renders and historical
`variant-a.png`, `variant-b.png`, `variant-c.png` are ignored, not deleted.
Keep local archives backed up separately; they are not recoverable from a clone.
Only this documentation file in `preview/` belongs in the candidate repository.

## Official Markdown API comparison

This optional request renders Markdown without publishing or changing a
repository. It needs GitHub CLI authentication; it never prints a token:

```sh
python3 - <<'PY' | gh api --method POST markdown -H 'Accept: text/html' --input - > preview/github-render.html
import json
from pathlib import Path
print(json.dumps({
    "text": Path("README.md").read_text(),
    "mode": "gfm",
    "context": "KUMKBUT/KUMKBUT"
}))
PY
node scripts/build-preview.mjs preview/github-render.html
```

The optional argument must be a trusted saved API response, not arbitrary
untrusted HTML. It substitutes the fragment into the same local shell so
content and dimensions can be compared. `npm run preview` restores Marked
output. GitHub's response adds image-link wrappers, `dir`, `rel`, `target`
and image sizing styles. Required attributes and local paths survived in
Stage 4. Local/API content and geometry matched at 1440/390 px in both themes.

**Limitations:** neither Marked nor this API comparison reproduces the full
GitHub Profile README pipeline, live CSS, image proxy or theme settings.
Relative resources were checked on disk, not as newly published URLs.
Actual GitHub rendering remains unconfirmed until approved publication and
direct inspection. Stage 4 did not publish anything.

## Layout and artwork decisions

The historical concept used a split introduction/terminal. Native
`align="right"` moves the terminal before the introduction at 390 px;
a natural-width HTML table compresses the terminal to an unreadable width.
GitHub README cannot supply our own responsive media-query CSS, so the final
layout retains text followed by image. Terminal height is 208 rather than
240 px, with unchanged 15 px body text and a 20 px result.

The static calculation is the default, linked to the animated original.
Both use `Q̇ = ṁ cp ΔT`: 2 kg/s × 4.18 kJ/(kg·K) × 15 K = 125.4 kW.
This is an illustrative sensible-heat estimate for liquid water with constant
specific heat, not a validated plant measurement. Animation is one-shot CSS
reveal, disabled for reduced motion; the final frame equals the static version.

### Historical Stage 4 icon treatment

Stage 4 candidate icons used one neutral fill independent of `prefers-color-scheme`.
SVG image media queries may follow browser/OS preferences rather than a
manually chosen GitHub theme; the old dark/light fills could disappear when
these differ. Neutral `#808080` gives approximately 3.95:1 on white and 4.79:1
on `#0d1117`, exceeding 3:1 for non-text graphics in either theme. No external
resource is needed for this fallback.

### Stage 4.1 release

Both technology rows now use plain text with the same typography. All logo
SVGs are ignored local alternatives, not release resources. This resolves
the four outstanding logo issues by exclusion, not by claiming new permission.
Banner, terminal and other sections are unchanged. Screenshot names above
now refer to the rebuilt text-only version.

See [credits and logo resolutions](../assets/CREDITS.md) and
[Stage 4 audit with Stage 4.1 release addendum](../docs/STAGE4-AUDIT.md).
