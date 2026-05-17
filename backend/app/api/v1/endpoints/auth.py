import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, BackgroundTasks, HTTPException, Query, Request, status
from jose import JWTError
from pydantic import BaseModel, EmailStr
from sqlalchemy import select

from app.core.deps import CurrentUser, DBSession
from app.core.rate_limit import limiter
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    verify_password,
)
from app.models.email_verification_token import EmailVerificationToken
from app.models.password_reset_token import PasswordResetToken
from app.models.user import User
from app.schemas.token import RefreshRequest, Token
from app.schemas.user import (
    ChangePasswordRequest,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    UserCreate,
    UserLogin,
    UserRead,
    UserUpdateProfile,
)
from app.services.email_service import send_password_reset_email, send_verification_email

router = APIRouter(prefix="/auth", tags=["auth"])


class ResendVerificationRequest(BaseModel):
    email: EmailStr


@router.post("/register", response_model=UserRead, status_code=status.HTTP_201_CREATED)
@limiter.limit("3/hour")
async def register(request: Request, payload: UserCreate, background_tasks: BackgroundTasks, db: DBSession):
    result = await db.execute(select(User).where(User.email == payload.email))
    if result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Un compte existe déjà avec cet email",
        )

    user = User(
        email=payload.email,
        full_name=payload.full_name,
        password_hash=hash_password(payload.password),
        email_verified=False,
    )
    db.add(user)
    await db.flush()

    token_obj = EmailVerificationToken.create_for_user(user.id)
    db.add(token_obj)
    await db.commit()
    await db.refresh(user)

    background_tasks.add_task(
        send_verification_email, user.email, user.full_name, token_obj.token
    )

    return user


@router.post("/login", response_model=Token)
@limiter.limit("10/15 minutes")
async def login(request: Request, payload: UserLogin, db: DBSession):
    result = await db.execute(select(User).where(User.email == payload.email))
    user = result.scalar_one_or_none()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email ou mot de passe incorrect",
        )

    if not user.email_verified:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "code": "EMAIL_NOT_VERIFIED",
                "message": "Veuillez vérifier votre adresse email avant de vous connecter.",
                "email": user.email,
            },
        )

    return Token(
        access_token=create_access_token(user.id),
        refresh_token=create_refresh_token(user.id),
    )


