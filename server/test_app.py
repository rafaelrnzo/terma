"""Self-check for the parts that need no DB/broker. Run: python test_app.py"""
import asyncio

from pydantic import ValidationError

import app


def test_topic():
    assert app.parse_topic("terma/PROYEK1/station-01/telemetry") == ("PROYEK1", "station-01")
    for bad in ["terma/a/b", "x/a/b/telemetry", "terma/a/b/other", "terma/a b/c/telemetry", "terma/a/../telemetry"]:
        try:
            app.parse_topic(bad)
        except ValueError:
            continue
        raise AssertionError(bad)


def test_payload():
    t = app.Telemetry.model_validate_json(
        '{"ts":"2026-11-07T12:00:00+07:00","kind":"station","zona":"COR_B","wbgt":29.4,"seq":7}')
    assert t.wbgt == 29.4 and t.model_dump()["seq"] == 7
    for bad in ['{"ts":"2026-11-07T12:00:00","kind":"station"}',      # naive time
                '{"ts":"2026-11-07T12:00:00Z","kind":"toaster"}',     # unknown kind
                '{"ts":"2026-11-07T12:00:00Z","kind":"station","wbgt":99}']:  # out of range
        try:
            app.Telemetry.model_validate_json(bad)
        except ValidationError:
            continue
        raise AssertionError(bad)


def test_slow_subscriber_dropped():
    q = asyncio.Queue(maxsize=1)
    app.subscribers.add(q)
    app.publish({"n": 1})
    app.publish({"n": 2})
    assert q not in app.subscribers and q.get_nowait() == {"n": 1}


if __name__ == "__main__":
    test_topic(); test_payload(); test_slow_subscriber_dropped()
    print("ok")
