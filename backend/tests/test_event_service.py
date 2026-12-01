import json

import pytest
import httpx
from unittest.mock import Mock, patch
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient
import uuid
from models import Event, EventTag, JourneyProgress, Pack, Tag, User
from api.auth.dependencies import get_current_user
from api.events.router import router
from api.events.schemas import EventSetupRequest, TagConfig, TagContent
from services.event_service import EventService


# Each test case gets a new test user.
@pytest.fixture
def user():
    return User(
        name="test user",
        username="testuser",
        email="testing@gmail.com",
        phone_number="0500000000",
        password="password123",
        user_hash="test-user-hash",
    )


# Default pack values, each test will overwrite it accordingly.
@pytest.fixture
def pack(user):
    return Pack(
        owner_id=user.id,
        mode="seq",
        tags_count=3,
        master_auth_hash="master",
    )


@pytest.fixture
def event(pack):
    return Event(
        pack_id=pack.id,
        status="draft",
        title="test event",
        edit_count=0,
    )


@pytest.fixture
def tag(pack):
    return Tag(
        pack_id=pack.id,
        static_hash="ZtFmeN",
        sequence_num=1,
    )


@pytest.fixture
def session():
    return Mock()


@pytest.fixture
def event_service(session, event, pack, tag):
    with patch("services.event_service.StorageService"): # Im ignoring images testing for now
        service = EventService(session=session)

    service.events = Mock(spec=["lock_event", "add_event"])
    service.packs = Mock(spec=["get_pack"])
    service.tags = Mock(spec=["get_by_pack_id"])
    service.event_tags = Mock(
        spec=["get_exisiting_event_tag", "add_event_tag", "get_all_by_event_id"]
    )
    service.journey_progress_repo = Mock(spec=["has_participants"])

    service.events.lock_event.return_value = event
    service.packs.get_pack.return_value = pack
    service.tags.get_by_pack_id.return_value = [tag]
    service.event_tags.get_exisiting_event_tag.return_value = None
    service.journey_progress_repo.has_participants.return_value = False

    return service


