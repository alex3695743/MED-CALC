from os import getenv

from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware

from calculators.cardiology.score2.routes import router as score2_router
from calculators.nephrology.egfr.routes import (
    Estimate, METADATA, compare_estimates, invalid_input, router as egfr_router,
)

app = FastAPI(title='MED-CALC', version=METADATA.application.version)

# La WebView instalada y FastAPI tienen orígenes distintos.
android_origin = getenv('MED_CALC_ANDROID_ORIGIN', '').strip()
if android_origin:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[android_origin],
        allow_methods=['GET', 'POST'],
        allow_headers=['Content-Type'],
    )

app.state.application_revision = METADATA.application.model_dump(mode='json')
app.add_exception_handler(RequestValidationError, invalid_input)
app.include_router(egfr_router)
app.include_router(score2_router)
