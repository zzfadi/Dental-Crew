"""Dental Crew backend tests, kept out of dental-crew/ so install does not copy them.
Run from dental-crew/:  <gateway python3.12> -s -m unittest discover -s ../dental-dev/tests -t ../dental-dev"""
import sys
from pathlib import Path

_APP = str(Path(__file__).resolve().parents[2] / "dental-crew")
if _APP not in sys.path:
    sys.path.insert(0, _APP)
