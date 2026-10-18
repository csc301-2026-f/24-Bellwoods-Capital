"""Synchronous Expo sending service, suitable for scheduler/worker calls."""

import logging
import time

from django.utils import timezone
from exponent_server_sdk import (
    DeviceNotRegisteredError,
    MessageRateExceededError,
    PushClient,
    PushMessage,
    PushServerError,
    PushTicketError,
)
from requests.exceptions import ConnectionError, HTTPError, RequestException, Timeout

from .models import PushToken
from .tokens import EXPO_TOKEN_PATTERN


logger = logging.getLogger(__name__)
MAX_ATTEMPTS = 3
REQUEST_TIMEOUT = 10


class ExpoPushMessage(PushMessage):
    """Support both token prefixes with the pinned Expo SDK 2.0.0."""

    def get_payload(self):
        if not isinstance(self.to, str) or not EXPO_TOKEN_PATTERN.fullmatch(self.to):
            raise ValueError("Invalid Expo push token format")

        # The SDK validates only the legacy prefix. Use it for validation,
        # then restore the exact registered token in the outgoing payload.
        legacy_token = self.to.replace("ExpoPushToken[", "ExponentPushToken[", 1)
        payload = PushMessage.get_payload(self._replace(to=legacy_token))
        payload["to"] = self.to
        return payload


def _temporary_http_error(response):
    status = getattr(response, "status_code", None)
    return status == 429 or (status is not None and 500 <= status < 600)


def send_push_message(token, title, body=None, data=None):
    """Send to one device and return its acceptance, error and send attempts.

    The existing two-argument (token, body) call remains supported. New callers
    should provide title and body. Acceptance means Expo issued a successful
    push ticket, not that the device received the notification.
    """
    if body is None:
        body, title = title, None

    result = {
        "token": token,
        "accepted": False,
        "attempts": 0,
        "ticket_id": None,
        "error": None,
    }
    if not isinstance(token, str) or not EXPO_TOKEN_PATTERN.fullmatch(token):
        result["error"] = "InvalidPushToken"
        return result

    message = ExpoPushMessage(to=token, title=title, body=body, data=data)
    client = PushClient(timeout=REQUEST_TIMEOUT)
    for attempt in range(1, MAX_ATTEMPTS + 1):
        result["attempts"] = attempt
        retryable = False
        try:
            ticket = client.publish(message)
            ticket.validate_response()
            result.update(accepted=True, ticket_id=ticket.id, error=None)
            return result
        except DeviceNotRegisteredError:
            PushToken.objects.filter(token=token).update(
                active=False, updated_at=timezone.now()
            )
            result["error"] = "DeviceNotRegistered"
        except MessageRateExceededError:
            result["error"] = "MessageRateExceeded"
            retryable = True
        except PushTicketError as exc:
            result["error"] = (exc.push_response.details or {}).get(
                "error", "PushTicketError"
            )
        except PushServerError as exc:
            errors = exc.errors if isinstance(exc.errors, list) else []
            codes = [error.get("code") for error in errors if isinstance(error, dict)]
            result["error"] = next(
                (code for code in codes if code), "PushServerError"
            )
            retryable = (
                _temporary_http_error(exc.response) or "TOO_MANY_REQUESTS" in codes
            )
        except (ConnectionError, Timeout) as exc:
            result["error"] = type(exc).__name__
            retryable = True
        except HTTPError as exc:
            result["error"] = "HTTPError"
            retryable = _temporary_http_error(exc.response)
        except RequestException as exc:
            result["error"] = type(exc).__name__
        except (ValueError, TypeError, KeyError, IndexError, AttributeError):
            # Invalid JSON payloads or malformed Expo responses must not stop
            # the remaining devices from being processed.
            result["error"] = "InvalidPayloadOrResponse"

        if not retryable or attempt == MAX_ATTEMPTS:
            logger.warning(
                "Expo push failed: %s (attempts=%s)", result["error"], attempt
            )
            return result
        time.sleep(2 ** (attempt - 1))


def send_push_to_user(user, title, body, data=None):
    """Send independently to every active device registered to this user.

    Counts describe devices, including malformed stored tokens; retries do not
    increase attempted. Each device result includes its send attempt count.
    """
    tokens = (
        PushToken.objects.filter(user=user, active=True)
        .order_by("pk")
        .values_list("token", flat=True)
    )
    results = [
        send_push_message(token, title=title, body=body, data=data)
        for token in tokens
    ]
    accepted = sum(result["accepted"] for result in results)
    return {
        "attempted": len(results),
        "accepted": accepted,
        "failed": len(results) - accepted,
        "results": results,
    }
