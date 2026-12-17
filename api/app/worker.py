"""Picks up the call: hears (Deepgram through LiveKit), thinks (app.brain), speaks (Cartesia).

No audio or words are stored or logged.

The turn settings come from measured tests: final transcripts are held until the turn is over,
0.35 s of silence ends speech, and the reply is prepared while the commit delay runs (with 0.75 s,
3 of 24 sentences with a pause in them were split; with 0.9 s, none).
"""

import asyncio
import json
import logging
from collections.abc import AsyncIterator
from typing import Any

from livekit.agents import (
    Agent,
    AgentServer,
    AgentSession,
    JobContext,
    JobProcess,
    inference,
    llm,
)
from livekit.agents.cli import run_app
from livekit.agents.types import FlushSentinel
from livekit.agents.voice import room_io
from livekit.plugins import cartesia, noise_cancellation, silero

from app.brain.models import CLAUDE_MODEL, Models
from app.brain.prompts import PERSONA
from app.brain.reply import Notes, speak
from app.config import ConfigError, Settings, load_settings
from app.database import Database
from app.limits import CallLimits
from app.log_filter import keep_words_out_of_logs
from app.speech_names import stream_for_voice
from app.turn_holding import WholeTurnSTT
from app.voices import VOICES, known_voice

log = logging.getLogger("portfolio.call")

HELLO = (
    "Hello? Yeah, hi. So, this is the AI version of me, Shikher. "
    "Same voice, better sleep schedule. Who's this?"
)
TIME_NEARLY_UP = "Okay, I have to go in a bit. Anything else, ask it now."
TIME_UP = "That's my time. The mail button is right there, the real me reads it. Bye."
LOST_YOU = "Sorry, I lost you for a second. Say that again?"

CALL_SECONDS = 300
WARN_AFTER_SECONDS = 255
SILENCE_ENDS_SPEECH_SECONDS = 0.35

HEARING_MODEL = "deepgram/nova-3"
# Names the hearing model gets wrong unless it is told to expect them.
KEY_TERMS = [
    "Shikher",
    "Shikhar",
    "Signal",
    "storeOS",
    "Samora",
    "Auric",
    "Tealbox",
    "Corridor",
    "Dowel",
    "Bhavya",
    "HackOn",
    "Uttam",
    "Tushar",
    "Rewa",
    "Anuv Jain",
    "Ravenclaw",
]
VOICE_MODEL = "sonic-3.6"
VOICE_SAMPLE_RATE = 24000

# The timings LiveKit measures for each turn, in seconds.
TIMINGS = ("end_of_turn_delay", "llm_node_ttft", "tts_node_ttfb", "e2e_latency")


class ClaudeLabel(llm.LLM):
    """Tells LiveKit there is a model. PhoneAgent.llm_node does the talking to it."""

    @property
    def model(self) -> str:
        return CLAUDE_MODEL

    @property
    def provider(self) -> str:
        return "anthropic"

    def chat(self, **_: Any) -> llm.LLMStream:
        raise NotImplementedError


class PhoneAgent(Agent):
    def __init__(self, models: Models) -> None:
        super().__init__(instructions=PERSONA)
        self._models = models
        self.notes: Notes = {}

    async def llm_node(
        self, chat_ctx: llm.ChatContext, tools: Any, model_settings: Any
    ) -> AsyncIterator[str | FlushSentinel]:
        notes: Notes = {}
        self.notes = notes
        try:
            first = True
            async for text in speak(self._models, _spoken_turns(chat_ctx), notes):
                yield text
                if first and _more_is_coming(notes):
                    # Say the opening sentence now, don't wait for the rest.
                    yield FlushSentinel()
                first = False
        except Exception as error:
            # Only the kind of error: its message could hold the caller's words.
            log.error("brain failed: %s", type(error).__name__)
            yield LOST_YOU

    async def tts_node(self, text: Any, model_settings: Any) -> AsyncIterator[Any]:
        async for frame in Agent.default.tts_node(self, stream_for_voice(text), model_settings):
            yield frame


def _spoken_turns(chat_ctx: llm.ChatContext) -> list[tuple[str, str]]:
    return [
        (item.role, item.text_content or "")
        for item in chat_ctx.items
        if item.type == "message" and item.role in ("user", "assistant")
    ]


def _more_is_coming(notes: Notes) -> bool:
    return bool(notes.get("first_ms")) and "rest_ms" not in notes


def prewarm(process: JobProcess) -> None:
    """Runs in each child process before it gets a call, so answering is quick."""
    keep_words_out_of_logs()
    process.userdata["vad"] = silero.VAD.load(min_silence_duration=SILENCE_ENDS_SPEECH_SECONDS)


