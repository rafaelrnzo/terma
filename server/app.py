"""TERMA API: device telemetry ingest (MQTT + HTTP) and a live stream (SSE)."""
import asyncio
import hmac
import json
import logging
import os
import re
from contextlib import asynccontextmanager
from datetime import date
from typing import Literal

import aiomqtt
import asyncpg
from fastapi import FastAPI, Header, HTTPException, Path, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import AwareDatetime, BaseModel, ConfigDict, Field

logging.basicConfig(level=logging.INFO)
log = logging.getLogger("terma")
ENV = os.environ
ID = r"^[A-Za-z0-9_-]{1,64}$"
TOPIC = "terma/+/+/telemetry"  # terma/{lokasi_kode}/{device_id}/telemetry


class Telemetry(BaseModel):
    model_config = ConfigDict(extra="allow")  # other metrics (heartRate, visits, battery...) kept in payload
    ts: AwareDatetime
    kind: Literal["station", "water", "band", "gateway"]
    zona: str | None = Field(None, pattern=ID)
    wbgt: float | None = Field(None, ge=0, le=60)  # ISBB as computed by the station
    air: float | None = Field(None, ge=-10, le=70)
    humidity: float | None = Field(None, ge=0, le=100)


def parse_topic(topic: str) -> tuple[str, str]:
    parts = topic.split("/")
    if len(parts) != 4 or parts[0] != "terma" or parts[3] != "telemetry" \
            or not all(re.match(ID, p) for p in parts[1:3]):
        raise ValueError(f"bad topic: {topic}")
    return parts[1], parts[2]


# ponytail: in-process fan-out, needs a single uvicorn worker; Postgres LISTEN/NOTIFY if you scale out.
subscribers: set[asyncio.Queue] = set()


def publish(event: dict) -> None:
    for q in list(subscribers):
        try:
            q.put_nowait(event)
        except asyncio.QueueFull:
            subscribers.discard(q)  # slow client; its stream ends on next tick


async def store(pool, lokasi: str, device: str, t: Telemetry, source: str) -> bool:
    async with pool.acquire() as con, con.transaction():
        row_id = await con.fetchval(
            "INSERT INTO telemetri (device_id, lokasi_kode, kind, waktu, payload, source)"
            " VALUES ($1, $2, $3, $4, $5::jsonb, $6) ON CONFLICT DO NOTHING RETURNING id",
            device, lokasi, t.kind, t.ts, t.model_dump_json(), source)
        if row_id is None:
            return False  # resent packet
        if t.kind == "station" and t.wbgt is not None and t.zona:
            # ponytail: unknown zona/lokasi -> raw row only, nothing in pengukuran_wbgt
            await con.execute(
                "INSERT INTO pengukuran_wbgt (zona_id, waktu_ukur, suhu_kering, kelembapan, isbb,"
                " id_alat, pencatat, kualitas, source, origin)"
                " SELECT z.id, $1, $2, $3, $4, $5, 'TERMA Station', 'TERUKUR', $6, 'AKTUAL'"
                " FROM zona z JOIN lokasi l ON l.id = z.lokasi_id WHERE z.kode = $7 AND l.kode = $8",
                t.ts, t.air, t.humidity, t.wbgt, device, f"telemetri:{row_id}", t.zona, lokasi)
    return True


async def ingest(pool, lokasi: str, device: str, t: Telemetry, source: str) -> bool:
    stored = await store(pool, lokasi, device, t, source)
    if stored:
        publish({"lokasi": lokasi, "device_id": device, **t.model_dump(mode="json")})
    return stored


