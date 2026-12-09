from fastapi import APIRouter, Request

from backend.routers import tx
from backend.schemas import SettingsIn, SettingsOut
from backend.services import settings as service

router = APIRouter(prefix="/settings", tags=["settings"])


@router.get("", response_model=SettingsOut)
def read_settings(request: Request):
    with tx(request) as conn:
        return {"monthly_target": service.get_target(conn)}


@router.put("", response_model=SettingsOut)
def change_settings(body: SettingsIn, request: Request):
    with tx(request) as conn:
        return {"monthly_target": service.set_target(conn, body.monthly_target)}
