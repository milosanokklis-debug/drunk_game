# Drunk Drive

VR game to teach about drunkness. Vite + TypeScript + Three.js with WebXR, for Meta Quest and desktop browsers.

## Development

```sh
npm ci
npm run dev        # http://localhost:5173 (add ?desktop for mouse and keyboard)
npm run typecheck
npm test
npm run build      # outputs dist/
npm run preview    # serves dist/ on http://localhost:4173
```

Deep links: `?phase=<phase>&bac=<0..0.25>` starts in any phase with a fresh run at that BAC (default 0.08), e.g.
`/?desktop&phase=results&bac=0.16`.

All tuning numbers live in `src/config/tuning.ts`.

Voice lines, recordings and redeploy: see [VOICE.md](VOICE.md).

## Running on the server

See [SETUP.md](SETUP.md): `docker compose up -d --build` serves the game on port 8080.
