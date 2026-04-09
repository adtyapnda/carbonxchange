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
from scoring.engine import calculate_credibility, determine_verdict
import database
from alerts import detect_alerts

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

@app.on_event("startup")
async def startup():
    database.init_db()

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

        if project.registry_id and primary_registry and primary_registry.registered_credits:
            dc = await database.check_double_counting(project.registry_id, primary_registry.registered_credits)
            if dc and dc.get("risk"):
                red_flags.append(dc["message"])
                if score > 45:
                    score = min(score, 45)
                    verdict = determine_verdict(score)

        if project.registry_id and project.claimed_credits:
            await database.log_verification(project.registry_id, project.project_name, project.claimed_credits)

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
async def get_listings(status: str = None):
    user_listings = await database.get_user_listings(status)
    return {"listings": user_listings}

@app.get("/api/marketplace/listings/{listing_id}")
async def get_listing(listing_id: int):
    listing = await database.get_user_listing(listing_id)
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    return listing

@app.post("/api/marketplace/listings")
async def create_listing(data: dict):
    listing_id = await database.create_listing(data)
    logger.info(f"New listing created: {data.get('name')} (ID: {listing_id})")
    return {"id": listing_id, "status": "pending", "message": "Listing created. It will appear on the marketplace after verification."}

@app.post("/api/marketplace/listings/{listing_id}/verify")
async def verify_and_approve_listing(listing_id: int):
    listing = await database.get_user_listing(listing_id)
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")

    project = ProjectInput(
        project_name=listing["name"],
        registry_id=listing.get("registry_id"),
        developer=listing.get("developer"),
        project_type=listing.get("type"),
        claimed_credits=listing.get("total_issued"),
        latitude=listing.get("latitude"),
        longitude=listing.get("longitude"),
        country=listing.get("country"),
        methodology=listing.get("methodology"),
    )
    report = await verify_project(project)
    report_dict = report.model_dump(mode="json") if hasattr(report, 'model_dump') else report

    score = report_dict.get("credibility_score", 0) if isinstance(report_dict, dict) else report.credibility_score
    status = "approved" if score >= 40 else "rejected"
    await database.update_listing_status(listing_id, status, score)

    return {"listing_id": listing_id, "status": status, "score": score, "report": report_dict}

@app.delete("/api/marketplace/listings/{listing_id}")
async def remove_listing(listing_id: int):
    await database.delete_listing(listing_id)
    return {"status": "deleted"}

@app.post("/api/marketplace/orders")
async def create_order(order: dict):
    logger.info(f"Order received: {order}")
    return {
        "order_id": f"CX-{datetime.utcnow().strftime('%Y%m%d%H%M%S')}",
        "status": "confirmed",
        "items": order.get("items", []),
    }


@app.post("/api/monitor/projects")
async def add_to_monitoring(data: dict):
    project_id = await database.add_project(data)
    if data.get("initial_report"):
        report = data["initial_report"]
        scan_id = await database.save_scan(project_id, report, ["all"])
    return {"id": project_id, "status": "monitoring"}

@app.get("/api/monitor/projects")
async def list_monitored_projects():
    projects = await database.get_all_projects()
    return {"projects": projects}

@app.get("/api/monitor/projects/{project_id}")
async def get_monitored_project(project_id: int):
    project = await database.get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    history = await database.get_scan_history(project_id)
    project_alerts = await database.get_alerts(project_id, unack=True)
    return {"project": project, "history": history[:10], "alerts": project_alerts}

@app.get("/api/monitor/projects/{project_id}/history")
async def get_project_history(project_id: int):
    history = await database.get_scan_history(project_id)
    return {"history": history}

@app.get("/api/monitor/scans/{scan_id}")
async def get_scan(scan_id: int):
    scan = await database.get_scan_detail(scan_id)
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")
    return scan

