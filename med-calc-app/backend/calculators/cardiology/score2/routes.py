from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse

from .calculation import calculate_json
from .catalog import METADATA
from .validation import validate_json

router = APIRouter(prefix='/api/score2', tags=['SCORE2'])


@router.get('/metadata')
def metadata():
    return METADATA


@router.post('/validate')
async def validate(request: Request):
    status, content = validate_json(await request.body())
    return JSONResponse(content, status_code=status)


@router.post('')
async def calculate(request: Request):
    application = request.app.state.application_revision
    status, result = calculate_json(await request.body(), application)
    return JSONResponse(result, status_code=status)
