import asyncio
import logging
import sys
import os
from datetime import datetime
from pathlib import Path

from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, HTTPException, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse

sys.path.insert(0, str(Path(__file__).parent))

from models.schemas import (
    ProjectInput,
    CredibilityReport,
    RegistryResult,
    DocumentResult,
    NewsResult,
    GeospatialResult,
    NDVIInput,
    NDVIResult,
)
from layers.registry_check import run_registry_check
from layers.document_intel import run_document_analysis
from layers.news_scan import run_news_scan
from layers.geospatial import run_geospatial_check
from layers.ndvi_analysis import run_ndvi_analysis
from scoring.engine import calculate_credibility

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(name)s | %(levelname)s | %(message)s",
)
logger = logging.getLogger("carbonxchange")

app = FastAPI(
    title="CarbonXchange",
    description="AI-Powered Carbon Credit Verification Platform",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
async def health_check():
    return {"status": "ok", "service": "CarbonXchange", "timestamp": datetime.utcnow().isoformat()}


@app.post("/api/verify", response_model=CredibilityReport)
async def verify_project(project: ProjectInput):
    logger.info(f"Starting verification for: {project.project_name}")

    try:
        registry_task = run_registry_check(
            project.project_name,
            project.registry_id,
            project.claimed_credits,
        )

        document_task = run_document_analysis(
            project.document_text,
            project.claimed_credits,
            project.methodology,
        )

        news_task = run_news_scan(
            project.project_name,
            project.developer,
        )

        geospatial_task = run_geospatial_check(
            project.latitude,
            project.longitude,
            project.project_type,
            project.country,
        )

        ndvi_task = run_ndvi_analysis(
            project.latitude,
            project.longitude,
            project.project_type,
        )

        registry_results, document_result, news_result, geospatial_result, ndvi_raw = await asyncio.gather(
            registry_task,
            document_task,
            news_task,
            geospatial_task,
            ndvi_task,
        )

        ndvi_result = NDVIResult(**ndvi_raw) if ndvi_raw else None

        ndvi_input = None
        if ndvi_result and ndvi_result.available:
            ndvi_input = NDVIInput(
                mean_ndvi=ndvi_result.mean_ndvi,
                ndvi_trend=ndvi_result.ndvi_trend,
                anomaly_detected=ndvi_result.anomaly_detected,
                anomaly_details=ndvi_result.anomaly_details,
                confidence=ndvi_result.confidence,
            )
        elif project.ndvi_data:
            ndvi_input = NDVIInput(**project.ndvi_data)

        score, verdict, red_flags, summary = calculate_credibility(
            registry_results=registry_results,
            document_result=document_result,
            news_result=news_result,
            geospatial_result=geospatial_result,
            ndvi_data=ndvi_input,
        )

        primary_registry = None
        for r in registry_results:
            if r.is_registered:
                primary_registry = r
                break
        if not primary_registry and registry_results:
            primary_registry = registry_results[0]

        logger.info(f"Verification complete: {project.project_name} — Score: {score}, Verdict: {verdict}")

        return CredibilityReport(
            project_name=project.project_name,
            credibility_score=score,
            verdict=verdict,
            red_flags=red_flags,
            summary=summary,
            registry_result=primary_registry,
            document_result=document_result,
            news_result=news_result,
            geospatial_result=geospatial_result,
            ndvi_result=ndvi_result,
            ndvi_incorporated=ndvi_input is not None,
            analyzed_at=datetime.utcnow(),
        )

    except Exception as e:
        logger.error(f"Verification failed: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Verification failed: {str(e)}")


@app.post("/api/verify/quick")
async def quick_verify(
    project_name: str = Form(...),
    registry_id: str = Form(None),
    developer: str = Form(None),
    project_type: str = Form(None),
    claimed_credits: float = Form(None),
    latitude: float = Form(None),
    longitude: float = Form(None),
    country: str = Form(None),
    methodology: str = Form(None),
):
    project = ProjectInput(
        project_name=project_name,
        registry_id=registry_id,
        developer=developer,
        project_type=project_type,
        claimed_credits=claimed_credits,
        latitude=latitude,
        longitude=longitude,
        country=country,
        methodology=methodology,
    )
    return await verify_project(project)


@app.post("/api/upload-document")
async def upload_document(file: UploadFile = File(...)):
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file provided")

    content = await file.read()
    text = ""

    if file.filename.lower().endswith(".pdf"):
        try:
            from PyPDF2 import PdfReader
            import io
            reader = PdfReader(io.BytesIO(content))
            for page in reader.pages:
                text += page.extract_text() or ""
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to parse PDF: {str(e)}")

    elif file.filename.lower().endswith(".docx"):
        try:
            from docx import Document
            import io
            doc = Document(io.BytesIO(content))
            for para in doc.paragraphs:
                text += para.text + "\n"
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to parse DOCX: {str(e)}")

    elif file.filename.lower().endswith(".txt"):
        text = content.decode("utf-8", errors="ignore")

    else:
        raise HTTPException(status_code=400, detail="Unsupported file type. Use PDF, DOCX, or TXT.")

    return {
        "filename": file.filename,
        "text_length": len(text),
        "text_preview": text[:500],
        "full_text": text,
    }


@app.get("/api/marketplace/listings")
async def get_listings():
    return {"listings": [], "message": "Marketplace data is served client-side for now."}


@app.get("/api/marketplace/listings/{listing_id}")
async def get_listing(listing_id: int):
    return {"listing_id": listing_id, "message": "Marketplace data is served client-side for now."}


@app.post("/api/marketplace/orders")
async def create_order(order: dict):
    logger.info(f"Order received: {order}")
    return {
        "order_id": f"CX-{datetime.utcnow().strftime('%Y%m%d%H%M%S')}",
        "status": "pending",
        "message": "Order recorded. Payment processing is not yet implemented.",
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