@app.post("/api/monitor/projects/{project_id}/rescan")
async def rescan_project(project_id: int):
    project = await database.get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    layers_to_run = ["registry", "news", "ndvi"]

    registry_task = run_registry_check(project["project_name"], project.get("registry_id"), project.get("claimed_credits"))
    news_task = run_news_scan(project["project_name"], project.get("developer"))
    ndvi_task = run_ndvi_analysis(project.get("latitude"), project.get("longitude"), project.get("project_type"))

    registry_results, news_result, ndvi_raw = await asyncio.gather(registry_task, news_task, ndvi_task)

    prev_scan = await database.get_previous_scan(project_id)
    prev_report = prev_scan.get("full_report") if prev_scan else None

    document_result_data = None
    geospatial_result_data = None
    if prev_report:
        document_result_data = prev_report.get("document_result")
        geospatial_result_data = prev_report.get("geospatial_result")

    from models.schemas import DocumentResult, GeospatialResult, NDVIResult, NDVIInput
    doc_result = DocumentResult(**document_result_data) if document_result_data else None
    geo_result = GeospatialResult(**geospatial_result_data) if geospatial_result_data else None
    ndvi_result_obj = NDVIResult(**ndvi_raw) if ndvi_raw else None

    ndvi_input = None
    if ndvi_result_obj and ndvi_result_obj.available:
        ndvi_input = NDVIInput(
            mean_ndvi=ndvi_result_obj.mean_ndvi,
            ndvi_trend=ndvi_result_obj.ndvi_trend,
            anomaly_detected=ndvi_result_obj.anomaly_detected,
            anomaly_details=ndvi_result_obj.anomaly_details,
            confidence=ndvi_result_obj.confidence,
        )

    score, verdict, red_flags, summary = calculate_credibility(
        registry_results=registry_results,
        document_result=doc_result,
        news_result=news_result,
        geospatial_result=geo_result,
        ndvi_data=ndvi_input,
    )

    primary_registry = None
    for r in registry_results:
        if r.is_registered:
            primary_registry = r
            break
    if not primary_registry and registry_results:
        primary_registry = registry_results[0]

    report = CredibilityReport(
        project_name=project["project_name"],
        credibility_score=score,
        verdict=verdict,
        red_flags=red_flags,
        summary=summary,
        registry_result=primary_registry,
        document_result=doc_result,
        news_result=news_result,
        geospatial_result=geo_result,
        ndvi_result=ndvi_result_obj,
        ndvi_incorporated=ndvi_input is not None,
        analyzed_at=datetime.utcnow(),
    )

    report_dict = report.model_dump(mode="json")
    scan_id = await database.save_scan(project_id, report_dict, layers_to_run)

    prev_for_alerts = await database.get_previous_scan(project_id)
    old_report = prev_for_alerts.get("full_report") if prev_for_alerts else None
    new_alerts = detect_alerts(project_id, scan_id, report_dict, old_report)
    await database.save_alerts(new_alerts)

    return {"scan_id": scan_id, "report": report_dict, "alerts": new_alerts}

@app.post("/api/monitor/rescan-all")
async def rescan_all():
    projects = await database.get_all_projects()
    results = []
    total_alerts = 0
    for p in projects:
        try:
            result = await rescan_project(p["id"])
            total_alerts += len(result.get("alerts", []))
            results.append({"id": p["id"], "name": p["project_name"], "score": result["report"]["credibility_score"], "alerts": len(result.get("alerts", []))})
        except Exception as e:
            logger.error(f"Rescan failed for {p['project_name']}: {e}")
            results.append({"id": p["id"], "name": p["project_name"], "error": str(e)})
    return {"scanned": len(projects), "alerts_generated": total_alerts, "results": results}

@app.get("/api/monitor/alerts")
async def list_alerts(project_id: int = None, unacknowledged_only: bool = False):
    alert_list = await database.get_alerts(project_id, unacknowledged_only)
    return {"alerts": alert_list}

@app.post("/api/monitor/alerts/{alert_id}/acknowledge")
async def ack_alert(alert_id: int):
    await database.acknowledge_alert(alert_id)
    return {"status": "acknowledged"}

@app.delete("/api/monitor/projects/{project_id}")
async def remove_from_monitoring(project_id: int):
    await database.delete_project(project_id)
    return {"status": "removed"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
