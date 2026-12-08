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

Sobriety tests (desktop: mouse-look, click for buttons):
- `/?desktop&phase=test-one-leg`: 30 s on one leg; sideways head sway and drops over 10 cm cost points.
- `/?desktop&phase=test-finger`: 30 s following the green glove; score is the share of frames looking within 10° of it.
- `/?desktop&phase=test-reading`: read the clipboard and click Done; 100 at 10 s or faster, 0 at 40 s or slower.
- `/?desktop&phase=verdict`: the cop weighs the weighted total (drive 20, one-leg 35, finger 35, reading 10, minus 2 per look-away up to 10); under 60 is arrested (fade to the back seat), otherwise released. Then results with Play again.

All tuning numbers live in `src/config/tuning.ts`.

Voice lines, recordings and redeploy: see [VOICE.md](VOICE.md).

## Running on the server

See [SETUP.md](SETUP.md): `docker compose up -d --build` serves the game on port 8080.