@pytest.mark.parametrize(
    ("draft_type", "role", "quota_available"),
    [
        ("mixed", "user", True),
        ("all_traps", "admin", False),
        ("incomplete", "user", True),
        ("mixed", "user", False),
    ],
)
def test_generate_content_endpoint(
    event_service, session, user, event, pack, tag, draft_type, role, quota_available,
):
    pack.mode = "open"
    user.role = role
    event_service.users = Mock(spec=["reserve_ai_attempt"])
    event_service.users.reserve_ai_attempt.return_value = quota_available
    quota_commits = int(role != "admin" and quota_available)
    second_tag = Tag(pack_id=pack.id, static_hash="second", sequence_num=2)
    event_service.tags.get_by_pack_id.return_value = [tag, second_tag]
    event_service.events = Mock(get_event=Mock(return_value=event), lock_event=Mock(return_value=event))
    event_service.packs.lock_pack = Mock(return_value=pack)
    existing = EventTag(
        event_id=event.id, tag_id=tag.id, tag_type="clue",
        content={"hint": "Old hint", "image": "old-image"},
    )
    saved = {tag.id: existing}
    event_service.event_tags.get_all_by_event_id.side_effect = lambda _: list(saved.values())
    event_service.event_tags.get_exisiting_event_tag.side_effect = lambda _, tag_id: saved.get(tag_id)
    event_service.event_tags.add_event_tag.side_effect = lambda config: saved.update({config.tag_id: config})
    def check_save_committed(_):
        assert session.commit.call_count == quota_commits + 1

    event_service.storage_service.delete_image.side_effect = check_save_committed

    entries = [{"slot": 1, "tag_type": "clue", "hint": "New hint"}]
    if draft_type == "all_traps":
        entries[0].update(tag_type="trap", trap="boom")
    if draft_type != "incomplete":
        entries.append({
            "slot": 2, "tag_type": "trap", "trap": "freeze",
            "freeze_seconds": 20, "hint": "Trap hint",
        })
    app = FastAPI()
    app.include_router(router)
    app.dependency_overrides[get_current_user] = lambda: user
    app.dependency_overrides[EventService] = lambda: event_service

    brief = {
        "theme": "Museum", "tone": "Playful", "difficulty": "easy",
        "expected_players": 3, "language": "EN", "include_traps": True,
        "player_types": ["family", "friends"], "hiding_places": {"2": "By the door"},
    }
    claude_response = httpx.Response(
        200,
        request=httpx.Request("POST", "https://api.anthropic.com/v1/messages"),
        json={
            "stop_reason": "tool_use",
            "content": [{"type": "tool_use", "name": "submit_generated_draft", "input": {"tags": entries}}],
        },
    )
    with TestClient(app, raise_server_exceptions=False) as client:
        with (
            patch("services.ai_service.settings.ANTHROPIC_API_KEY", "test-key"),
            patch("services.ai_service.httpx.post", return_value=claude_response) as generate,
        ):
            path = f"/events/{event.id}/generate-content"
            unconfirmed = client.post(path, json=brief)
            assert unconfirmed.status_code == 409
            assert unconfirmed.json()["detail"]["code"] == "overwrite_confirmation_required"
            generate.assert_not_called()
            event_service.users.reserve_ai_attempt.assert_not_called()
            response = client.post(path, json={**brief, "confirm_overwrite": True})
            if role == "admin":
                event_service.users.reserve_ai_attempt.assert_not_called()
            else:
                event_service.users.reserve_ai_attempt.assert_called_once()
                assert event_service.users.reserve_ai_attempt.call_args.args[0] == user.id
            if role != "admin" and not quota_available:
                assert response.status_code == 429
                assert 1 <= int(response.headers["Retry-After"]) <= 86400
                generate.assert_not_called()
                session.commit.assert_not_called()
                assert existing.content == {"hint": "Old hint", "image": "old-image"}
                return
            generate.assert_called_once()
            assert "1-255 characters" in generate.call_args.kwargs["json"]["system"]
            provider_brief = json.loads(generate.call_args.kwargs["json"]["messages"][0]["content"])["brief"]
            assert provider_brief["player_types"] == brief["player_types"]
            assert provider_brief["hiding_places"] == brief["hiding_places"]
            assert "confirm_overwrite" not in provider_brief
        readback = client.get(f"/events/{event.id}")

    assert readback.status_code == 200
    if draft_type != "incomplete":
        assert response.status_code == 200
        assert response.json() == readback.json()
        expected_content = {"hint": "New hint"}
        if draft_type == "all_traps":
            expected_content["boom"] = 1
        assert saved[tag.id].content == expected_content
        assert saved[second_tag.id].content == {"hint": "Trap hint", "freeze": 20}
        event_service.storage_service.delete_image.assert_called_once_with("old-image")
    else:
        assert response.status_code == 500
        assert existing.content == {"hint": "Old hint", "image": "old-image"}
        assert session.commit.call_count == quota_commits
        event_service.storage_service.delete_image.assert_not_called()


def test_sequential_pack_rejects_traps(
    event_service, session, pack, event, tag
):
    request = EventSetupRequest(
        tags_config=[
            TagConfig(
                tag_id=tag.id,
                tag_type="trap",
                content=TagContent(boom=1),
            )
        ]
    )

    with pytest.raises(HTTPException) as exc:
        event_service.configure_tag(
            pack, event, request, event_service.storage_service
        )

    assert exc.value.status_code == 400
    assert exc.value.detail == (
        "Only packs in 'open' mode can have trap tags configured."
    )
    event_service.event_tags.add_event_tag.assert_not_called()
    session.commit.assert_not_called()


@pytest.mark.parametrize("event_status", ["draft", "live"])
def test_edit_requires_paused_event(
    event_service, session, user, event, event_status
):
    event.status = event_status

    with pytest.raises(HTTPException) as exc:
        event_service.edit_event(
            user, event.id, EventSetupRequest(tags_config=[])
        )

    assert exc.value.status_code == 400
    assert exc.value.detail == "Edits are allowed in paused events only."
    assert event.edit_count == 0
    event_service.events.add_event.assert_not_called()
    session.commit.assert_not_called()


def test_open_event_with_players_requires_reset(
    event_service, session, user, event, pack
):
    event.status = "paused"
    pack.mode = "open"
    event_service.journey_progress_repo.has_participants.return_value = True

    with pytest.raises(HTTPException) as exc:
        event_service.edit_event(
            user, event.id, EventSetupRequest(tags_config=[])
        )

    assert exc.value.status_code == 409
    assert exc.value.detail == "Reseting open hunt event is required."
    assert event.edit_count == 0
    event_service.events.add_event.assert_not_called()
    session.commit.assert_not_called()


