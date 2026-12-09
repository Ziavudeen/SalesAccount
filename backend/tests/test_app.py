from fastapi.testclient import TestClient

from backend.main import create_app


def test_app_starts_and_unknown_api_path_is_json_404():
    with TestClient(create_app()) as client:
        reply = client.get("/api/no-such-thing")
    assert reply.status_code == 404
    assert reply.headers["content-type"].startswith("application/json")
    assert "detail" in reply.json()


def test_large_replies_match_their_reply_models(sample_client):
    """Lists, timelines, the board and the dashboard are serialized directly for
    speed, so check each one against its reply model here."""
    from pydantic import TypeAdapter

    from backend import schemas

    deal_id = sample_client.get("/api/deals").json()[0]["id"]
    contact_id = sample_client.get("/api/contacts").json()[0]["id"]
    replies = {
        "/api/organizations": list[schemas.OrganizationListItem],
        "/api/contacts": list[schemas.ContactOut],
        "/api/deals": list[schemas.DealOut],
        f"/api/deals/{deal_id}/timeline": list[schemas.TimelineEntry],
        f"/api/contacts/{contact_id}/timeline": list[schemas.TimelineEntry],
        "/api/pipeline": schemas.Board,
        "/api/dashboard": schemas.Dashboard,
    }
    for path, model in replies.items():
        reply = sample_client.get(path)
        assert reply.headers["content-type"] == "application/json"
        adapter = TypeAdapter(model)
        parsed = adapter.validate_json(reply.content)
        # Nothing extra: the reply is exactly what the model would produce.
        assert adapter.dump_python(parsed, mode="json") == reply.json(), path
