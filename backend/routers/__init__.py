"""Thin routers: check the request, call the service, reply."""

from contextlib import AbstractContextManager

from fastapi import Request, Response
from pydantic_core import to_json
from sqlalchemy import Connection

from backend.db import transaction


def tx(request: Request) -> AbstractContextManager[Connection]:
    """One transaction for the request, committed before the reply is sent."""
    return transaction(request.app.state.engine)


def json_reply(data) -> Response:
    """A large reply (a list, the board, the dashboard) serialized straight to JSON.

    The services build these replies in the shape of their reply models, and
    `test_app.py` checks each one against its model. Skipping FastAPI's second
    pass over the data keeps them well under 100 ms with the large data set.
    """
    return Response(content=to_json(data), media_type="application/json")