@pytest.mark.parametrize("edit_count", [3, 4])
def test_edit_limit_is_enforced(
    event_service, session, user, event, edit_count
):
    event.status = "paused"
    event.edit_count = edit_count

    with patch("services.event_service.settings.MAX_EDIT_LIMIT", 3):
        with pytest.raises(HTTPException) as exc:
            event_service.edit_event(
                user, event.id, EventSetupRequest(tags_config=[])
            )

    assert exc.value.status_code == 400
    assert exc.value.detail == "You have reached the maximum edit limit."
    assert event.edit_count == edit_count
    event_service.events.add_event.assert_not_called()
    session.commit.assert_not_called()


@pytest.mark.parametrize("edit_count", [0, 2])
def test_successful_edit_increments_count(
    event_service, session, user, event, tag, edit_count
):
    event.status = "paused"
    event.edit_count = edit_count
    request = EventSetupRequest(
        tags_config=[
            TagConfig(tag_id=tag.id, content=TagContent(hint="Updated hint"))
        ]
    )

    with patch("services.event_service.settings.MAX_EDIT_LIMIT", 3):
        result = event_service.edit_event(user, event.id, request)

    assert event.edit_count == edit_count + 1
    assert result == {
        "edit_count": edit_count + 1,
        "edits_remaining": 3 - (edit_count + 1),
        "max_edits": 3,
    }
    saved = event_service.event_tags.add_event_tag.call_args.args[0]
    assert saved.event_id == event.id
    assert saved.tag_id == tag.id
    assert saved.tag_type == "clue"
    assert saved.content == {"hint": "Updated hint"}
    event_service.event_tags.add_event_tag.assert_called_once()
    event_service.events.add_event.assert_called_once_with(event)
    session.commit.assert_called_once()


def test_draft_cannot_be_paused(event_service, session, event, user):
    with pytest.raises(HTTPException) as exc:
        event_service.update_event(user, event.id, {"status": "paused"})
    assert exc.value.status_code == 400
    assert event.status == "draft"
    session.commit.assert_not_called()


@pytest.mark.parametrize("operation, args", [
    ("update_event", ({"title": "Changed"},)),
    ("reset_event", ()),
    ("rebuild_event", ("CODE",)),
])
def test_non_owner_cannot_change_event(event_service, session, event, pack, user, operation, args):
    pack.owner_id = uuid.uuid4()
    with pytest.raises(HTTPException) as exc:
        getattr(event_service, operation)(user, event.id, *args)
    assert exc.value.status_code == 403
    session.commit.assert_not_called()


def test_rebuild_normalizes_and_consumes_code(event_service, session, event, user):
    event.status = "paused"
    event.edit_count = 2
    code = Mock(is_used=False)
    event_service.rebuild_code_repo = Mock()
    event_service.rebuild_code_repo.get_by_code_for_update.return_value = code
    event_service.event_tags.get_all_by_event_id.return_value = []

    result = event_service.rebuild_event(user, event.id, "  code  ")

    event_service.rebuild_code_repo.get_by_code_for_update.assert_called_once_with("CODE")
    assert (result["event_status"], result["edit_count"]) == ("draft", 0)
    assert code.is_used is True
    assert (code.used_by_user_id, code.used_on_event_id) == (user.id, event.id)
    session.commit.assert_called_once()


@pytest.mark.parametrize("code", [None, Mock(is_used=True)])
def test_rebuild_rejects_invalid_or_used_code(event_service, session, event, user, code):
    event.status = "paused"
    event_service.rebuild_code_repo = Mock()
    event_service.rebuild_code_repo.get_by_code_for_update.return_value = code
    with pytest.raises(HTTPException) as exc:
        event_service.rebuild_event(user, event.id, "CODE")
    assert exc.value.status_code == 400
    assert event.status == "paused"
    session.exec.assert_not_called()
    session.commit.assert_not_called()


def test_reset_clears_claims_and_rearms_player_selected_traps(event_service, session, user, event):
    event.status = "live"
    clue = EventTag(tag_type="clue", content={"hint": "Keep me", "claimed_by": "player"})
    trap = EventTag(tag_type="trap", content={"freeze": 5, "was_choose": True})
    event_service.event_tags.get_all_by_event_id.return_value = [clue, trap]

    assert event_service.reset_event(user, event.id)["status"] == "success"

    assert event.status == "paused"
    assert clue.content == {"hint": "Keep me"}
    assert trap.content == {"choose": True}
    session.exec.assert_called_once()
    session.commit.assert_called_once()
