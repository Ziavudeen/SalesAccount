from fastapi import APIRouter, Request, Response

from backend.routers import json_reply, tx
from backend.schemas import DealDeleteImpact, DealIn, DealOut, DealPatch, TimelineEntry
from backend.services import deals as service
from backend.services import timeline

router = APIRouter(prefix="/deals", tags=["deals"])


@router.get("", response_model=list[DealOut])
def list_deals(request: Request):
    with tx(request) as conn:
        return json_reply(service.list_deals(conn))


@router.post("", response_model=DealOut, status_code=201)
def add_deal(body: DealIn, request: Request):
    with tx(request) as conn:
        return service.create_deal(conn, body.model_dump())


@router.get("/{deal_id}", response_model=DealOut)
def read_deal(deal_id: int, request: Request):
    with tx(request) as conn:
        return service.get_deal(conn, deal_id)


@router.patch("/{deal_id}", response_model=DealOut)
def change_deal(deal_id: int, body: DealPatch, request: Request):
    with tx(request) as conn:
        return service.update_deal(conn, deal_id, body.changes())


@router.get("/{deal_id}/delete-impact", response_model=DealDeleteImpact)
def deal_delete_impact(deal_id: int, request: Request):
    with tx(request) as conn:
        return service.delete_impact(conn, deal_id)


@router.delete("/{deal_id}", status_code=204)
def delete_deal(deal_id: int, request: Request):
    with tx(request) as conn:
        service.delete_deal(conn, deal_id)
    return Response(status_code=204)


@router.get("/{deal_id}/timeline", response_model=list[TimelineEntry])
def deal_timeline(deal_id: int, request: Request):
    with tx(request) as conn:
        return json_reply(timeline.deal_timeline(conn, deal_id))
