"""Errors that services raise. `main.py` turns them into 404 and 409 replies."""


class NotFound(Exception):
    """A record that doesn't exist. `what` is its kind, such as "Deal"."""

    def __init__(self, what: str):
        super().__init__(f"{what} not found.")
        self.detail = f"{what} not found."


class RuleBroken(Exception):
    """A broken rule, with a message that can be shown to the user as it is."""

    def __init__(self, code: str, detail: str):
        super().__init__(detail)
        self.code = code
        self.detail = detail
