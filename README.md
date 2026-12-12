# prashansa.com.np

The personal site and CV of Prashansa Tuladhar. It is one static page and a 404 page.

The site is built with Astro. All facts are in the HTML, so the page works without JavaScript. Small scripts add the theme toggle, the live Kathmandu time, the copy button, the scene picker and the tagline reveal.

Behind the page is a calm scene. A still poster image of the scene shows first. The live three.js scene starts after the page is idle, on the first scroll, pointer move, tap or key press, or 3 seconds later, and fades in over the poster. The mountain button in the header opens the landscape picker. Visitors can pause motion there, and their choice is remembered. The live scene does not start when the reader asks for reduced motion, when Save-Data is on, on devices with 2 GB of memory or less, without WebGL2, or when the browser has no GPU (software rendering). Then the poster stays.

## Run it

You need Node 26 (see `.node-version`) and npm.

```sh
npm ci
npm run dev       # development server
npm run verify    # astro check, build, CSP headers, internal link check
npm run preview   # serve dist with Astro
npx wrangler dev  # serve dist as Cloudflare serves it, with dist/_headers
```

| Script | What it does |
| --- | --- |
| `dev` | Starts the Astro development server. |
| `build` | Builds the static site into `dist/`. |
| `preview` | Serves `dist/`. |
| `check` | Runs `astro check` (types and Astro files). |
| `verify` | Runs `check`, `build`, `scripts/build-headers.mjs` and `scripts/check-links.mjs`. Workers Builds runs this command. |
| `refresh` | Gets the Medium posts and the GitHub repo data into `src/data/generated/`. The two sources are independent: if one fails, its last good file stays and the other still updates. |
| `posters` | Renders the scene posters, `public/og.png` and `public/apple-touch-icon.png`. See below. |

## Where things are

- `src/data/profile.ts`: all facts and copy, typed. Change the text here.
- `src/data/robolab.ts`: the RoboLab feature (text, facts, tags and the gallery list). To swap the shots, replace the files in `src/assets/robolab/` and edit the list (file name, caption, alt text) in gallery order.
- `src/data/asl.ts`: the second, smaller feature. Its figures are inline SVG components in `src/components/figures/`, drawn in the site colours, so they work in both themes.
- `src/data/wia.ts`: the project cards for work made with Women in AI Nepal. That work is private, so the cards have no links.
- `src/components/Feature.astro`: the featured project block (`primary` or `secondary`). The data shape is in `src/data/feature.ts`.
- `src/data/generated/*.json`: Medium and GitHub data. `npm run refresh` writes these files, and the weekly `refresh.yml` workflow commits them. The build does not use the network for data.
- `src/components/`: the page sections.
- `src/styles/`: tokens, text styles, layout and print CSS.
- `src/scripts/`: the small client scripts.
- `src/scene/`: the three.js scene. `core.ts` has the shared renderer and loop. There are four motifs in `motifs/`: Dawn, Meadow, Clouds and Water. Each loads as its own chunk, only when chosen. Meadow is the default. A transparent canvas over the lower 26% of the painting draws the instanced blades, wildflowers and drifting particles. The grass shares a wind field with the flower heads and reacts to taps and pointer movement. Water makes a ripple where you tap or click. The full screen motifs share `fullscreen.ts` and `shaders/common.glsl`. To add a motif, add a file that exports `createMotif()`, add it to `src/scene/registry.ts` and to `MOTIFS` in `src/scene/loaders.ts`, add its flat sky colour to `tokens.css`, and run `npm run posters`. Add a swatch to the picker in `src/components/TopBar.astro`.
- `src/assets/fonts/`: the Manrope variable font and a Newsreader display instance (weight 480, optical size 54), Latin subsets with their licences. The build uses this file, so it needs no network.
- `scripts/build-headers.mjs`: writes `dist/_headers` with a CSP that has hashes of the inline scripts and styles. The build fails if the HTML has a `style` attribute or an inline event handler.
- `scripts/check-links.mjs`: checks internal links and `#` anchors in `dist/`.

## Posters

`npm run posters` (`scripts/render-posters.mjs`) renders Dawn, Clouds and Water from their shaders, in light and dark, landscape (1600x1000) and portrait (900x1600). It uses the same seed and start time as the live scene, so the poster matches the first live frame. The render page is `/poster`. It exists in the development server only.

The Meadow artwork is already in `public/posters/`. There is one AVIF and one WebP for each theme and orientation. These are the source backgrounds, so the script preserves them and indexes their filenames. Keep the first ten hexadecimal digits of the file's SHA-256 hash before the extension when replacing one. To regenerate just the share image run `npm run posters -- --og-only`.

The script writes:

- `public/posters/*.avif` (10 bit, target 15 KB or less) and `*.webp` (8 bit fallback). The script renders at twice the size and reduces the image in 16 bits per channel, so the soft gradients show no bands and no visible dither. The file names have a content hash, so they are cached for a year.
- `src/styles/posters.css`: the `image-set()` rules for each scene, theme and orientation. Do not edit it by hand.
- `src/scene/posters.json`: the AVIF URLs. The head script preloads the one that matches the reader.
- `public/og.png` (1200x630) and `public/apple-touch-icon.png` (180x180).

