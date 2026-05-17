import logging

import resend

from app.core.config import settings

logger = logging.getLogger(__name__)


def send_verification_email(to_email: str, full_name: str, token: str) -> None:
    if not settings.RESEND_API_KEY:
        verify_url = f"{settings.FRONTEND_URL}/verify-email?token={token}"
        logger.info("RESEND_API_KEY not set — verification link: %s", verify_url)
        return

    resend.api_key = settings.RESEND_API_KEY
    verify_url = f"{settings.FRONTEND_URL}/verify-email?token={token}"
    first_name = full_name.split()[0] if full_name else full_name

    html_body = f"""
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8" /></head>
<body style="font-family: sans-serif; max-width: 560px; margin: 0 auto; padding: 32px 16px; color: #1a1a1a;">
  <h2 style="color: #059669; margin-bottom: 8px;">Vérifiez votre adresse email</h2>
  <p>Assalamu Alaikum {first_name},</p>
  <p>Bienvenue sur Niyya ! Cliquez sur le bouton ci-dessous pour confirmer votre adresse email et activer votre compte.</p>
  <div style="text-align: center; margin: 32px 0;">
    <a href="{verify_url}"
       style="background-color: #059669; color: white; text-decoration: none;
              padding: 14px 28px; border-radius: 8px; font-weight: 600; display: inline-block;">
      Vérifier mon email
    </a>
  </div>
  <p style="color: #6b7280; font-size: 14px;">
    Ce lien expire dans 24 heures. Si vous n'avez pas créé de compte sur Niyya, ignorez cet email.
  </p>
  <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
  <p style="color: #9ca3af; font-size: 12px;">
    Ou copiez ce lien dans votre navigateur :<br />
    <a href="{verify_url}" style="color: #059669;">{verify_url}</a>
  </p>
</body>
</html>
"""

    try:
        resend.Emails.send(
            {
                "from": f"{settings.EMAIL_FROM_NAME} <{settings.EMAIL_FROM}>",
                "to": [to_email],
                "subject": "Vérifiez votre adresse email — Niyya",
                "html": html_body,
            }
        )
    except Exception as exc:
        verify_url = f"{settings.FRONTEND_URL}/verify-email?token={token}"
        logger.warning(
            "Failed to send verification email to %s (%s). "
            "In development, use this link directly: %s",
            to_email,
            exc,
            verify_url,
        )


def send_password_reset_email(to_email: str, full_name: str, token: str) -> None:
    reset_url = f"{settings.FRONTEND_URL}/reset-password?token={token}"

    if not settings.RESEND_API_KEY:
        logger.info("RESEND_API_KEY not set — reset link: %s", reset_url)
        return

    resend.api_key = settings.RESEND_API_KEY
    first_name = full_name.split()[0] if full_name else full_name

    html_body = f"""
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8" /></head>
<body style="font-family: sans-serif; max-width: 560px; margin: 0 auto; padding: 32px 16px; color: #1a1a1a;">
  <h2 style="color: #059669; margin-bottom: 8px;">Réinitialisez votre mot de passe</h2>
  <p>Assalamu Alaikum {first_name},</p>
  <p>Vous avez demandé la réinitialisation de votre mot de passe sur Niyya. Cliquez sur le bouton ci-dessous pour choisir un nouveau mot de passe.</p>
  <div style="text-align: center; margin: 32px 0;">
    <a href="{reset_url}"
       style="background-color: #059669; color: white; text-decoration: none;
              padding: 14px 28px; border-radius: 8px; font-weight: 600; display: inline-block;">
      Réinitialiser mon mot de passe
    </a>
  </div>
  <p style="color: #6b7280; font-size: 14px;">
    Ce lien expire dans 24 heures. Si vous n'avez pas demandé de réinitialisation, ignorez cet email — votre mot de passe reste inchangé.
  </p>
  <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
  <p style="color: #9ca3af; font-size: 12px;">
    Ou copiez ce lien dans votre navigateur :<br />
    <a href="{reset_url}" style="color: #059669;">{reset_url}</a>
  </p>
</body>
</html>
"""

    try:
        resend.Emails.send(
            {
                "from": f"{settings.EMAIL_FROM_NAME} <{settings.EMAIL_FROM}>",
                "to": [to_email],
                "subject": "Réinitialisez votre mot de passe — Niyya",
                "html": html_body,
            }
        )
    except Exception as exc:
        logger.warning(
            "Failed to send password reset email to %s (%s). "
            "In development, use this link directly: %s",
            to_email,
            exc,
            reset_url,
        )
