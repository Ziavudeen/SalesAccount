from fastapi import APIRouter, Request

from backend.routers import json_reply, tx
from backend.schemas import Dashboard
from backend.services import dashboard as service

router = APIRouter(tags=["dashboard"])


@router.get("/dashboard", response_model=Dashboard)
def read_dashboard(request: Request):
    """DSH-9: worked out from the database each time it's asked for."""
    with tx(request) as conn:
        return json_reply(service.get_dashboard(conn))
