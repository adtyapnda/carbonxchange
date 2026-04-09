from models.schemas import (
    RegistryResult,
    DocumentResult,
    NewsResult,
    GeospatialResult,
    NDVIInput,
    Verdict,
)

WEIGHTS = {
    "registry": 0.30,
    "document": 0.25,
    "news": 0.25,
    "geospatial": 0.20,
}

WEIGHTS_WITH_NDVI = {
    "registry": 0.25,
    "document": 0.20,
    "news": 0.20,
    "geospatial": 0.15,
    "ndvi": 0.20,
}


def score_registry(results: list[RegistryResult]) -> float:
    if not results:
        return 50.0

    score = 100.0

    registered_on_any = any(r.is_registered for r in results)
    if not registered_on_any:
        score -= 50

    for result in results:
        if result.is_registered:
            pass
        if result.is_retired:
            score -= 25
        if result.double_counting_risk:
            score -= 30
        score -= len(result.red_flags) * 5

    return max(0, min(100, score))


def score_document(result: DocumentResult | None) -> float:
    if not result:
        return 50.0

    if result.details and "No document text" in result.details:
        return 40.0

    score = 100.0
    score -= result.greenwashing_score * 40

    if not result.calculation_consistent:
        score -= 20

    score -= len(result.contradictions) * 10

    vague_penalty = min(result.vague_language_count * 2, 15)
    score -= vague_penalty

    score -= len(result.red_flags) * 5

    return max(0, min(100, score))


def score_news(result: NewsResult | None) -> float:
    if not result:
        return 60.0

    score = 100.0

    if result.fraud_allegations:
        score -= 40

    if result.legal_disputes:
        score -= 20

    if result.regulatory_actions:
        score -= 25

    for controversy in result.controversies:
        severity = controversy.get("severity", "MEDIUM")
        trusted = controversy.get("trusted_source", False)

        if severity == "HIGH":
            score -= 15 if trusted else 10
        else:
            score -= 8 if trusted else 5

    if result.articles_found > 0 and len(result.controversies) == 0:
        score = min(score + 5, 100)

    return max(0, min(100, score))


def score_geospatial(result: GeospatialResult | None) -> float:
    if not result:
        return 50.0

    score = 100.0

    if not result.land_use_match:
        score -= 35

    for flag in result.red_flags:
        if "INCOMPATIBLE" in flag:
            score -= 20
        elif "mismatch" in flag.lower():
            score -= 15
        elif "ocean" in flag.lower() or "water body" in flag.lower():
            score -= 40
        else:
            score -= 5

    return max(0, min(100, score))


def score_ndvi(ndvi: NDVIInput | None) -> float:
    if not ndvi:
        return 50.0

    if ndvi.mean_ndvi is not None and ndvi.mean_ndvi < 0.1:
        return max(0, 10 + (ndvi.mean_ndvi * 100))

    score = 70.0

    if ndvi.anomaly_detected:
        score -= 25

    if ndvi.ndvi_trend == "decreasing":
        score -= 20
    elif ndvi.ndvi_trend == "increasing":
        score += 10
    elif ndvi.ndvi_trend == "stable":
        score += 5

    if ndvi.mean_ndvi is not None:
        if ndvi.mean_ndvi < 0.2:
            score -= 25
        elif ndvi.mean_ndvi < 0.4:
            score -= 10
        elif ndvi.mean_ndvi > 0.6:
            score += 15

    if ndvi.confidence is not None:
        score = score * ndvi.confidence + 50 * (1 - ndvi.confidence)

    return max(0, min(100, score))


def determine_verdict(score: int) -> Verdict:
    if score >= 70:
        return Verdict.VERIFIED
    elif score >= 40:
        return Verdict.SUSPICIOUS
    else:
        return Verdict.LIKELY_FRAUDULENT


def _groq_summary(
    score: int,
    verdict: Verdict,
    red_flags: list[str],
    registry_results: list[RegistryResult] | None,
    document_result: "DocumentResult | None",
    news_result: "NewsResult | None",
    geospatial_result: "GeospatialResult | None",
    has_ndvi: bool,
    ndvi_data: "NDVIInput | None",
) -> str | None:
    try:
        import os
        from dotenv import load_dotenv
        load_dotenv()
        from groq import Groq

        api_key = os.getenv("GROQ_API_KEY")
        if not api_key:
            return None

        client = Groq(api_key=api_key)

        registered = any(r.is_registered for r in (registry_results or []))
        reg_names = [r.registry_name for r in (registry_results or []) if r.is_registered]

        context = f"""Carbon credit verification results:
- Score: {score}/100, Verdict: {verdict.value}
- Red flags ({len(red_flags)}): {'; '.join(red_flags[:5]) if red_flags else 'None'}
- Registry: {'Registered on ' + ', '.join(reg_names) if registered else 'Not found on any registry'}
- Document: {document_result.details if document_result else 'No document analyzed'}
- News: {news_result.details if news_result else 'No news scanned'}
- Geospatial: {geospatial_result.details if geospatial_result else 'No geospatial check'}
- NDVI satellite: {'Incorporated (mean NDVI: ' + str(ndvi_data.mean_ndvi) + ', trend: ' + str(ndvi_data.ndvi_trend) + ')' if has_ndvi and ndvi_data else 'Not available'}"""

        response = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[{"role": "user", "content": f"You are a carbon credit verification analyst. Write a 2-3 sentence professional summary of these verification results. Be specific about findings. No filler words. No markdown. No bullet points. Plain text only.\n\n{context}"}],
            max_tokens=200,
            temperature=0.2,
        )
        return response.choices[0].message.content.strip()
    except Exception as e:
        import logging
        logging.getLogger(__name__).error(f"Groq summary generation failed: {e}")
        return None


