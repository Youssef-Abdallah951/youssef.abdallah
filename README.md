# YOUSSEF.EXE

A cinematic, game-inspired portfolio for **Youssef Abdallah**, frontend developer based in Alexandria, Egypt.

**Live:** <https://youssef-abdallah.vercel.app/>

The site is built as a single-player experience: a boot sequence, a six-level origin story, a project arcade, a developer arsenal, nine unlocked credentials, a seven-step workflow, and a final contact channel. Every project, certificate, link, and contact detail comes from the original portfolio — nothing is invented or padded.

> **Static by design.** No framework, no bundler, no build output to maintain. `public/` is the deployable site.

---

## Experience

| Section | What it does |
| --- | --- |
| **Intro** | `PLAYER 1 / YOUSSEF.EXE` boot screen with real asset loading progress and a skip control. |
| **Hero** | Portrait, availability status, factual counters (`04` builds, `09` credentials, `11` core technologies), and primary actions. |
| **Origin** | Six levels of the real story, connected by a scroll-driven timeline. |
| **Arcade** | Four featured projects with live screenshots and full detail previews. |
| **Arsenal** | The actual tools used across the projects. |
| **Achievements** | All nine certificates with issuer, date, ID where available, original file preview, and verification link where available. |
| **Process** | Seven workflow steps on a scroll-filled road. |
| **Contact** | Working EmailJS form with validation, plus direct email, phone, WhatsApp, GitHub, LinkedIn, and Facebook links. |

A persistent HUD shows the current sector, scroll progress, and a back-to-top control. The site is dark-only by intention, with a signal-color accent system and optional ambient/motion settings.

---

## Projects

All four projects are real, with live demos and source repositories.

1. **Convertify** — currency conversion app. React, TypeScript, Vite, Tailwind, Supabase, Capacitor.
2. **StreetVision AI** — street-scene intelligence. React, TypeScript, Vite, Tailwind, Leaflet, Supabase, Recharts.
3. **E-commerce** — storefront build. HTML5, CSS3, Bootstrap, JavaScript.
4. **Youssef Abdallah Gym** — gym landing experience. HTML5, CSS3, JavaScript.

Each card opens a native `<dialog>` with a screenshot, stack, summary, live link, and repository link.

---

## Credentials

Nine certificates are preserved as both display thumbnails and original files:

| # | Credential | Issuer | Date |
| --- | --- | --- | --- |
| 01 | HTML Essentials | Cisco Networking Academy | 16 Jul 2026 |
| 02 | Web Development Fundamentals | IBM SkillsBuild | 04 Jun 2026 |
| 03 | Python Essentials 1 | Cisco Networking Academy | 05 Apr 2025 |
| 04 | JavaScript Essentials 1 | Cisco Networking Academy | 22 Jan 2026 |
| 05 | C++ Essentials 1 | Cisco Networking Academy | 24 Jan 2026 |
| 06 | SIC | inno Space | 2026 |
| 07 | IEEE IC-SIT'2026 | IC-SIT'2026 | 2026 |
| 08 | IEEE SSCS Arduino Contest | IEEE Solid-State Circuits Society | 2026 |
| 09 | SBS | Shbab Btsad Shbab | Sept 2026 |

Clicking a credential opens a preview. PDFs render in an embedded frame with a direct-open fallback; image certificates render directly. Display thumbnails live in `public/images/thumbs/` and never replace the originals.

---

## Customization

The original light/dark theme toggle was intentionally replaced with a dark cinematic system. Useful customization remains:

- **Accent signal** — Cyan, Blue, Violet, Emerald, Amber.
- **Ambient FX** — Canvas particle field on or off.
- **Motion** — Full or reduced; also respects `prefers-reduced-motion`.

Preferences are saved in `localStorage` under:

- `youssef-accent`
- `youssef-ambient`
- `youssef-motion`

The accent is also mirrored to `portfolio-accent` for continuity with the previous build. An inline script in `<head>` restores the chosen accent, motion, and ambient state before first paint to avoid flashing.

---

## Tech

- Semantic HTML5
- Hand-written CSS3 (custom properties, grid, fluid type, responsive breakpoints)
- Vanilla JavaScript
- Canvas 2D atmosphere with device-pixel-ratio clamping
- `IntersectionObserver` reveals and lazy images
- Native `<dialog>` elements for project and certificate previews
- EmailJS for the contact form
- Font Awesome icons
- Vercel static hosting

No animation framework is required. Scroll reveals, track fills, HUD updates, and the canvas loop run on `requestAnimationFrame` and are throttled.

---

## Project structure

```text
.
├── public/
│   ├── index.html                 # full page, templates, dialogs, settings
│   ├── style.css                  # design system + components + responsive rules
│   ├── script.js                  # intro, canvas, HUD, reveals, dialogs, form
│   ├── favicon.svg
│   ├── profile.jpg
│   ├── projects/                  # real project screenshots
│   ├── images/
│   │   ├── thumbs/                # certificate display derivatives
│   │   └── ...                    # original certificate images
│   └── *.pdf                      # original certificate files
├── scripts/
│   └── verify.js                  # static content/asset/link validation
├── package.json
├── vercel.json
└── README.md
```

---

## Local development

Requires Node.js 18+.

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

`npm start` is an alias for the same server.

---

## Verification and build

```bash
npm run verify   # validates sections, counts, assets, links, contact wiring
npm run build    # production gate; runs verify
```

`scripts/verify.js` checks:

- All required sections, origin levels, project cards, certificate cards, templates, and dialogs.
- Local image, thumbnail, certificate, CSS, and script references.
- Expected project, social, and verification links.
- Both contact addresses and the EmailJS configuration.
- Balanced CSS braces and JavaScript syntax.
- `vercel.json` output configuration.

The build is intentionally a verification gate rather than a bundler — the site ships exactly the files in `public/`.

---

## Deploying to Vercel

The repository includes `vercel.json`:

```json
{
  "outputDirectory": "public",
  "cleanUrls": true,
  "trailingSlash": false
}
```

Import the repository into Vercel, keep the default install command (`npm install`), and deploy. No framework preset is needed. The site is served directly from `public/`.

---

## Contact form

The form uses EmailJS and preserves the original configuration:

- Public key: `5puN63s5wiSnXbp3p`
- Service: `service_iwrah5p`
- Template: `template_0no30vq`
- Recipient: `yb109324@gmail.com`

Both original addresses remain available:

- `youssefabdallah.701@gmail.com`
- `yb109324@gmail.com`

EmailJS keys are client-side by design; protect the account with EmailJS domain restrictions and usage limits. If the script fails to load or the send fails, the form reports the failure and keeps the direct-email fallback visible.

---

## Accessibility and performance notes

- Skip-to-content link and keyboard-operable dialogs.
- Focus is restored to the triggering control when a preview closes.
- `prefers-reduced-motion` disables the heaviest motion paths.
- Ambient canvas can be switched off entirely.
- Images are lazy-loaded with intrinsic dimensions to limit layout shift.
- Decorative overflow is clipped; the page has no horizontal scrollbar at tested mobile and desktop widths.
- No continuous animation runs when the intro is complete and ambient FX are off.

---

## Content policy

Every date, issuer, project, technology, link, and identifier in this site comes from the original portfolio and its certificate files. No experience entries, statistics, clients, awards, or projects were added.
