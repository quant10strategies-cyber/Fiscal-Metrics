import os
import logging
import smtplib
import ssl
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.mime.application import MIMEApplication

logger = logging.getLogger("email_service")


def _send_sync(recipient: str, subject: str, html_body: str, text_body: str, attachment: bytes = None, attachment_name: str = None):
    host = os.environ.get("SMTP_HOST")
    port = int(os.environ.get("SMTP_PORT", "587"))
    username = os.environ.get("SMTP_USERNAME")
    password = os.environ.get("SMTP_PASSWORD")
    sender = os.environ.get("SMTP_FROM", username)

    if not host or not username or not password:
        logger.info(f"[EMAIL-LOG-ONLY] To: {recipient} | Subject: {subject}\n{text_body}")
        return

    message = MIMEMultipart("mixed")
    message["Subject"] = subject
    message["From"] = sender
    message["To"] = recipient
    alt = MIMEMultipart("alternative")
    alt.attach(MIMEText(text_body, "plain"))
    alt.attach(MIMEText(html_body, "html"))
    message.attach(alt)
    if attachment and attachment_name:
        part = MIMEApplication(attachment, Name=attachment_name)
        part["Content-Disposition"] = f'attachment; filename="{attachment_name}"'
        message.attach(part)

    try:
        context = ssl.create_default_context()
        with smtplib.SMTP(host, port, timeout=15) as server:
            server.ehlo()
            server.starttls(context=context)
            server.ehlo()
            server.login(username, password)
            server.sendmail(sender, [recipient], message.as_string())
    except Exception as e:
        logger.error(f"Email send failed to {recipient}: {e}")


async def send_email(recipient: str, subject: str, html_body: str, text_body: str = "", attachment: bytes = None, attachment_name: str = None):
    import asyncio
    loop = asyncio.get_event_loop()
    await loop.run_in_executor(None, _send_sync, recipient, subject, html_body, text_body or html_body, attachment, attachment_name)


def _wrap(title: str, body_html: str) -> str:
    return f"""<html><body style="font-family:Georgia,serif;background:#F3F3F0;padding:32px;">
    <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border-top:3px solid #C8102E;padding:32px;">
    <h2 style="color:#111111;margin-top:0;">{title}</h2>
    <div style="color:#333333;font-size:15px;line-height:1.6;">{body_html}</div>
    <p style="color:#999999;font-size:12px;margin-top:32px;">Fiscal Metrics — Independent Fiscal and Institutional Intelligence</p>
    </div></body></html>"""


async def send_verification_email(recipient: str, link: str):
    html = _wrap("Verify your email address", f'<p>Thank you for registering with Fiscal Metrics.</p><p><a href="{link}" style="color:#C8102E;">Verify your email</a></p><p>This link expires in 60 minutes.</p>')
    await send_email(recipient, "Verify your email — Fiscal Metrics", html, f"Verify your email: {link}")


async def send_reset_email(recipient: str, link: str):
    html = _wrap("Reset your password", f'<p>We received a request to reset your password.</p><p><a href="{link}" style="color:#C8102E;">Reset password</a></p><p>This link expires in 60 minutes and can be used once. If you did not request this, ignore this email.</p>')
    await send_email(recipient, "Password reset — Fiscal Metrics", html, f"Reset your password: {link}")


async def send_purchase_confirmation(recipient: str, report_title: str, order_id: str):
    html = _wrap("Purchase confirmed", f"<p>Your purchase of <strong>{report_title}</strong> is confirmed.</p><p>Order reference: {order_id}</p><p>The report is now available in your Download Library.</p>")
    await send_email(recipient, "Purchase confirmed — Fiscal Metrics", html)


async def send_free_report_email(recipient: str, report_title: str):
    html = _wrap("Your report is ready", f"<p><strong>{report_title}</strong> is now available in your Download Library.</p>")
    await send_email(recipient, "Your report is ready — Fiscal Metrics", html)


async def send_enquiry_ack(recipient: str, kind: str):
    html = _wrap("We received your enquiry", f"<p>Thank you for contacting Fiscal Metrics. Our {kind} team will respond shortly.</p>")
    await send_email(recipient, "We received your enquiry — Fiscal Metrics", html)


async def send_invoice_email(recipient: str, invoice_number: str, report_title: str, pdf_bytes: bytes, filename: str):
    html = _wrap("Your GST invoice", f"<p>Please find attached the GST invoice <strong>{invoice_number}</strong> for your purchase of <strong>{report_title}</strong>.</p><p>This invoice is also available anytime from your Order History.</p>")
    await send_email(recipient, f"Invoice {invoice_number} — Fiscal Metrics", html, attachment=pdf_bytes, attachment_name=filename)