async def answer_call(ctx: JobContext) -> None:
    settings = load_settings("agent")
    limits = CallLimits(Database(settings.database_path), settings)
    if not limits.is_open(ctx.room.name):
        log.info("call refused: room was not handed out, or has ended")
        await ctx.delete_room()
        return

    async def free_place(*_: Any) -> None:
        limits.end_call(ctx.room.name)

    ctx.add_shutdown_callback(free_place)
    ears = _hearing(settings)
    session = AgentSession(
        llm=ClaudeLabel(),
        vad=ctx.proc.userdata["vad"],
        user_away_timeout=None,
        stt=ears,
        tts=_voice(settings, ctx.job.metadata),
        turn_handling=turn_handling(settings.commit_delay_seconds),
    )
    models = Models.from_settings(settings)
    agent = PhoneAgent(models)

    async def close_models(*_: Any) -> None:
        await models.aclose()

    ctx.add_shutdown_callback(close_models)
    _share_timings(ctx, session, agent)
    session.on(
        "user_state_changed", lambda event: ears.caller_speaking(event.new_state == "speaking")
    )
    session.on("close", lambda event: ctx.shutdown(reason="call ended"))

    # Background voice cancellation keeps the caller and removes other people talking nearby (a TV,
    # a room of friends) before the speech detector and the transcriber hear them.
    hearing = room_io.RoomOptions(
        audio_input=room_io.AudioInputOptions(noise_cancellation=noise_cancellation.BVC())
    )
    await session.start(agent, room=ctx.room, record=False, room_options=hearing)
    await ctx.wait_for_participant()
    session.say(HELLO)
    _end_on_time(ctx, session)


def _hearing(settings: Settings) -> WholeTurnSTT:
    return WholeTurnSTT(
        inference.STT(
            HEARING_MODEL,
            language="en",
            api_key=settings.livekit_api_key,
            api_secret=settings.livekit_api_secret,
            # mip_opt_out: Deepgram may not keep the audio to train on.
            extra_kwargs={"keyterm": KEY_TERMS, "endpointing": 100, "mip_opt_out": True},
        )
    )


def _voice(settings: Settings, metadata: str) -> cartesia.TTS:
    name = known_voice(json.loads(metadata or "{}").get("voice"))
    return cartesia.TTS(
        api_key=settings.cartesia_api_key,
        model=VOICE_MODEL,
        voice=VOICES[name],
        language="en",
        sample_rate=VOICE_SAMPLE_RATE,
    )


def turn_handling(commit_delay_seconds: float) -> dict[str, Any]:
    return {
        "turn_detection": "vad",
        "endpointing": {"mode": "fixed", "min_delay": commit_delay_seconds, "max_delay": 2.5},
        "interruption": {
            "enabled": True,
            "min_duration": 0.5,
            "min_words": 0,
            "resume_false_interruption": True,
            "false_interruption_timeout": 1.2,
        },
        "preemptive_generation": {"enabled": True, "preemptive_tts": True},
    }


def _share_timings(ctx: JobContext, session: AgentSession, agent: PhoneAgent) -> None:
    """Log how long each answer took, and send it to the page, which shows it."""
    sending: set[asyncio.Task[None]] = set()

    def on_item(event: Any) -> None:
        if getattr(event.item, "role", "") != "assistant":
            return
        timings = _timings_ms(getattr(event.item, "metrics", None) or {})
        timings.update(agent.notes)
        log.info("turn %s", timings)
        if timings.get("first_ms"):
            send = ctx.room.local_participant.publish_data(
                json.dumps(timings), topic="timing", reliable=True
            )
            # asyncio forgets a task nobody holds, so hold it until it is done.
            task = asyncio.ensure_future(send)
            sending.add(task)
            task.add_done_callback(sending.discard)

    session.on("conversation_item_added", on_item)


def _timings_ms(metrics: dict[str, Any]) -> dict[str, Any]:
    return {
        name: round(float(metrics[name]) * 1000)
        for name in TIMINGS
        if isinstance(metrics.get(name), (int, float))
    }


def _end_on_time(ctx: JobContext, session: AgentSession) -> None:
    async def clock() -> None:
        await asyncio.sleep(WARN_AFTER_SECONDS)
        await session.say(TIME_NEARLY_UP, add_to_chat_ctx=True)
        await asyncio.sleep(CALL_SECONDS - WARN_AFTER_SECONDS)
        await session.say(TIME_UP)
        await ctx.delete_room()

    task = asyncio.create_task(clock())

    async def stop(*_: Any) -> None:
        task.cancel()

    ctx.add_shutdown_callback(stop)


def create_server(settings: Settings) -> AgentServer:
    server = AgentServer(
        num_idle_processes=1,
        setup_fnc=prewarm,
        ws_url=settings.livekit_url,
        api_key=settings.livekit_api_key,
        api_secret=settings.livekit_api_secret,
        port=settings.agent_health_port,
    )
    server.rtc_session(answer_call, agent_name=settings.agent_name)
    return server


def main() -> None:
    try:
        settings = load_settings("agent")
    except ConfigError as error:
        raise SystemExit(f"Settings: {error}") from None
    run_app(create_server(settings))


if __name__ == "__main__":
    main()
