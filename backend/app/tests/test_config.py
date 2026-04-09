import os
from pathlib import Path


TEST_DB_PATH = Path(__file__).resolve().parents[2] / "test_suite.db"
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB_PATH}"
os.environ["SEED_ON_START"] = "true"

if TEST_DB_PATH.exists():
    TEST_DB_PATH.unlink()
