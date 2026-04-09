import ee
import logging
import os
from datetime import datetime, timedelta
from pathlib import Path

logger = logging.getLogger(__name__)

_gee_initialized = False


def _init_gee():
    global _gee_initialized
    if _gee_initialized:
        return True

    key_path = Path(__file__).parent.parent / "gee-key.json"
    if not key_path.exists():
        logger.error(f"GEE key file not found at {key_path}")
        return False

    try:
        import json
        with open(key_path) as f:
            key_data = json.load(f)
        credentials = ee.ServiceAccountCredentials(
            email=key_data["client_email"],
            key_file=str(key_path),
        )
        ee.Initialize(credentials)
        _gee_initialized = True
        logger.info("Google Earth Engine initialized successfully")
        return True
    except Exception as e:
        logger.error(f"GEE initialization failed: {e}")
        return False


def _get_sentinel2_ndvi(lat: float, lon: float, start_date: str, end_date: str):
    point = ee.Geometry.Point([lon, lat])

    collection = (
        ee.ImageCollection("COPERNICUS/S2_SR_HARMONIZED")
        .filterBounds(point)
        .filterDate(start_date, end_date)
        .filter(ee.Filter.lt("CLOUDY_PIXEL_PERCENTAGE", 20))
        .select(["B4", "B8", "SCL"])
    )

    def compute_ndvi(image):
        ndvi = image.normalizedDifference(["B8", "B4"]).rename("NDVI")
        return ndvi.set("system:time_start", image.get("system:time_start"))

    ndvi_collection = collection.map(compute_ndvi)

    def extract_value(image):
        val = image.reduceRegion(
            reducer=ee.Reducer.mean(),
            geometry=point,
            scale=10,
        )
        return ee.Feature(None, {
            "ndvi": val.get("NDVI"),
            "date": ee.Date(image.get("system:time_start")).format("YYYY-MM-dd"),
        })

    features = ndvi_collection.map(extract_value)
    data = features.getInfo()

    time_series = []
    for f in data.get("features", []):
        props = f.get("properties", {})
        ndvi_val = props.get("ndvi")
        date_str = props.get("date")
        if ndvi_val is not None and date_str:
            time_series.append({
                "date": date_str,
                "ndvi": round(ndvi_val, 4),
            })

    time_series.sort(key=lambda x: x["date"])
    return time_series


def _analyze_trend(time_series: list[dict]) -> dict:
    if len(time_series) < 3:
        return {
            "trend": "insufficient_data",
            "mean_ndvi": time_series[0]["ndvi"] if time_series else None,
            "anomaly_detected": False,
            "anomaly_details": None,
            "confidence": 0.3,
        }

    values = [p["ndvi"] for p in time_series]
    mean_ndvi = sum(values) / len(values)

    mid = len(values) // 2
    first_half = sum(values[:mid]) / max(len(values[:mid]), 1)
    second_half = sum(values[mid:]) / max(len(values[mid:]), 1)
    diff = second_half - first_half

    if diff > 0.05:
        trend = "increasing"
    elif diff < -0.05:
        trend = "decreasing"
    else:
        trend = "stable"

    import statistics
    std_dev = statistics.stdev(values) if len(values) > 1 else 0
    anomaly_detected = False
    anomaly_details = None

    for point in time_series:
        if std_dev > 0 and abs(point["ndvi"] - mean_ndvi) > 2 * std_dev:
            anomaly_detected = True
            direction = "drop" if point["ndvi"] < mean_ndvi else "spike"
            anomaly_details = (
                f"Vegetation {direction} detected on {point['date']} "
                f"(NDVI={point['ndvi']:.3f}, mean={mean_ndvi:.3f})"
            )
            break

    for i in range(1, len(values)):
        if values[i] < values[i - 1] - 0.2:
            anomaly_detected = True
            anomaly_details = (
                f"Sudden vegetation loss between {time_series[i-1]['date']} "
                f"and {time_series[i]['date']} "
                f"(NDVI dropped from {values[i-1]:.3f} to {values[i]:.3f})"
            )
            break

    confidence = min(len(time_series) / 20, 1.0)

    return {
        "trend": trend,
        "mean_ndvi": round(mean_ndvi, 4),
        "min_ndvi": round(min(values), 4),
        "max_ndvi": round(max(values), 4),
        "anomaly_detected": anomaly_detected,
        "anomaly_details": anomaly_details,
        "confidence": round(confidence, 2),
        "data_points": len(time_series),
    }


