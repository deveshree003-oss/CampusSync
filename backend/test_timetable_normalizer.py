
import unittest

from services.timetable_normalizer import (
    normalize_timetable,
    normalize_time,
    normalize_day
)


class TestTimetableNormalizer(unittest.TestCase):

    def test_days(self):
        self.assertEqual(normalize_day("MON"), 0)
        self.assertEqual(normalize_day("Sunday"), 6)

    def test_times(self):
        self.assertEqual(
            normalize_time("1:30 PM"), "13:30:00"
        )
        self.assertEqual(
            normalize_time("10.20 AM"), "10:20:00"
        )
        self.assertEqual(
            normalize_time("12:00 AM"), "00:00:00"
        )
        self.assertEqual(
            normalize_time("12:00 PM"), "12:00:00"
        )

    def test_invalid_time(self):
        with self.assertRaises(ValueError):
            normalize_time("25:00")

    def test_duplicates(self):
        entry = {
            "day": "Monday",
            "subject": "DBMS",
            "start_time": "10:20",
            "end_time": "11:20",
            "slot_type": "lecture"
        }

        result = normalize_timetable([entry, entry])

        self.assertEqual(len(result), 1)
        self.assertEqual(result[0].slot_type, "class")

    def test_overlapping_classes(self):
        entries = [
            {
                "day": "Monday",
                "subject": "DBMS",
                "start_time": "10:00",
                "end_time": "11:00",
                "slot_type": "class"
            },
            {
                "day": "Monday",
                "subject": "CN",
                "start_time": "10:30",
                "end_time": "11:30",
                "slot_type": "class"
            }
        ]

        with self.assertRaises(ValueError):
            normalize_timetable(entries)

    def test_lab_classification(self):
        entries = [
            {
                "day": "Friday",
                "subject": "IoT Practical",
                "start_time": "1:00 PM",
                "end_time": "3:00 PM",
                "slot_type": "practical"
            }
        ]

        result = normalize_timetable(entries)

        self.assertEqual(result[0].slot_type, "lab")
        self.assertEqual(result[0].day_of_week, 4)
        self.assertEqual(
            result[0].start_time.isoformat(),
            "13:00:00"
        )


if __name__ == "__main__":
    unittest.main()
