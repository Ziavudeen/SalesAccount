from fastapi import APIRouter, Request, Response

from backend.routers import json_reply, tx
from backend.schemas import (
    ContactDeleteImpact,
    ContactDetail,
    ContactIn,
    ContactOut,
    ContactPatch,
    ContactSaved,
    TimelineEntry,
)
from backend.services import contacts as service
from backend.services import timeline

router = APIRouter(prefix="/contacts", tags=["contacts"])


@router.get("", response_model=list[ContactOut])
def list_contacts(request: Request):
    with tx(request) as conn:
        return json_reply(service.list_contacts(conn))


@router.post("", response_model=ContactDetail, status_code=201)
def add_contact(body: ContactIn, request: Request):
    with tx(request) as conn:
        return service.create_contact(conn, body.model_dump())


@router.get("/{contact_id}", response_model=ContactDetail)
def read_contact(contact_id: int, request: Request):
    with tx(request) as conn:
        return service.get_contact(conn, contact_id)


@router.patch("/{contact_id}", response_model=ContactSaved)
def change_contact(contact_id: int, body: ContactPatch, request: Request):
    with tx(request) as conn:
        return service.update_contact(conn, contact_id, body.changes())


@router.get("/{contact_id}/delete-impact", response_model=ContactDeleteImpact)
def contact_delete_impact(contact_id: int, request: Request):
    with tx(request) as conn:
        return service.delete_impact(conn, contact_id)


@router.delete("/{contact_id}", status_code=204)
def delete_contact(contact_id: int, request: Request):
    with tx(request) as conn:
        service.delete_contact(conn, contact_id)
    return Response(status_code=204)


@router.get("/{contact_id}/timeline", response_model=list[TimelineEntry])
def contact_timeline(contact_id: int, request: Request):
    with tx(request) as conn:
        return json_reply(timeline.contact_timeline(conn, contact_id))
