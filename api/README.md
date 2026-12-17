# Portfolio call: back end

A visitor on the portfolio site presses call and talks to an AI version of Shikher, in his
cloned voice. The site (Cloudflare Workers) is separate. This folder is the part that runs on a
server.

**Keep this folder in a private repository.** `app/content/` holds personal notes, and the code
holds rules about what the voice must not say.

## The two processes

Both run from the same Docker image and share one SQLite file on a Docker volume.

- `api` (`python -m app.server`): small web server.
  - `POST /call` with `{"voice": "D-roommate"}` checks the limits and returns `{url, token, room}`.
    The token lasts 2 minutes, may only join that one room and only send microphone audio.
    It also tells LiveKit to send the agent into the room.
  - `POST /call` with `{"end": room}` frees that call's place.
  - Answers 403 to a site not in `ALLOWED_ORIGINS`, 429 `{"error": "busy"}` when a limit is
    reached, 400 to a body the page would not send.
  - `GET /healthz` for the health check.
- `agent` (`python -m app.worker start`): the LiveKit worker that picks up the call. It hears
  (Deepgram through LiveKit), answers (a fast Sarvam model for the first sentence, Claude for
  the rest) and speaks (Cartesia).

The api never starts the worker and never holds the model keys.

Nothing a caller says is stored or logged, and no audio is kept. The database holds only
numbers: when calls started, a daily key per caller (a salted hash of the address and the day,
never the address itself) and Claude's token counts. Call rows are deleted after 2 days.

## Settings

All settings come from environment variables. `.env.example` lists every one with a line on
what it does. A missing or wrong setting stops the process with the variable's name.

## Run it locally

Needs [uv](https://docs.astral.sh/uv/) and Python 3.12.

```sh
uv sync
uv run pytest            # tests, no keys needed
uvx ruff check . && uvx ruff format --check .
```

To run both processes on the Mac with the keys the prototype uses:

```sh
uv run python dev/run_local.py
```

It reads the keys at run time and never writes them anywhere. The api listens on
`http://127.0.0.1:4190` and the worker registers as `shikher-portfolio-call-dev`, so it never
takes calls meant for the live one. `dev/` is not committed.

Or with Docker, the same way as on the server: fill in `.env`, then `docker compose up --build`.
Use a different `AGENT_NAME` while the live worker is running.

## Deploy on a t4g.small

1. **Instance.** In EC2 launch a `t4g.small` with Ubuntu 24.04 LTS (64-bit Arm) and a 20 GB gp3
   disk. Security group: no inbound ports at all if you use the Cloudflare tunnel (connect with
   Session Manager), or 443 and 80 if you use a reverse proxy. Add SSH (22) from your own address
   only if you need it.
2. **Docker.**
   ```sh
   sudo apt-get update
   sudo apt-get install -y docker.io docker-compose-v2
   sudo usermod -aG docker ubuntu    # log out and in again
   ```
3. **Copy this folder** to the server, for example by cloning the private repository, or from
   your Mac:
   ```sh
   rsync -a --exclude .venv --exclude dev --exclude .env ./ ubuntu@SERVER:~/portfolio-call/
   ```
4. **Settings.** Either write `.env` by hand:
   ```sh
   cd ~/portfolio-call
   cp .env.example .env && chmod 600 .env
   nano .env    # PERSON_SALT: openssl rand -hex 32
   ```
   Or keep the values in SSM Parameter Store as SecureString parameters named
   `/portfolio-call/LIVEKIT_URL` and so on, give the instance a role that may call
   `ssm:GetParametersByPath` on that path (and `kms:Decrypt` for its key), install the AWS CLI,
   and write `.env` from them on the server:
   ```sh
   umask 077
   aws ssm get-parameters-by-path --path /portfolio-call/ --with-decryption \
     --query 'Parameters[].[Name,Value]' --output text \
     | sed -E 's#^/portfolio-call/([^\t]+)\t#\1=#' > .env
   ```
5. **Start.**
   ```sh
   docker compose up -d --build                    # with a reverse proxy
   docker compose --profile tunnel up -d --build   # with the Cloudflare tunnel
   docker compose ps                               # both should say healthy
   ```
   The agent is healthy once it has registered with LiveKit.
6. **Let the site reach the api.** The api only listens on `127.0.0.1:8080` of the server.
   - Cloudflare tunnel (nothing open to the internet): in Cloudflare Zero Trust, Networks,
     Tunnels, create a tunnel, copy its token into `TUNNEL_TOKEN`, and add a public hostname
     such as `call.shikher.me` pointing to `http://api:8080`. Set
     `CLIENT_IP_HEADER=CF-Connecting-IP`.
   - Or a reverse proxy on the server, for example Caddy with
     `call.shikher.me { reverse_proxy 127.0.0.1:8080 }`, and `CLIENT_IP_HEADER=X-Forwarded-For`.

   Then put the site's origin (for example `https://shikher.me`) in `ALLOWED_ORIGINS`, and point
   the site's call button at `https://call.shikher.me/call`.

Updating later: copy the new files, then `docker compose up -d --build` again. The worker
stops taking new calls and lets live ones finish first (up to 6 minutes).

Logs: `docker compose logs -f agent` (rotated at 3 files of 10 MB).

## See the cost

```sh
docker compose exec agent python -m app.costs
```

prints Claude's cost per day and today's total against the daily cap. Once a day passes
`DAILY_CAP_USD` (default 2 US dollars), every answer that day is one fixed line pointing to the
mail button, and nothing more is spent on Claude. LiveKit, Sarvam and Cartesia bill on their own
dashboards.

## Change the limits

Set any of these in `.env`, then run `docker compose up -d`:

| Variable | Default | What it limits |
| --- | --- | --- |
| `CALLS_PER_DAY` | 60 | calls in one day, all callers together |
| `CALLS_PER_PERSON` | 25 | calls in one day from one address |
| `CALLS_AT_ONCE` | 3 | calls at the same time |
| `LONGEST_CALL_SECONDS` | 330 | after this a call stops counting as live, even without an end message |
| `DAILY_CAP_USD` | 2 | Claude spend in one day |
| `DAY_TIMEZONE` | Asia/Kolkata | whose midnight starts a new day |

The counts are kept in the database, so a restart does not reset them. The call itself always
ends after 5 minutes.

On a t4g.small the agent uses about 700 MB with no call and is capped at 1.4 GB. If it is ever
stopped for memory, lower `CALLS_AT_ONCE` or move to a t4g.medium.
