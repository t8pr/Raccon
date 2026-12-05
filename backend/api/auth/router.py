from fastapi import APIRouter, Depends, BackgroundTasks, Response, Request, HTTPException, status
from services.auth_service import AuthService
from models.user import User
from api.auth.schemas import UserRegister, UserLogin, Token, ChangePassword, ForgotPassword, ResetPassword, GoogleLoginRequest, CheckAccount
from api.auth.dependencies import get_current_user
from fastapi.security import OAuth2PasswordRequestForm
from core.config import settings

router = APIRouter(prefix="/auth", tags=["Authentication"])

is_prod = settings.ENVIRONMENT == "production"
COOKIE_SAMESITE = "none" if is_prod else "lax"
COOKIE_SECURE = is_prod

def _set_refresh_cookie(response: Response, refresh_token: str):
    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        samesite=COOKIE_SAMESITE,
        secure=COOKIE_SECURE,
        path="/auth/refresh",
        max_age=60 * 60 * 24 * 7,  # 7 days
    )

def _clear_refresh_cookie(response: Response):
    response.delete_cookie(
        key="refresh_token",
        httponly=True,
        samesite=COOKIE_SAMESITE,
        secure=COOKIE_SECURE,
        path="/auth/refresh",
    )

@router.post("/register")
def register_user(user_data: UserRegister, service: AuthService = Depends()):
    user = service.register_user(**user_data.model_dump())
    return {"message": "User registered successfully", "user_id": user.id}

@router.post("/check-account")
def check_account(request: CheckAccount, service: AuthService = Depends()):
    return {"exists": service.account_exists(request.identifier)}


@router.post("/login", response_model=Token)
def login_user(
    response: Response,
    user_data: OAuth2PasswordRequestForm = Depends(),
    service: AuthService = Depends(),
):
    access_token = service.login(user_data.username, user_data.password)
    refresh_token = service.create_refresh_token_from_access(access_token)
    _set_refresh_cookie(response, refresh_token)
    return {"access_token": access_token, "token_type": "bearer"}


@router.post("/google", response_model=Token)
def login_with_google(
    response: Response,
    request: GoogleLoginRequest,
    service: AuthService = Depends(),
):
    access_token = service.google_login(request.credential)
    refresh_token = service.create_refresh_token_from_access(access_token)
    _set_refresh_cookie(response, refresh_token)
    return {"access_token": access_token, "token_type": "bearer"}


@router.post("/refresh", response_model=Token)
def refresh_token(
    request: Request,
    response: Response,
    service: AuthService = Depends(),
):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing refresh token",
        )
    new_access, new_refresh = service.refresh_session(token)
    _set_refresh_cookie(response, new_refresh)
    return {"access_token": new_access, "token_type": "bearer"}

@router.post("/logout")
def logout_user(response: Response):
    _clear_refresh_cookie(response)
    return {"message": "Successfully logged out."}

@router.post("/change-password")
def change_password(
    request: ChangePassword,
    service: AuthService = Depends(),
    current_user: User = Depends(get_current_user)
):
    service.change_password(current_user, **request.model_dump())
    return {"message": "Password changed successfully"}

@router.delete("/delete-account")
def delete_account(
    response: Response,
    service: AuthService = Depends(),
    current_user: User = Depends(get_current_user),
):
    service.delete_account(current_user)
    _clear_refresh_cookie(response)
    return {"message": "Account deleted successfully"}


@router.post("/forgot-password")
def forgot_password(
    user_data: ForgotPassword,
    background_tasks: BackgroundTasks,
    service: AuthService = Depends(),
):
    service.forgot_password(user_data.email, background_tasks)
    # Users with and without a registered account get the same conformation message   
    return {"message": "If an account with this email exists, the reset link is sent."}

@router.post("/reset-password")
def reset_password(
    user_data: ResetPassword,
    background_tasks: BackgroundTasks,
    service: AuthService = Depends(),
):
    service.reset_password(
    token=user_data.token,
    new_password=user_data.new_password,
    background_tasks=background_tasks,
    )
    return {"message": "Password reset successful."}