Run it again after a change to a motif, its colours or the hero. It starts `astro dev` on port 4399, or uses the server in `POSTER_BASE`. It needs Playwright's Chromium once: `npx playwright install chromium`. Commit the results.

## TypeScript version

TypeScript is pinned to 6.0.3. `astro check` (through `@astrojs/check` 0.9) does not support TypeScript 7 yet: it stops with "astro check does not currently support TypeScript 7.0". Dependabot ignores TypeScript major updates until this changes.

## Link checks

- Every push to `main` and every pull request: `npm run verify` checks internal links and anchors. lychee then checks `dist` in offline mode.
- Every push to `main`, every Monday and on demand: `links.yml` checks all external links with lychee. If a link is broken, the workflow opens or updates one issue.
- LinkedIn answers bots with status 999. The released lychee (0.24.2) cannot accept a status code for one host only. This rule is only in the nightly build. Thus `lychee.toml` excludes LinkedIn URLs, and **LinkedIn links are not checked automatically**. Check them by hand. When a lychee release supports `[hosts."www.linkedin.com"] accept = [200, 999]`, use that rule and remove the exclusion.
- Medium answers GitHub's runners with status 403, so `lychee.toml` also excludes Medium URLs. The post links come from the Medium RSS feed, which `scripts/refresh-data.mjs` reads.
- DataCamp also answers scripts with status 403, so `lychee.toml` excludes DataCamp URLs. Check the DataCamp course link by hand.
- The GEMS website (gems.edu.np) answers GitHub's runners with status 403, so `lychee.toml` excludes it too. Check it by hand.

## Deploy

The site runs on Cloudflare Workers with static assets. The configuration is in `wrangler.toml`. There is no Worker script.

### First deploy

1. Run `npm run verify`.
2. Run `npx wrangler deploy`. This creates the Worker `prashansa-com-np` and the custom domain `prashansa.com.np`.

### Connect the repository (Workers Builds)

1. In the Cloudflare dashboard, open Workers & Pages, then the Worker `prashansa-com-np`.
2. Open Settings, then Builds, then Connect.
3. Select the GitHub repository `Prasha0x0/prashansa.com.np`.
4. Set the build command to `npm run verify`.
5. Set the deploy command to `npx wrangler deploy`.
6. Set the production branch to `main`. Other branches make preview versions.

After this, each push to `main` deploys. A broken build or a broken internal link stops the deploy.

`wrangler.toml` sets `workers_dev = false` and `preview_urls = true`. The Cloudflare documentation says that the two settings are separate, so preview URLs stay on when `workers.dev` is off. Make sure that a preview URL opens after the first preview build.

### Redirect www to the apex

These settings are in the zone, not in `wrangler.toml`.

1. Replace the placeholder `www` CNAME (to `example.com`) with a proxied `AAAA` record: name `www`, content `100::`.
2. Add a Single Redirect rule:
   - When: `http.host eq "www.prashansa.com.np"`
   - Then: dynamic redirect to `concat("https://prashansa.com.np", http.request.uri.path)`, status 301, "Preserve query string" on.

With the Cloudflare CLI (`cf`), the same steps are below. Run each command with `--dry-run` first.

```sh
# 1. Find the id of the www CNAME, then overwrite it with the AAAA record.
cf dns records list --zone prashansa.com.np
cf dns records update <record-id> --zone prashansa.com.np \
  --body '{"type":"AAAA","name":"www","content":"100::","proxied":true,"ttl":1}'

# 2. Create the redirect rule (phase http_request_dynamic_redirect).
cf rulesets create --zone prashansa.com.np --body '{
  "name": "www to apex",
  "kind": "zone",
  "phase": "http_request_dynamic_redirect",
  "rules": [{
    "description": "Redirect www to the apex",
    "expression": "http.host eq \"www.prashansa.com.np\"",
    "action": "redirect",
    "action_parameters": {"from_value": {
      "status_code": 301,
      "target_url": {"expression": "concat(\"https://prashansa.com.np\", http.request.uri.path)"},
      "preserve_query_string": true
    }}
  }]
}'
```

If the zone already has a ruleset for this phase, `cf rulesets create` fails. Then add the rule to that ruleset with `cf rulesets rules create`.

### Zone settings to check before launch

Ask the site owner before you change a setting.

- Email Obfuscation: off. It adds a script and changes the `mailto:` links, and the CSP blocks that script.
- Rocket Loader: off.
- Web Analytics automatic injection: off. The site has no analytics.
- Always Use HTTPS: on.
- HSTS: the site sends `Strict-Transport-Security: max-age=31536000` without `includeSubDomains`. Add `includeSubDomains` only when every future subdomain will use HTTPS.

## Licence

The code is under the 0BSD licence (see `LICENSE`).

The licence covers the code only. The text, the CV content, the avatar illustration and the other images are not covered. All rights to them stay with their owners.

Manrope and Newsreader use the SIL Open Font License (see `src/assets/fonts/`). The Phosphor icons are under the MIT licence. three.js is under the MIT licence.
