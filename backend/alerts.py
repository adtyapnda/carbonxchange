from datetime import datetime

def detect_alerts(project_id: int, scan_id: int, new_report: dict, old_report: dict | None) -> list[dict]:
    if not old_report:
        return []

    alerts = []
    now = datetime.utcnow().isoformat()

    def make(alert_type, severity, message):
        alerts.append({
            "project_id": project_id,
            "scan_id": scan_id,
            "created_at": now,
            "alert_type": alert_type,
            "severity": severity,
            "message": message,
        })

    old_score = old_report.get("credibility_score", 0)
    new_score = new_report.get("credibility_score", 0)
    score_diff = new_score - old_score

    if score_diff <= -20:
        make("score_drop", "critical", f"Score dropped by {abs(score_diff)} points ({old_score} -> {new_score})")
    elif score_diff <= -10:
        make("score_drop", "warning", f"Score decreased by {abs(score_diff)} points ({old_score} -> {new_score})")
    elif score_diff >= 10:
        make("score_improvement", "info", f"Score improved by {score_diff} points ({old_score} -> {new_score})")

    old_verdict = old_report.get("verdict", "")
    new_verdict = new_report.get("verdict", "")
    if old_verdict != new_verdict:
        verdict_ranks = {"Verified": 3, "Suspicious": 2, "Likely Fraudulent": 1}
        old_rank = verdict_ranks.get(old_verdict, 0)
        new_rank = verdict_ranks.get(new_verdict, 0)
        if new_rank < old_rank:
            make("verdict_change", "critical", f"Verdict downgraded: {old_verdict} -> {new_verdict}")
        else:
            make("verdict_change", "info", f"Verdict upgraded: {old_verdict} -> {new_verdict}")

    old_reg = old_report.get("registry_result") or {}
    new_reg = new_report.get("registry_result") or {}

    if not old_reg.get("is_retired") and new_reg.get("is_retired"):
        make("credits_retired", "critical", "Credits have been RETIRED on the registry — cannot be resold")

    if old_reg.get("is_registered") != new_reg.get("is_registered"):
        if new_reg.get("is_registered"):
            make("registry_status_change", "info", "Project is now registered on the registry")
        else:
            make("registry_status_change", "warning", "Project is no longer found on the registry")

    if not old_reg.get("double_counting_risk") and new_reg.get("double_counting_risk"):
        make("double_counting", "critical", "Double-counting risk detected — claimed credits exceed registered volume")

    old_news = old_report.get("news_result") or {}
    new_news = new_report.get("news_result") or {}

    if not old_news.get("fraud_allegations") and new_news.get("fraud_allegations"):
        make("new_controversy", "critical", "Fraud allegations detected in news scan")
    if not old_news.get("legal_disputes") and new_news.get("legal_disputes"):
        make("new_controversy", "warning", "Legal disputes detected in news scan")
    if not old_news.get("regulatory_actions") and new_news.get("regulatory_actions"):
        make("new_controversy", "warning", "Regulatory actions detected in news scan")

    old_cont = len(old_news.get("controversies", []))
    new_cont = len(new_news.get("controversies", []))
    if new_cont > old_cont:
        make("new_controversy", "warning", f"{new_cont - old_cont} new controversies found since last scan")

    old_ndvi = old_report.get("ndvi_result") or {}
    new_ndvi = new_report.get("ndvi_result") or {}

    if new_ndvi.get("available") and old_ndvi.get("available"):
        if old_ndvi.get("ndvi_trend") != "decreasing" and new_ndvi.get("ndvi_trend") == "decreasing":
            make("ndvi_decline", "warning", "Vegetation trend changed to DECREASING")
        if not old_ndvi.get("anomaly_detected") and new_ndvi.get("anomaly_detected"):
            make("ndvi_decline", "warning", f"New NDVI anomaly detected: {new_ndvi.get('anomaly_details', 'unknown')}")
        old_mean = old_ndvi.get("mean_ndvi") or 0
        new_mean = new_ndvi.get("mean_ndvi") or 0
        if old_mean - new_mean > 0.1:
            make("ndvi_decline", "warning", f"Mean NDVI declined from {old_mean:.3f} to {new_mean:.3f}")

    return alerts
