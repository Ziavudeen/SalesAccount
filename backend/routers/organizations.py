from fastapi import APIRouter, Request, Response

from backend.routers import json_reply, tx
from backend.schemas import (
    OrganizationDeleteImpact,
    OrganizationDetail,
    OrganizationIn,
    OrganizationListItem,
    OrganizationPatch,
)
from backend.services import organizations as service

router = APIRouter(prefix="/organizations", tags=["organizations"])


@router.get("", response_model=list[OrganizationListItem])
def list_organizations(request: Request):
    with tx(request) as conn:
        return json_reply(service.list_organizations(conn))


@router.post("", response_model=OrganizationDetail, status_code=201)
def add_organization(body: OrganizationIn, request: Request):
    with tx(request) as conn:
        return service.create_organization(conn, body.model_dump())


@router.get("/{organization_id}", response_model=OrganizationDetail)
def read_organization(organization_id: int, request: Request):
    with tx(request) as conn:
        return service.get_organization(conn, organization_id)


@router.patch("/{organization_id}", response_model=OrganizationDetail)
def change_organization(organization_id: int, body: OrganizationPatch, request: Request):
    with tx(request) as conn:
        return service.update_organization(conn, organization_id, body.changes())


@router.get("/{organization_id}/delete-impact", response_model=OrganizationDeleteImpact)
def organization_delete_impact(organization_id: int, request: Request):
    with tx(request) as conn:
        return service.delete_impact(conn, organization_id)


@router.delete("/{organization_id}", status_code=204)
def delete_organization(organization_id: int, request: Request):
    with tx(request) as conn:
        service.delete_organization(conn, organization_id)
    return Response(status_code=204)