@router.post("/verify-email", response_model=Token)
async def verify_email(db: DBSession, token: str = Query(...)):
    invalid_exc = HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="Lien de vérification invalide ou expiré",
    )

    result = await db.execute(
        select(EmailVerificationToken).where(EmailVerificationToken.token == token)
    )
    token_obj = result.scalar_one_or_none()

    if not token_obj:
        raise invalid_exc

    # Idempotent: if already used but user is verified, return a fresh JWT
    if token_obj.used:
        result = await db.execute(select(User).where(User.id == token_obj.user_id))
        user = result.scalar_one_or_none()
        if user and user.email_verified:
            return Token(
                access_token=create_access_token(user.id),
                refresh_token=create_refresh_token(user.id),
            )
        raise invalid_exc

    if not token_obj.is_valid:
        raise invalid_exc

    result = await db.execute(select(User).where(User.id == token_obj.user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise invalid_exc

    user.email_verified = True
    user.email_verified_at = datetime.now(timezone.utc)
    token_obj.used = True
    await db.commit()

    return Token(
        access_token=create_access_token(user.id),
        refresh_token=create_refresh_token(user.id),
    )


@router.post("/resend-verification", status_code=status.HTTP_200_OK)
@limiter.limit("3/hour")
async def resend_verification(
    request: Request,
    payload: ResendVerificationRequest,
    background_tasks: BackgroundTasks,
    db: DBSession,
):
    result = await db.execute(select(User).where(User.email == payload.email))
    user = result.scalar_one_or_none()

    if user and not user.email_verified:
        token_obj = EmailVerificationToken.create_for_user(user.id)
        db.add(token_obj)
        await db.commit()

        background_tasks.add_task(
            send_verification_email, user.email, user.full_name, token_obj.token
        )

    return {"message": "Si cette adresse email est enregistrée, un lien de vérification a été envoyé."}


@router.post("/refresh", response_model=Token)
async def refresh(payload: RefreshRequest, db: DBSession):
    invalid_exc = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Refresh token invalide ou expiré",
    )
    try:
        data = decode_token(payload.refresh_token)
        if data.get("type") != "refresh":
            raise invalid_exc
        user_id = uuid.UUID(data["sub"])
    except (JWTError, ValueError, KeyError):
        raise invalid_exc

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise invalid_exc

    return Token(
        access_token=create_access_token(user.id),
        refresh_token=create_refresh_token(user.id),
    )


@router.post("/forgot-password", status_code=status.HTTP_200_OK)
@limiter.limit("3/hour")
async def forgot_password(
    request: Request,
    payload: ForgotPasswordRequest,
    background_tasks: BackgroundTasks,
    db: DBSession,
):
    result = await db.execute(select(User).where(User.email == payload.email))
    user = result.scalar_one_or_none()

    if user and user.email_verified:
        # Invalidate any existing unused tokens
        existing = await db.execute(
            select(PasswordResetToken).where(
                PasswordResetToken.user_id == user.id,
                PasswordResetToken.used_at.is_(None),
            )
        )
        for old_token in existing.scalars().all():
            old_token.used_at = datetime.now(timezone.utc)

        token_obj = PasswordResetToken.create_for_user(user.id)
        db.add(token_obj)
        await db.commit()

        background_tasks.add_task(
            send_password_reset_email, user.email, user.full_name, token_obj.token
        )

    # Always same response — anti-enumeration
    return {"message": "Si cette adresse email est enregistrée et vérifiée, un lien de réinitialisation a été envoyé."}


@router.get("/reset-password/verify-token", status_code=status.HTTP_200_OK)
async def verify_reset_token(db: DBSession, token: str = Query(...)):
    result = await db.execute(
        select(PasswordResetToken).where(PasswordResetToken.token == token)
    )
    token_obj = result.scalar_one_or_none()

    if not token_obj or not token_obj.is_valid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Lien de réinitialisation invalide ou expiré",
        )

    return {"valid": True}


@router.post("/reset-password", response_model=Token)
@limiter.limit("5/hour")
async def reset_password(request: Request, payload: ResetPasswordRequest, db: DBSession):
    invalid_exc = HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="Lien de réinitialisation invalide ou expiré",
    )

    result = await db.execute(
        select(PasswordResetToken).where(PasswordResetToken.token == payload.token)
    )
    token_obj = result.scalar_one_or_none()

    if not token_obj or not token_obj.is_valid:
        raise invalid_exc

    result = await db.execute(select(User).where(User.id == token_obj.user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise invalid_exc

    now = datetime.now(timezone.utc)
    user.password_hash = hash_password(payload.new_password)
    user.password_changed_at = now
    token_obj.used_at = now

    # Invalidate all other unused reset tokens for this user
    other_tokens = await db.execute(
        select(PasswordResetToken).where(
            PasswordResetToken.user_id == user.id,
            PasswordResetToken.token != payload.token,
            PasswordResetToken.used_at.is_(None),
        )
    )
    for t in other_tokens.scalars().all():
        t.used_at = now

    await db.commit()

    return Token(
        access_token=create_access_token(user.id),
        refresh_token=create_refresh_token(user.id),
    )


@router.get("/me", response_model=UserRead)
async def me(current_user: CurrentUser):
    return current_user


@router.patch("/me", response_model=UserRead)
async def update_my_profile(
    payload: UserUpdateProfile,
    db: DBSession,
    current_user: CurrentUser,
):
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
    await db.commit()
    await db.refresh(current_user)
    return current_user


@router.post("/me/change-password", status_code=status.HTTP_200_OK)
@limiter.limit("5/hour")
async def change_password(
    request: Request,
    payload: ChangePasswordRequest,
    db: DBSession,
    current_user: CurrentUser,
):
    if not verify_password(payload.current_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Mot de passe actuel incorrect",
        )
    if verify_password(payload.new_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Le nouveau mot de passe doit être différent de l'actuel",
        )
    current_user.password_hash = hash_password(payload.new_password)
    current_user.password_changed_at = datetime.now(timezone.utc)
    await db.commit()
    return {"message": "Mot de passe modifié avec succès. Vous allez être déconnecté."}
