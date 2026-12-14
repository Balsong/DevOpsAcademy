"""Loopback-only API. Run via cli.py serve, never expose to a public network."""
import hmac
import logging
import os
import secrets

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, StrictBool
from starlette.middleware.trustedhost import TrustedHostMiddleware

import engine

TOKEN = os.environ.get('ACADEMY_AGENT_TOKEN') or secrets.token_urlsafe(36)
if len(TOKEN) < 32:
    raise RuntimeError('Agent token must contain at least 32 characters.')
ORIGINS = ['http://127.0.0.1:5173', 'http://localhost:5173',
           'http://127.0.0.1:4173', 'http://localhost:4173']
app = FastAPI(title='DevOps Lab Agent', docs_url=None, redoc_url=None, openapi_url=None)
audit = logging.getLogger('academy.audit')
audit.setLevel(logging.INFO)
if not audit.handlers:
    handler = logging.StreamHandler()
    handler.setFormatter(logging.Formatter('%(asctime)s academy.audit %(message)s'))
    audit.addHandler(handler)


@app.middleware('http')
async def protect(request: Request, call_next):
    if request.headers.get('origin') not in ORIGINS:
        return JSONResponse({'detail': 'Origin is not allowed.'}, status_code=403)
    supplied = request.headers.get('authorization', '')
    if not hmac.compare_digest(supplied.encode('utf-8'), ('Bearer ' + TOKEN).encode('utf-8')):
        return JSONResponse({'detail': 'Invalid local agent token.'}, status_code=401)
    if len(await request.body()) > 16384:
        return JSONResponse({'detail': 'Request too large.'}, status_code=413)
    response = await call_next(request)
    response.headers['Cache-Control'] = 'no-store'
    response.headers['X-Content-Type-Options'] = 'nosniff'
    return response


app.add_middleware(TrustedHostMiddleware, allowed_hosts=['127.0.0.1', 'localhost'])
app.add_middleware(CORSMiddleware, allow_origins=ORIGINS,
                   allow_methods=['GET', 'POST'],
                   allow_headers=['Authorization', 'Content-Type'], max_age=600)


class Operation(BaseModel):
    model_config = ConfigDict(extra='forbid')
    confirm: StrictBool = False
    assisted: StrictBool = False


@app.get('/health')
def health():
    return engine.health()


@app.get('/labs')
def labs():
    return {'labs': list(engine.CATALOG)}


@app.post('/labs/{lab_id}/{action}')
def operation(lab_id: str, action: str, payload: Operation):
    try:
        result = engine.operate(lab_id, action, payload.confirm, payload.assisted)
        audit.info('lab=%s operation=%s completed', lab_id, action)
        return result
    except engine.LabError as exc:
        # Log only bounded identifiers after validation, never request bodies.
        audit.info('lab operation refused')
        raise HTTPException(status_code=400, detail=str(exc)) from exc
