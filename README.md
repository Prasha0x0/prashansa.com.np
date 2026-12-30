# prashansa.com.np

The personal site and CV of Prashansa Tuladhar. It is one static page and a 404 page.

The site is built with Astro. All facts are in the HTML, so the page works without JavaScript. Small scripts add the theme toggle, the live Kathmandu time, the copy button, the scene picker and the tagline reveal.

Behind the page is a calm scene. A still poster image of the scene shows first. The live three.js scene starts after the page is idle, on the first scroll, pointer move, tap or key press, or 3 seconds later, and fades in over the poster. The mountain button in the header opens the landscape picker. Visitors can pause motion there, and their choice is remembered. The scene and the project films also move when the system asks for less motion. The live scene does not start when Save-Data is on, on devices with 2 GB of memory or less, without WebGL2, or when the browser has no GPU (software rendering). The painting stays visible in all cases.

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
| `posters` | Indexes scene artwork and renders `public/og.png` and `public/apple-touch-icon.png`. See below. |

## Where things are

- `src/data/profile.ts`: all facts and copy, typed. Change the text here.
- `src/data/project-order.json`: the order of the projects in the Work section. The first three are large, the others are rows.
- `src/data/projects.ts`: the shape of a project, and the text of the earlier work that has no site.
- `scripts/import-projects.mjs`: reads one folder for each project (`card.json`, `poster.webp`, `loop.mp4`) and writes `src/data/generated/projects.json`, `src/assets/projects/` and `public/loops/`. To add a project, add its folder, its place in the order and its short subject in `subjects` in `src/data/projects.ts`, then run `node scripts/import-projects.mjs <cards folder>`.
- `src/scripts/loops.ts`: plays the silent loop of a project while it is on screen. It has a pause button and waits for a click with data saver.
- `src/data/generated/*.json`: Medium and GitHub data. `npm run refresh` writes these files, and the weekly `refresh.yml` workflow commits them. The build does not use the network for data.
- `src/components/`: the page sections.
- `src/styles/`: tokens, text styles, layout and print CSS.
- `src/scripts/`: the small client scripts.
- `src/scene/`: the three.js scene. `core.ts` has the shared renderer and loop. There are four motifs in `motifs/`: Dawn, Meadow, Clouds and Water. Each loads as its own chunk, only when chosen. Dawn in the dark theme is the default. Visitors can save a different scene, choose light mode or opt into the system theme. In Meadow, a transparent canvas over the lower 26% of the painting draws the instanced blades, wildflowers and drifting particles. The grass shares a wind field with the flower heads and reacts to taps and pointer movement. Water makes a ripple where you tap or click. Dawn adds drifting valley mist and flickering lamps. Clouds adds two layers of moving wisps. These two scenes and Water share `fullscreen.ts` and `shaders/common.glsl`. To add a motif, add a file that exports `createMotif()`, add it to `src/scene/registry.ts` and to `MOTIFS` in `src/scene/loaders.ts`, add its flat sky colour to `tokens.css`, and run `npm run posters`. The script also generates a preview of each scene for the picker.
- `src/assets/fonts/`: the Manrope variable font and a Newsreader display instance (weight 480, optical size 54), Latin subsets with their licences. The build uses this file, so it needs no network.
- `scripts/build-headers.mjs`: writes `dist/_headers` with a CSP that has hashes of the inline scripts and styles. The build fails if the HTML has a `style` attribute or an inline event handler.
- `scripts/check-links.mjs`: checks internal links and `#` anchors in `dist/`.

### Character motion

The small articulated parts in `src/scene/actors/` use the same AVIF that the browser has loaded for the background. Their outlines and pivots are in source pixels, 1672 × 941 in landscape and 840 × 1493 in portrait. The tall composition also covers nearly square windows. The crop applies to the entire scene so joints, lamps and water remain aligned. If a painting changes, check its joints in both colours. The boat carries the dog and traveler, and each duck has its own neck motion. Other scenes use small gestures with pauses between them.

The browser draws each part once, then animates rotation and translation with the Web Animations API. These gestures can play without WebGL. They respect the pause control, Save-Data and the memory threshold, and stop when the scene is covered or the tab is hidden. No separate character images or videos are downloaded.

## Site icons

The tab icon is a simplified vector drawing of the profile picture in `public/favicon.svg`. Run `npm run posters` to regenerate the Apple touch icon from that SVG.

## Posters

Each scene has four paintings in `public/posters/`, one per theme and orientation. Each is served as AVIF with a WebP fallback. The paintings stay visible while the transparent three.js effects run. Only the selected background loads. Use the filename pattern `scene-theme-orientation.hash.ext`, where the hash is the first ten hexadecimal digits of the file's SHA-256. The files are cached for a year.

Run `npm run posters` after replacing artwork. Use `-- --index-only` to check the artwork and regenerate only the CSS and preload manifest, or `-- --og-only` to update just the share image.

The script writes

- `public/posters/picker-*.webp`: small preview sheets, loaded when the landscape picker opens.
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
