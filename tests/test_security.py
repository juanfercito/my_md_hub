import unittest

from core.security import is_allowed_request


class RequestGuardTest(unittest.TestCase):
    def test_own_window_is_accepted(self):
        self.assertTrue(is_allowed_request("/eel", "localhost:5000", "http://localhost:5000"))
        self.assertTrue(is_allowed_request("/index.html", "localhost:5000", ""))

    def test_foreign_requests_are_rejected(self):
        cases = [
            ("/eel", "localhost:5000", "http://sitio-ajeno.example"),
            ("/eel", "localhost:5000", "http://localhost:9999"),
            ("/eel", "localhost:5000", ""),
            ("/eel", "localhost:5000", "null"),
            ("/eel", "sitio-ajeno.example:5000", "http://sitio-ajeno.example:5000"),
            ("/index.html", "sitio-ajeno.example:5000", ""),
        ]
        for case in cases:
            with self.subTest(case=case):
                self.assertFalse(is_allowed_request(*case))


if __name__ == "__main__":
    unittest.main()
