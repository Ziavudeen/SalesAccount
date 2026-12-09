from fastapi import APIRouter, Request

from backend.routers import json_reply, tx
from backend.schemas import Board, DealMove, DealOut
from backend.services import pipeline as service

router = APIRouter(tags=["pipeline"])


@router.get("/pipeline", response_model=Board)
def read_board(request: Request):
    with tx(request) as conn:
        return json_reply(service.get_board(conn))


@router.post("/deals/{deal_id}/move", response_model=DealOut)
def move_card(deal_id: int, body: DealMove, request: Request):
    with tx(request) as conn:
        return service.move_deal(conn, deal_id, body.stage, body.above_id, body.below_id)
