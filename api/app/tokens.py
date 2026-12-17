"""The pass a browser gets to join one room, with its microphone and nothing else."""

import json
import uuid
from datetime import timedelta

from livekit import api

from app.config import Settings

TOKEN_LIFE = timedelta(minutes=2)
EMPTY_ROOM_SECONDS = 20
DEPARTURE_SECONDS = 5
MAX_PARTICIPANTS = 3


def call_token(settings: Settings, room: str, voice: str) -> str:
    token = api.AccessToken(settings.livekit_api_key, settings.livekit_api_secret)
    token.with_identity("caller-" + uuid.uuid4().hex[:6])
    token.with_ttl(TOKEN_LIFE)
    token.with_grants(
        api.VideoGrants(
            room_join=True,
            room=room,
            can_publish=True,
            can_subscribe=True,
            can_publish_data=False,
            can_publish_sources=["microphone"],
        )
    )
    token.with_room_config(_room_config(settings.agent_name, voice))
    return token.to_jwt()


def _room_config(agent_name: str, voice: str) -> api.RoomConfiguration:
    # Naming the agent here is what makes LiveKit send the worker into the room.
    dispatch = api.RoomAgentDispatch(agent_name=agent_name, metadata=json.dumps({"voice": voice}))
    return api.RoomConfiguration(
        empty_timeout=EMPTY_ROOM_SECONDS,
        departure_timeout=DEPARTURE_SECONDS,
        max_participants=MAX_PARTICIPANTS,
        agents=[dispatch],
    )
