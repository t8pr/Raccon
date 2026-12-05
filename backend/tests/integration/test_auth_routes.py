import jwt
import pytest

from datetime import datetime, timedelta, timezone
from unittest.mock import Mock
from fastapi import FastAPI
from fastapi.testclient import TestClient

from api.auth.router import router
from core.security import create_access_token, create_refresh_token, hash_password, SECRET_KEY, ALGORITHM
from models import User
from services.auth_service import AuthService


@pytest.fixture(scope="module")
def correct_password_hash():
    return hash_password("correct-password")


@pytest.fixture
def user(correct_password_hash):
    return User(
        name="Test User",
        username="testuser",
        email="testing@gmail.com",
        phone_number="500000000",
        password=correct_password_hash,
        user_hash="test-user-hash",
    )

@pytest.fixture
def auth_service(user):
    session = Mock()
    service = AuthService(session=session)

    service.users = Mock(spec=["get_by_username_or_email", "get_by_id"])
    service.users.get_by_username_or_email.return_value = user
    service.users.get_by_id.return_value = user

    return service

@pytest.fixture
def client(auth_service):
    app = FastAPI()
    app.include_router(router)

    # override service dependency with the fixture
    app.dependency_overrides[AuthService] = lambda: auth_service

    try:
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.dependency_overrides.clear()

# Login request parsing, route direction, login service, jwt, and response
def test_successful_login(client, auth_service, user):
    response = client.post(
        "/auth/login",
        data={
            "username": user.username,
            "password": "correct-password",
        },
    )

    assert response.status_code == 200

    body = response.json()
    assert body["token_type"] == "bearer"

    payload = jwt.decode(
        body["access_token"],
        SECRET_KEY,
        algorithms=[ALGORITHM],
    )
    assert payload["sub"] == str(user.id)
    assert payload["purpose"] == "access"

    assert "access_token" not in response.cookies
    refresh = jwt.decode(response.cookies["refresh_token"], SECRET_KEY, algorithms=[ALGORITHM])
    assert refresh["sub"] == str(user.id)
    assert refresh["purpose"] == "refresh"
    cookie = response.headers["set-cookie"].lower()
    assert "httponly" in cookie
    assert "path=/auth/refresh" in cookie

    auth_service.users.get_by_username_or_email.assert_called_once_with(
        user.username,
        user.username,
    )


def test_login_rejects_wrong_password(client, user):
    response = client.post(
        "/auth/login",
        data={
            "username": user.username,
            "password": "wrong-password",
        },
    )

    assert response.status_code == 400
    assert response.json() == {"detail": "Invalid credentials"}
    assert "set-cookie" not in response.headers


def test_refresh_returns_access_token_and_sets_refresh_cookie(client, auth_service, user):
    client.cookies.set("refresh_token", create_refresh_token({"sub": str(user.id)}))

    response = client.post("/auth/refresh")

    assert response.status_code == 200
    assert response.json()["token_type"] == "bearer"
    access = jwt.decode(response.json()["access_token"], SECRET_KEY, algorithms=[ALGORITHM])
    refresh = jwt.decode(response.cookies["refresh_token"], SECRET_KEY, algorithms=[ALGORITHM])
    assert (access["sub"], access["purpose"]) == (str(user.id), "access")
    assert (refresh["sub"], refresh["purpose"]) == (str(user.id), "refresh")
    assert "httponly" in response.headers["set-cookie"].lower()
    auth_service.users.get_by_id.assert_called_once_with(str(user.id))


@pytest.mark.parametrize("kind", ["missing", "invalid", "expired", "access", "deleted_user"])
def test_refresh_rejects_unusable_cookies(client, auth_service, user, kind):
    claims = {"sub": str(user.id)}
    if kind == "invalid":
        client.cookies.set("refresh_token", "invalid")
    elif kind == "expired":
        token = jwt.encode(
            {**claims, "purpose": "refresh", "exp": datetime.now(timezone.utc) - timedelta(minutes=1)},
            SECRET_KEY,
            algorithm=ALGORITHM,
        )
        client.cookies.set("refresh_token", token)
    elif kind == "access":
        client.cookies.set("refresh_token", create_access_token(claims))
    elif kind == "deleted_user":
        client.cookies.set("refresh_token", create_refresh_token(claims))
        auth_service.users.get_by_id.return_value = None

    response = client.post("/auth/refresh")

    assert response.status_code == 401
    assert "set-cookie" not in response.headers
    if kind != "deleted_user":
        auth_service.users.get_by_id.assert_not_called()


def test_logout_clears_refresh_cookie_at_its_original_path(client, user):
    client.post("/auth/login", data={"username": user.username, "password": "correct-password"})

    response = client.post("/auth/logout")

    assert response.status_code == 200
    cookie = response.headers["set-cookie"].lower()
    assert "refresh_token=" in cookie
    assert "path=/auth/refresh" in cookie
    assert "max-age=0" in cookie
    assert client.post("/auth/refresh").status_code == 401


# Email-first sign-in: does an account exist for this email/username?
def test_check_account_existing(client, auth_service, user):
    response = client.post("/auth/check-account", json={"identifier": user.email})

    assert response.status_code == 200
    assert response.json() == {"exists": True}
    auth_service.users.get_by_username_or_email.assert_called_once_with(user.email, user.email)


def test_check_account_new_email(client, auth_service, monkeypatch):
    auth_service.users.get_by_username_or_email.return_value = None
    monkeypatch.setattr("services.auth_service.validate_email", lambda *a, **k: None)

    response = client.post("/auth/check-account", json={"identifier": "new@gmail.com"})

    assert response.status_code == 200
    assert response.json() == {"exists": False}


def test_check_account_rejects_empty_identifier(client):
    response = client.post("/auth/check-account", json={"identifier": ""})

    assert response.status_code == 422


def test_check_account_undeliverable_email(client, auth_service, monkeypatch):
    from email_validator import EmailNotValidError

    auth_service.users.get_by_username_or_email.return_value = None

    def fail(*args, **kwargs):
        raise EmailNotValidError("The domain name gfjd.dhh does not exist.")

    monkeypatch.setattr("services.auth_service.validate_email", fail)

    response = client.post("/auth/check-account", json={"identifier": "emah@gfjd.dhh"})

    assert response.status_code == 422
    assert response.json() == {"detail": "Email validation failed."}
