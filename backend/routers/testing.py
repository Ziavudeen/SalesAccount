"""`POST /api/test/reset`, mounted only when ACCOUNTABLE_TEST_MODE=1.

Named `testing.py` so pytest never collects it."""

from typing import Literal

from fastapi import APIRouter, Request

from backend import seed
from backend.schemas import Request as RequestBody

router = APIRouter(prefix="/test", tags=["test"])


class ResetIn(RequestBody):
    size: Literal["sample", "large"] = "sample"


@router.post("/reset")
def reset(body: ResetIn, request: Request):
    counts = seed.reset(request.app.state.engine, body.size)
    return {"size": body.size, "counts": counts}
