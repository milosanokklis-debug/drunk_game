# Running Drunk Drive on a Debian server

The game is a static site served by nginx in one Docker container on port 8080.

## 1. Install Docker (once)

```sh
sudo apt update
sudo apt install -y docker.io docker-compose-plugin git
sudo usermod -aG docker "$USER"   # log out and back in so the group applies
docker compose version            # should print a version
```

`docker-compose-plugin` comes from Docker's apt repository (<https://docs.docker.com/engine/install/debian/>).
With only Debian's own repositories, install `docker-compose` instead (Debian 13 ships Compose v2 under that
name); `docker compose` works the same either way.

## 2. Start the game

```sh
cd ~/drunk_game
docker compose up -d --build
```

- The game is now at <http://localhost:8080>.
- The container restarts on its own after a crash or reboot (`restart: unless-stopped`).
- `docker compose ps` shows `healthy` once nginx answers.
- Port 8080 is taken? Run `PORT=8090 docker compose up -d --build` (or put `PORT=8090` in a `.env` file next to
  `docker-compose.yml`; `.env` is git-ignored).
- Update: run `scripts/deploy.sh` (does `git pull --ff-only` and `docker compose up -d --build`). Stop: `docker compose down`.

## 3. Point the tunnel at it

Your existing Cloudflare tunnel publishes the game. In the tunnel's settings (dashboard or your own
`cloudflared` config, which stays outside this repo), point the public hostname `drunk.milovonklis.cc` at the
service `http://localhost:8080` (or the `PORT` you chose).

## 4. Play on the Quest

Open `https://drunk.milovonklis.cc` in the Quest browser and press **Enter VR**. Play seated.

WebXR only works over HTTPS (or on `localhost`). The tunnel provides HTTPS; plain `http://<server-ip>:8080`
opens the game in desktop mode only, without the Enter VR button.

## Desktop mode

Any browser without a headset, or with `?desktop` added to the URL, plays with mouse and keyboard: click to look
around (Esc frees the mouse), A/D or the arrow keys steer, Space brakes, click buttons to select.

## Troubleshooting

- Port already taken: start with another port, `PORT=8090 scripts/deploy.sh`, and point the tunnel at it.
- Game not loading: `docker compose logs web`.
- Health: `docker compose ps` shows `healthy`, `starting` or `unhealthy`; `unhealthy` means nginx does not answer, read the logs.
- `docker compose` not found: the package name varies (`docker-compose-plugin` or `docker-compose`, see step 1).
- Public URL shows error 530 or 1033: the tunnel is not running or not connected; the local URL still works.
