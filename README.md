# GigLens · Opportunity Lens

> **แว่นมองเห็นงาน** — point a camera at a shop, turn one photo into a priced, actionable gig.

GigLens is a bilingual (Thai / English) interactive prototype that demonstrates an **opportunity lens** workflow:

1. **Scan** a shop sign with the on-screen phone camera.
2. The app highlights concrete problems (typos, weak English, faded QR).
3. It produces an **opportunity card** with a market price, citations, a job type, and a ready-to-send message.
4. You execute a four-step gig pipeline; the phone and the big stage stay in sync.
5. Every scan is saved to **local history** and shown as a pin on the map.

This repository turns the original single-file demo into a maintainable static project: separated HTML, CSS, ES modules, a zero-dependency server, documentation, and deployment notes.

**Live demo:** <https://giglens.jeffreywoo.ggff.net> · try [`?demo=1`](https://giglens.jeffreywoo.ggff.net/?demo=1) for an automatic walkthrough.

![GigLens preview](docs/preview.png)

---

## Features

- **Phone + stage layout** — a phone viewfinder drives a larger opportunity stage in real time.
- **Animated scan pipeline** — visual scanning, detection boxes, and staged status messages.
- **Opportunity card** — issues, market price range, source citations, job tags, and an outreach message.
- **Action pipeline** — four steps with shared state between the phone and the stage.
- **Map pins** — every opportunity lands on a stylized Nimman map.
- **History** — persisted in `localStorage`; reopen, select, or clear records.
- **Voice note** — uses the Web Speech API with a Thai voice when available, and always shows a transcript.
- **MEXTY preparation module** — a small "not ready yet?" overlay with three micro-lessons.
- **Auto demo** — the `▶ สาธิตอัตโนมัติ` button (or `?demo=1`) runs the full flow.
- **Accessibility touches** — semantic headings, focus styles, live regions, and reduced-motion support.
- **No framework, no build step** — vanilla HTML, CSS, and JavaScript modules.

## Project structure

```text
Giglens/
├── index.html                 # markup + metadata
├── server.mjs                 # zero-dependency static server + /healthz
├── package.json
├── site.webmanifest           # PWA metadata
├── assets/
│   ├── css/styles.css         # all styles, responsive + reduced motion
│   ├── js/
│   │   ├── app.js             # UI state machine and interactions
│   │   ├── data.js            # demo scene, steps, scan stages
│   │   └── storage.js         # localStorage persistence
│   └── img/
│       ├── favicon.svg
│       ├── og-card.svg
│       └── og-card.png
├── docs/
│   └── preview.png
├── LICENSE
└── README.md
```

## Run locally

Requires Node.js 18+ (or any static file server).

```bash
npm start          # http://127.0.0.1:5190
# or
PORT=8080 HOST=0.0.0.0 node server.mjs
```

You can also serve the folder with Python:

```bash
python3 -m http.server 5190
```

> ES modules require an HTTP server; opening `index.html` directly with `file://` will not work.

## Deploy

The project is a static site, so any static host works (GitHub Pages, Netlify, Cloudflare Pages, S3, nginx). This demo is currently exposed through a Cloudflare Tunnel at `giglens.jeffreywoo.ggff.net`.

For a Cloudflare Tunnel deployment, point an ingress rule at the local server:

```yaml
ingress:
  - hostname: giglens.example.com
    service: http://127.0.0.1:5190
  - service: http_status:404
```

Then create the DNS route:

```bash
cloudflared tunnel route dns <TUNNEL_ID> giglens.example.com
```

## How the demo works

The current pipeline is intentionally simulated so the prototype runs anywhere with no API keys:

| Stage | Demo behavior | Real-world replacement |
| --- | --- | --- |
| Read the photo | SVG storefront + timed scan messages | Camera capture + OCR |
| Find problems | Hard-coded detection boxes and issue chips | Vision model / LLM classification |
| Price the work | `SCENE.price` and sample citations | Search API (e.g. Exa) + pricing model |
| Execute | Four local steps | Convex/realtime database + notifications |

All state lives in `assets/js/app.js`, `assets/js/data.js`, and `assets/js/storage.js`. The scan animation, detection boxes, and voice transcript are intentionally easy to swap for live data.

### Try it

- Click the shutter to scan.
- Click **เริ่มทำเลย** to start the four-step pipeline.
- Click **เสร็จ** on each step and watch the phone/stage sync.
- Open **ประวัติ** to see saved opportunities.
- Click **▶ สาธิตอัตโนมัติ** for a hands-free run.
- Add `?demo=1` to the URL to auto-start.

## Customization

- **Copy and scene:** edit `assets/js/data.js`.
- **Colors and layout:** edit `:root` variables at the top of `assets/css/styles.css`.
- **Persisted data:** records are stored under `ol_history_v2`. Bump `STORAGE_KEY` in `assets/js/storage.js` when the schema changes.
- **Branding:** replace `assets/img/favicon.svg`, `assets/img/og-card.svg`, and the titles in `index.html`.

## Roadmap

- [ ] Real camera capture and OCR
- [ ] Live vision-model classification
- [ ] Real market-price retrieval with citations
- [ ] Server-side realtime sync (Convex/WebSocket) instead of `localStorage`
- [ ] Multi-scene support and editable opportunity cards
- [ ] Thai/English UI toggle

## Acknowledgements

Built from the **Opportunity Lens** single-file prototype. Demo data and copy are illustrative; citations point to the public marketplaces they reference.

## License

[MIT](LICENSE) © 2026 Jeffrey Woo