async def mqtt_loop(pool) -> None:
    while True:
        try:
            # Persistent QoS 1 session: the broker queues packets while the API restarts.
            async with aiomqtt.Client(ENV.get("MQTT_HOST", "mosquitto"), username="api",
                                      password=ENV["MQTT_PASSWORD"], identifier="terma-api",
                                      clean_session=False) as client:
                await client.subscribe(TOPIC, qos=1)
                log.info("mqtt subscribed to %s", TOPIC)
                async for msg in client.messages:
                    try:
                        lokasi, device = parse_topic(msg.topic.value)
                        await ingest(pool, lokasi, device, Telemetry.model_validate_json(msg.payload), "mqtt")
                    except ValueError as e:  # includes pydantic ValidationError
                        log.warning("rejected %s: %s", msg.topic.value, e)
                    except Exception:
                        # ponytail: packet is already acked, so a DB outage drops it; buffer on the gateway if that matters
                        log.exception("store failed for %s", msg.topic.value)
        except aiomqtt.MqttError as e:
            log.warning("mqtt: %s; retrying in 3s", e)
            await asyncio.sleep(3)


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.pool = await asyncpg.create_pool(ENV["DATABASE_URL"], min_size=1, max_size=5)
    task = asyncio.create_task(mqtt_loop(app.state.pool))
    yield
    task.cancel()
    await app.state.pool.close()


app = FastAPI(title="TERMA API", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=ENV.get("CORS_ORIGINS", "").split(","),
                   allow_methods=["GET", "POST"], allow_headers=["Authorization", "Content-Type"])


def require(token: str | None, key: str) -> None:
    if not token or not hmac.compare_digest(token.encode(), ENV[key].encode()):
        raise HTTPException(401, "invalid token")


def bearer(authorization: str | None) -> str | None:
    return authorization.removeprefix("Bearer ") if authorization else None


@app.get("/health")
async def health(request: Request):
    return {"ok": await request.app.state.pool.fetchval("SELECT 1") == 1}


@app.post("/ingest/{lokasi}/{device}")
async def ingest_http(request: Request, t: Telemetry, lokasi: str = Path(pattern=ID),
                      device: str = Path(pattern=ID), authorization: str | None = Header(None)):
    """HTTP fallback for gateways that cannot speak MQTT."""
    # ponytail: one shared ingest token; per-device tokens when more than one gateway exists
    require(bearer(authorization), "INGEST_TOKEN")
    return {"stored": await ingest(request.app.state.pool, lokasi, device, t, "http")}


@app.get("/telemetri/latest")
async def latest(request: Request, authorization: str | None = Header(None)):
    require(bearer(authorization), "READ_TOKEN")
    rows = await request.app.state.pool.fetch(
        "SELECT DISTINCT ON (device_id) device_id, lokasi_kode, payload FROM telemetri"
        " WHERE waktu > now() - interval '1 day' ORDER BY device_id, waktu DESC")
    return [{"lokasi": r["lokasi_kode"], "device_id": r["device_id"], **json.loads(r["payload"])} for r in rows]


@app.get("/telemetri")
async def by_day(request: Request, tanggal: date, kind: Literal["station", "water", "band", "gateway"],
                 authorization: str | None = Header(None)):
    """All packets of one kind on one Asia/Jakarta calendar day, oldest first."""
    require(bearer(authorization), "READ_TOKEN")
    rows = await request.app.state.pool.fetch(
        "SELECT device_id, lokasi_kode, payload FROM telemetri"
        " WHERE kind = $1 AND (waktu AT TIME ZONE 'Asia/Jakarta')::date = $2"
        " ORDER BY waktu LIMIT 20000",  # ponytail: hard cap; paginate if one day outgrows it
        kind, tanggal)
    return [{"lokasi": r["lokasi_kode"], "device_id": r["device_id"], **json.loads(r["payload"])} for r in rows]


@app.get("/stream")
async def stream(token: str | None = Query(None)):
    # EventSource cannot send headers, so the read token comes in the query string.
    require(token, "READ_TOKEN")
    q: asyncio.Queue = asyncio.Queue(maxsize=100)
    subscribers.add(q)

    async def events():
        try:
            while q in subscribers:
                try:
                    yield f"data: {json.dumps(await asyncio.wait_for(q.get(), 15))}\n\n"
                except asyncio.TimeoutError:
                    yield ": keepalive\n\n"
        finally:
            subscribers.discard(q)

    return StreamingResponse(events(), media_type="text/event-stream",
                             headers={"Cache-Control": "no-cache"})
