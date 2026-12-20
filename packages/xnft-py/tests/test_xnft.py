import unittest
from lping_xnft import XNFT_PROGRAM_ID, LP_ZAP_PROGRAM_ID, is_valid_pubkey, validate_manifest


class TestXnft(unittest.TestCase):
    def test_valid_coral_strict(self):
        res = validate_manifest({
            "name": "LPING JUP",
            "version": "1.0.0",
            "description": "Swap and lock forever on Orca",
            "website": "https://jup.lping.fun",
            "contact": "stacc@lping.fun",
            "kind": "app",
            "tag": "defi",
            "storage": "arweave",
            "icon": {"md": "https://jup.lping.fun/favicon.svg"},
            "entrypoints": {"default": {"web": "https://jup.lping.fun"}},
            "programIds": [XNFT_PROGRAM_ID, LP_ZAP_PROGRAM_ID],
        })
        self.assertTrue(res["ok"])
        self.assertTrue(res["coral_strict_ok"])

    def test_rejects_bad_manifest(self):
        res = validate_manifest({
            "name": "Bad",
            "version": "x",
            "description": "short",
            "website": "ftp://bad",
            "contact": "",
            "kind": "app",
            "storage": "https",
            "icon": {},
            "entrypoints": {"default": {"web": "javascript:alert(1)"}},
            "programIds": ["bad"],
        })
        self.assertFalse(res["ok"])
        self.assertFalse(is_valid_pubkey("bad"))
        self.assertTrue(is_valid_pubkey(XNFT_PROGRAM_ID))


if __name__ == "__main__":
    unittest.main()