def generate_summary(
    score: int,
    verdict: Verdict,
    red_flags: list[str],
    registry_results: list[RegistryResult] | None,
    has_ndvi: bool,
    document_result=None,
    news_result=None,
    geospatial_result=None,
    ndvi_data=None,
) -> str:
    ai_summary = _groq_summary(
        score, verdict, red_flags, registry_results,
        document_result, news_result, geospatial_result,
        has_ndvi, ndvi_data,
    )
    if ai_summary:
        return ai_summary

    registered = False
    if registry_results:
        registered = any(r.is_registered for r in registry_results)

    parts = []

    if verdict == Verdict.VERIFIED:
        parts.append(f"This project scores {score}/100 and passes verification checks.")
        if registered:
            registries = [r.registry_name for r in registry_results if r.is_registered]
            parts.append(f"It is registered on {', '.join(registries)}.")
    elif verdict == Verdict.SUSPICIOUS:
        parts.append(f"This project scores {score}/100 and raises concerns that warrant further investigation.")
        if red_flags:
            parts.append(f"Key issues include: {red_flags[0]}"
                + (f" and {len(red_flags) - 1} other flag(s)." if len(red_flags) > 1 else "."))
    else:
        parts.append(f"This project scores {score}/100 and shows strong indicators of being fraudulent or non-credible.")
        critical = [f for f in red_flags if any(kw in f.lower() for kw in ["fraud", "incompatible", "not found", "retired", "double"])]
        if critical:
            parts.append(f"Critical findings: {critical[0]}.")
        elif red_flags:
            parts.append(f"{len(red_flags)} red flags were identified across the analysis layers.")

    if has_ndvi:
        parts.append("Satellite vegetation analysis (NDVI) was incorporated into the scoring.")
    else:
        parts.append("No satellite NDVI data was provided; score is based on registry, document, news, and geospatial analysis.")

    return " ".join(parts)


def calculate_credibility(
    registry_results: list[RegistryResult] | None = None,
    document_result: DocumentResult | None = None,
    news_result: NewsResult | None = None,
    geospatial_result: GeospatialResult | None = None,
    ndvi_data: NDVIInput | None = None,
) -> tuple[int, Verdict, list[str], str]:
    reg_score = score_registry(registry_results or [])
    doc_score = score_document(document_result)
    news_score = score_news(news_result)
    geo_score = score_geospatial(geospatial_result)

    has_ndvi = ndvi_data is not None
    ndvi_score = score_ndvi(ndvi_data)

    weights = WEIGHTS_WITH_NDVI if has_ndvi else WEIGHTS

    final_score = (
        reg_score * weights["registry"]
        + doc_score * weights["document"]
        + news_score * weights["news"]
        + geo_score * weights["geospatial"]
    )
    if has_ndvi:
        final_score += ndvi_score * weights["ndvi"]

    final_score = round(final_score)

    all_red_flags = []
    if registry_results:
        for r in registry_results:
            all_red_flags.extend(r.red_flags)
    if document_result:
        all_red_flags.extend(document_result.red_flags)
    if news_result:
        all_red_flags.extend(news_result.red_flags)
    if geospatial_result:
        all_red_flags.extend(geospatial_result.red_flags)

    critical_overrides = False
    for flag in all_red_flags:
        flag_lower = flag.lower()
        if any(kw in flag_lower for kw in ["retired", "double counting", "fraud", "incompatible land use", "ocean"]):
            critical_overrides = True
            break

    if critical_overrides and final_score > 45:
        final_score = min(final_score, 45)

    if geo_score < 30 and has_ndvi and ndvi_score < 20:
        final_score = min(final_score, 35)
        all_red_flags.append("Physical evidence failure: both geospatial and satellite data contradict project claims")
    elif has_ndvi and ndvi_score < 15:
        final_score = min(final_score, 45)
        if "Satellite NDVI shows no/minimal vegetation" not in " ".join(all_red_flags):
            all_red_flags.append("Satellite NDVI shows no/minimal vegetation at project coordinates")

    verdict = determine_verdict(final_score)

    summary = generate_summary(
        final_score, verdict, all_red_flags, registry_results, has_ndvi,
        document_result=document_result,
        news_result=news_result,
        geospatial_result=geospatial_result,
        ndvi_data=ndvi_data,
    )

    return final_score, verdict, all_red_flags, summary
