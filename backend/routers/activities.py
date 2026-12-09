"""Activities. There is deliberately no route for stage-change entries: nobody
can add, change or delete one (ACT-8)."""

from fastapi import APIRouter, Request, Response

from backend.routers import tx
from backend.schemas import ActivityEntry, ActivityIn, ActivityPatch
from backend.services import activities as service

router = APIRouter(prefix="/activities", tags=["activities"])


@router.post("", response_model=ActivityEntry, status_code=201)
def log_activity(body: ActivityIn, request: Request):
    with tx(request) as conn:
        return service.create_activity(conn, body.model_dump())


@router.patch("/{activity_id}", response_model=ActivityEntry)
def change_activity(activity_id: int, body: ActivityPatch, request: Request):
    with tx(request) as conn:
        return service.update_activity(conn, activity_id, body.changes())


@router.delete("/{activity_id}", status_code=204)
def delete_activity(activity_id: int, request: Request):
    with tx(request) as conn:
        service.delete_activity(conn, activity_id)
    return Response(status_code=204)
