-- Raw device telemetry (station / water point / band / gateway), one row per packet.
-- Station packets that name a known zona are also copied into pengukuran_wbgt.
-- Idempotent: a resent packet (same device + timestamp) is ignored.
CREATE TABLE telemetri (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    device_id   TEXT        NOT NULL,
    lokasi_kode TEXT        NOT NULL,
    kind        TEXT        NOT NULL,
    waktu       TIMESTAMPTZ NOT NULL,              -- device/gateway clock
    payload     JSONB       NOT NULL,
    source      TEXT        NOT NULL,              -- 'mqtt' | 'http'
    record_time TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (device_id, waktu)
);
CREATE INDEX idx_telemetri_waktu ON telemetri USING BRIN (waktu);
