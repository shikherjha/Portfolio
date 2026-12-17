# syntax=docker/dockerfile:1
# One image for both processes: `python -m app.server` (default) and `python -m app.worker start`.
# Builds for the machine it runs on (arm64 on a t4g, amd64 elsewhere).

ARG PYTHON_IMAGE=python:3.12-slim-bookworm

FROM ghcr.io/astral-sh/uv:0.11.32 AS uv

FROM ${PYTHON_IMAGE} AS build
COPY --from=uv /uv /bin/uv
ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_PYTHON_DOWNLOADS=never \
    UV_PROJECT_ENVIRONMENT=/opt/venv \
    HF_HOME=/opt/models
WORKDIR /src
# Only the lock file decides what is installed.
COPY pyproject.toml uv.lock ./
RUN --mount=type=cache,target=/root/.cache/uv \
    uv sync --locked --no-dev --no-install-project
# Any model files the plugins need are fetched now, so a call never waits for a download.
# (Silero's VAD model ships inside its package; this keeps it that way if that changes.)
RUN mkdir -p /opt/models && /opt/venv/bin/python -m livekit.agents download-files

FROM ${PYTHON_IMAGE}
RUN useradd --system --uid 10001 --no-create-home --shell /usr/sbin/nologin call \
    && mkdir /data && chown call /data
COPY --from=build /opt/venv /opt/venv
COPY --from=build /opt/models /opt/models
WORKDIR /app
COPY app ./app
# What virtual me knows is not in the repository (see .gitignore). Without it the worker would talk with no
# persona, so the image refuses to build. The time zone check keeps the daily limits on Indian midnight.
RUN test -s app/content/persona.md && test -s app/content/memory.md \
    || { echo "Copy persona.md and memory.md into app/content/ before building." >&2; exit 1; } \
    && python -c "from zoneinfo import ZoneInfo; ZoneInfo('Asia/Kolkata')"
ENV PATH=/opt/venv/bin:$PATH \
    PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    HF_HOME=/opt/models \
    HF_HUB_OFFLINE=1 \
    API_HOST=0.0.0.0 \
    DATABASE_PATH=/data/calls.sqlite
USER call
EXPOSE 8080
CMD ["python", "-m", "app.server"]
