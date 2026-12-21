import json

from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

from urllib.request import urlopen


BASE_URL = "http://127.0.0.1:8000"

IST = ZoneInfo("Asia/Kolkata")

TODAY = datetime.now(IST).date().isoformat()

TOMORROW = (
    datetime.now(IST).date()
    + timedelta(days=1)
).isoformat()


TESTS = [
    (
        "Backend Health",
        "/api/health"
    ),
    (
        "Module Registry",
        "/api/modules"
    ),
    (
        "Restaurant Catalogue",
        "/api/restaurants?campus_id=1"
    ),
    (
        "Restaurant Menu",
        "/api/restaurants/1/menu"
    ),
    (
        "SyncScan",
        "/api/sync-scan/timetable/6"
    ),
    (
        "SyncPulse",
        "/api/sync-pulse/recommendations"
        "?student_id=6"
        "&restaurant_id=1"
        f"&delivery_date={TOMORROW}"
        "&preferred_time=12:40"
    ),
    (
        "SyncCircles",
        "/api/sync-circles/active?campus_id=1"
    ),
    (
        "SyncPass Plans",
        "/api/sync-pass/plans?campus_id=1"
    ),
    (
        "SyncPass Subscriptions",
        "/api/sync-pass/subscriptions/6"
    ),
    (
        "SyncCredits",
        "/api/sync-credits/wallet/6"
    ),
    (
        "SyncBudget Analysis",
        "/api/sync-budget/analysis?student_id=6"
    ),
    (
        "SyncBudget Settings",
        "/api/sync-budget/settings/6"
    ),
    (
        "SyncPredict",
        "/api/sync-predict/forecast"
        "?campus_id=1"
        f"&forecast_date={TOMORROW}"
    ),
    (
        "SyncFocus",
        "/api/sync-focus/plan/6"
    ),
    (
        "MicroMarkets",
        "/api/micro-markets/analytics"
        "?campus_id=1&days=30"
    )
]


def get_json(path):

    with urlopen(
        BASE_URL + path,
        timeout=60
    ) as response:

        return json.loads(
            response.read().decode("utf-8")
        )


def run_tests():

    passed = 0
    failed = 0

    print("\nCampusSync Backend Smoke Tests")
    print("=" * 55)

    for name, path in TESTS:

        try:

            data = get_json(path)

            if not isinstance(data, dict):

                raise ValueError(
                    "Expected JSON object"
                )

            print(f"PASS | {name}")

            passed += 1

        except Exception as error:

            print(
                f"FAIL | {name} | {error}"
            )

            failed += 1

    # Test SyncSmart using an actual feasible slot

    try:

        pulse = get_json(
            "/api/sync-pulse/recommendations"
            "?student_id=6"
            "&restaurant_id=1"
            f"&delivery_date={TOMORROW}"
            "&preferred_time=12:40"
        )

        best_slot = pulse.get("best_slot")

        if not best_slot:

            raise ValueError(
                "No feasible delivery slot"
            )

        slot_id = best_slot["slot_id"]

        data = get_json(
            "/api/sync-smart/compare"
            "?student_id=6"
            "&restaurant_id=1"
            "&menu_item_id=1"
            f"&delivery_slot_id={slot_id}"
            "&quantity=1"
        )

        if not data.get("options"):

            raise ValueError(
                "No comparison options returned"
            )

        print("PASS | SyncSmart")

        passed += 1

    except Exception as error:

        print(
            f"FAIL | SyncSmart | {error}"
        )

        failed += 1

    print("=" * 55)

    print(f"Passed: {passed}")
    print(f"Failed: {failed}")
    print(f"Total:  {passed + failed}")

    if failed:

        raise SystemExit(1)


if __name__ == "__main__":

    run_tests()