def _classify_vegetation(mean_ndvi: float, project_type: str | None) -> dict:
    if mean_ndvi > 0.6:
        health = "Dense Vegetation"
        expected_for = ["redd+", "redd", "afforestation", "reforestation", "mangrove", "avoided deforestation"]
    elif mean_ndvi > 0.4:
        health = "Moderate Vegetation"
        expected_for = ["redd+", "afforestation", "reforestation", "mangrove", "cookstove", "biogas"]
    elif mean_ndvi > 0.2:
        health = "Sparse Vegetation"
        expected_for = ["solar", "wind", "cookstove", "clean water", "biogas", "methane capture"]
    elif mean_ndvi > 0.0:
        health = "Bare Soil / Very Sparse"
        expected_for = ["solar", "wind", "methane capture"]
    else:
        health = "Water / Non-vegetated"
        expected_for = ["blue carbon"]

    match = True
    mismatch_detail = None
    if project_type:
        pt_lower = project_type.lower()
        if not any(e in pt_lower for e in expected_for):
            match = False
            mismatch_detail = (
                f"NDVI indicates '{health}' (mean={mean_ndvi:.3f}), "
                f"which is unusual for a '{project_type}' project"
            )

    return {
        "health": health,
        "matches_project_type": match,
        "mismatch_detail": mismatch_detail,
    }


def _run_ndvi_sync(latitude: float, longitude: float, project_type: str | None) -> dict:
    if not _init_gee():
        return {"available": False, "error": "Google Earth Engine not configured"}

    end_date = datetime.utcnow()
    start_date = end_date - timedelta(days=730)

    time_series = _get_sentinel2_ndvi(
        latitude, longitude,
        start_date.strftime("%Y-%m-%d"),
        end_date.strftime("%Y-%m-%d"),
    )

    if not time_series:
        return {"available": False, "error": "No Sentinel-2 imagery available for this location/period"}

    analysis = _analyze_trend(time_series)
    classification = _classify_vegetation(analysis["mean_ndvi"], project_type)

    monthly = {}
    for point in time_series:
        month_key = point["date"][:7]
        if month_key not in monthly:
            monthly[month_key] = []
        monthly[month_key].append(point["ndvi"])

    monthly_series = [
        {"month": k, "ndvi": round(sum(v) / len(v), 4)}
        for k, v in sorted(monthly.items())
    ]

    return {
        "available": True,
        "mean_ndvi": analysis["mean_ndvi"],
        "min_ndvi": analysis["min_ndvi"],
        "max_ndvi": analysis["max_ndvi"],
        "ndvi_trend": analysis["trend"],
        "anomaly_detected": analysis["anomaly_detected"],
        "anomaly_details": analysis["anomaly_details"],
        "confidence": analysis["confidence"],
        "data_points": analysis["data_points"],
        "vegetation_health": classification["health"],
        "matches_project_type": classification["matches_project_type"],
        "vegetation_mismatch": classification["mismatch_detail"],
        "time_series": time_series,
        "monthly_series": monthly_series,
    }


async def run_ndvi_analysis(
    latitude: float | None,
    longitude: float | None,
    project_type: str | None = None,
) -> dict:
    if latitude is None or longitude is None:
        return {"available": False, "error": "No coordinates provided"}

    try:
        import asyncio
        result = await asyncio.to_thread(_run_ndvi_sync, latitude, longitude, project_type)
        return result
    except Exception as e:
        logger.error(f"NDVI analysis failed: {e}", exc_info=True)
        return {"available": False, "error": f"NDVI analysis failed: {str(e)[:200]}"}
