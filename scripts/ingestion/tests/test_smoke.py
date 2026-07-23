import sys
import unittest
from pathlib import Path

PACKAGE_ROOT = Path(__file__).resolve().parents[1] / "src"
sys.path.insert(0, str(PACKAGE_ROOT))

from berkeley_rental_ingestion import PACKAGE_STATUS


class IngestionFoundationTest(unittest.TestCase):
    def test_package_is_importable(self):
        self.assertEqual(PACKAGE_STATUS, "foundation-ready")


if __name__ == "__main__":
    unittest.main()
