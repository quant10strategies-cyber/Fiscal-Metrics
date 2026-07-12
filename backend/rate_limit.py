from slowapi import Limiter
from slowapi.util import get_remote_address


def rate_key(request):
    ip = get_remote_address(request)
    return ip


limiter = Limiter(key_func=rate_key)
