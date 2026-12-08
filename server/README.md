# TERMA server (VPS)

FastAPI + PostgreSQL 16 + Mosquitto + Caddy, sized for 1 vCPU / 2 GB. The frontend stays on Vercel.

```
device ──wss://MQTT_HOST──► Caddy ─► Mosquitto ─► API ─► Postgres
gateway ─https://API_HOST/ingest/...─► Caddy ─► API ─┘
browser ─https://API_HOST/stream (SSE)─► Caddy ─► API
```

## Deploy

1. Point DNS A records for `API_HOST` and `MQTT_HOST` at the VPS. Open ports 80 and 443 only.
2. Add swap (once): `sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile && echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab`
3. Install Docker, clone the repo, then in `server/`:

```bash
cp .env.example .env        # fill in hosts, CORS origin, and four `openssl rand -hex 24` secrets
set -a; . ./.env; set +a
touch mosquitto/passwd
docker compose run --rm --no-deps mosquitto mosquitto_passwd -b /mosquitto/config/passwd api "$MQTT_PASSWORD"
docker compose up -d --build
curl https://$API_HOST/health
```

The schema (`../db/schema.sql`, `../db/002_telemetri.sql`) loads only on the first start, into an empty volume.

## Add a device

The username is the device ID. The ACL lets it publish only to `terma/<lokasi>/<device_id>/telemetry`.

```bash
docker compose exec mosquitto mosquitto_passwd -b /mosquitto/config/passwd station-01 '<password>'
docker compose kill -s HUP mosquitto
```

## Packet format

JSON, QoS 1, to `terma/<lokasi_kode>/<device_id>/telemetry` (or `POST /ingest/<lokasi_kode>/<device_id>` with `Authorization: Bearer $INGEST_TOKEN`):

```json
{"ts": "2026-11-07T12:00:00+07:00", "kind": "station", "zona": "COR_B", "wbgt": 29.4, "air": 33.7, "humidity": 64}
```

Band: `{"ts": "...", "kind": "band", "heartRate": 96, "skinTemperature": 34.6, "quality": "VALID"}`
Water point: `{"ts": "...", "kind": "water", "pekerja": "W01"}`, where the gateway resolves the RFID card to the worker code.

- `ts` (with timezone) and `kind` (`station|water|band|gateway`) are required. Other fields are stored as they are.
- A resent packet with the same `device_id` and `ts` is ignored.
- A station packet whose `zona` and `lokasi` exist in the DB is also written to `pengukuran_wbgt` as `TERUKUR` / `AKTUAL`.

## Read

- `GET /telemetri/latest` with `Authorization: Bearer $READ_TOKEN`: the latest packet per device from the last 24 hours.
- `GET /telemetri?tanggal=YYYY-MM-DD&kind=band` (same header): every packet of that kind on one Asia/Jakarta day.
- `GET /stream?token=$READ_TOKEN`: Server-Sent Events, one `data:` line per new packet.

`READ_TOKEN` is a stopgap, not a login. Band packets are worker health data, so add real auth before real workers wear them.

## Backup

```bash
docker compose exec -T db pg_dump -U terma terma | gzip > terma-$(date +%F).sql.gz
```

Run it from cron and copy the file off the VPS.

## Test

```bash
docker compose run --rm --no-deps api python test_app.py
```
