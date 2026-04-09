import re
import os
import json
import logging
import asyncio
from models.schemas import DocumentResult

logger = logging.getLogger(__name__)

_groq_client = None


def _get_groq():
    global _groq_client
    if _groq_client is None:
        try:
            from dotenv import load_dotenv
            load_dotenv()
            from groq import Groq
            api_key = os.getenv("GROQ_API_KEY")
            if api_key:
                _groq_client = Groq(api_key=api_key)
                logger.info("Groq AI initialized for document analysis")
            else:
                logger.warning("GROQ_API_KEY not set — AI analysis disabled")
        except Exception as e:
            logger.error(f"Failed to init Groq: {e}")
    return _groq_client


GREENWASHING_PHRASES = [
    "carbon neutral", "net zero", "100% green", "zero emissions",
    "completely sustainable", "eco-friendly", "planet-positive",
    "climate positive", "fully offset", "carbon negative",
    "eliminates all emissions", "no environmental impact",
]

VAGUE_PATTERNS = [
    r"\bsignificant(?:ly)?\b.*\breduction",
    r"\bsubstantial\b.*\bimpact",
    r"\bconsiderable\b.*\bbenefits?",
    r"\bup to \d+%",
    r"\bapproximate(?:ly)?\b",
    r"\bestimate[ds]?\b.*\bpotential",
    r"\bcould (?:potentially|possibly)\b",
    r"\bmay (?:help|reduce|contribute)\b",
    r"\bin the region of\b",
    r"\bworld[- ]?class\b",
    r"\bstate[- ]?of[- ]?the[- ]?art\b",
    r"\bbest[- ]?in[- ]?class\b",
    r"\bindustry[- ]?leading\b",
    r"\bgroundbreaking\b",
    r"\bpioneering\b",
    r"\brevolutionary\b",
]

CONTRADICTION_PAIRS = [
    (r"no deforestation", r"(?:clear[- ]?cut|logging|timber harvest)"),
    (r"pristine (?:forest|land)", r"(?:degraded|previously developed|brownfield)"),
    (r"community (?:support|consent|benefit)", r"(?:displacement|relocation|opposition|protest)"),
    (r"(?:increase|growing) forest cover", r"(?:decrease|declining|loss of) (?:forest|canopy|tree)"),
    (r"voluntary (?:participation|consent)", r"(?:mandatory|required|forced|compelled)"),
    (r"additionality (?:demonstrated|proven|clear)", r"(?:would have occurred|business as usual|already planned)"),
    (r"permanent (?:reduction|sequestration|storage)", r"(?:temporary|reversible|time-limited|non-permanent)"),
]

CARBON_CALC_PATTERNS = [
    r"(\d[\d,.]*)\s*(?:t(?:onnes?)?|mt)\s*(?:of\s*)?CO2(?:e|eq)?",
    r"(?:emission\s*reductions?|sequestration|avoidance)\s*(?:of\s*)?(\d[\d,.]*)",
    r"(\d[\d,.]*)\s*(?:hectares?|ha|acres?)\s*(?:of\s*)?(?:forest|land|area)",
    r"(\d[\d,.]*)\s*(?:tCO2e?|tCER|VCU|CER)\s*/?\s*(?:year|yr|annum|ha)",
]


def extract_numbers(text: str) -> list[dict]:
    numbers = []

    for pattern in CARBON_CALC_PATTERNS:
        matches = re.finditer(pattern, text, re.IGNORECASE)
        for match in matches:
            try:
                value_str = match.group(1).replace(",", "")
                value = float(value_str)
                numbers.append({
                    "value": value,
                    "context": text[max(0, match.start() - 50):match.end() + 50].strip(),
                    "raw": match.group(0),
                })
            except (ValueError, IndexError):
                continue

    return numbers


def check_calculation_consistency(numbers: list[dict], claimed_credits: float | None) -> tuple[bool, list[str]]:
    flags = []

    if not numbers:
        return True, []

    co2_values = [n["value"] for n in numbers if n["value"] > 100]

    if len(co2_values) >= 2:
        for i in range(len(co2_values)):
            for j in range(i + 1, len(co2_values)):
                ratio = max(co2_values[i], co2_values[j]) / max(min(co2_values[i], co2_values[j]), 1)
                if ratio > 100:
                    flags.append(
                        f"Internal inconsistency: document states both "
                        f"{co2_values[i]:,.0f} and {co2_values[j]:,.0f} — "
                        f"a {ratio:.0f}x discrepancy"
                    )

    if claimed_credits and co2_values:
        for val in co2_values:
            if val > 1000:
                ratio = claimed_credits / max(val, 1)
                if ratio > 5 or ratio < 0.2:
                    flags.append(
                        f"Claimed credits ({claimed_credits:,.0f}) vs document value "
                        f"({val:,.0f}) — {ratio:.1f}x difference"
                    )

    consistent = len(flags) == 0
    return consistent, flags


def detect_greenwashing(text: str) -> tuple[float, list[str]]:
    text_lower = text.lower()
    found_phrases = []

    for phrase in GREENWASHING_PHRASES:
        if phrase in text_lower:
            found_phrases.append(phrase)

    vague_count = 0
    for pattern in VAGUE_PATTERNS:
        matches = re.findall(pattern, text_lower)
        vague_count += len(matches)
        for match in matches[:2]:
            found_phrases.append(f"Vague: '{match}'")

    word_count = len(text.split())
    if word_count == 0:
        return 0.0, []

    raw_score = (len(found_phrases) * 3 + vague_count) / max(word_count / 100, 1)
    normalized_score = min(raw_score / 10, 1.0)

    return normalized_score, found_phrases


def detect_contradictions(text: str) -> list[str]:
    contradictions = []
    text_lower = text.lower()

    for pattern_a, pattern_b in CONTRADICTION_PAIRS:
        match_a = re.search(pattern_a, text_lower)
        match_b = re.search(pattern_b, text_lower)

        if match_a and match_b:
            ctx_a = text[max(0, match_a.start() - 30):match_a.end() + 30].strip()
            ctx_b = text[max(0, match_b.start() - 30):match_b.end() + 30].strip()
            contradictions.append(
                f"Contradiction: '{ctx_a}' vs '{ctx_b}'"
            )

    return contradictions


def check_methodology_keywords(text: str, methodology: str | None) -> list[str]:
    flags = []

    if not methodology:
        meth_patterns = [
            r"VM\d{4}", r"AMS[- ]?[IVX]+", r"ACM\d{4}",
            r"AR[- ]?AM\d+", r"CDM[- ]?methodology",
        ]
        found_any = False
        for p in meth_patterns:
            if re.search(p, text, re.IGNORECASE):
                found_any = True
                break

        if not found_any and len(text) > 500:
            flags.append("No recognized carbon methodology referenced in documentation")
        return flags

    if methodology.lower() not in text.lower():
        flags.append(f"Stated methodology '{methodology}' not found in document text")

    return flags


async def _groq_analyze(text: str, claimed_credits: float | None, methodology: str | None) -> dict | None:
    client = _get_groq()
    if not client:
        return None

    prompt = f"""You are a carbon credit verification expert. Analyze this Project Design Document (PDD) excerpt for a carbon offset project.

Claimed credits: {f'{claimed_credits:,.0f} tCO2e' if claimed_credits else 'Not specified'}
Stated methodology: {methodology or 'Not specified'}

Document text:
---
{text[:4000]}
---

Analyze for:
1. Greenwashing — vague claims, unsubstantiated promises, marketing language without data
2. Calculation consistency — do the numbers add up? Any order-of-magnitude errors?
3. Contradictions — statements that conflict with each other
4. Methodology adherence — does the project follow its stated methodology?
5. Red flags — anything suspicious (inflated baselines, unrealistic projections, missing additionality)

Return ONLY valid JSON (no markdown, no code blocks, no explanation):
{{"greenwashing_score": 0.0, "greenwashing_phrases": [], "calculation_consistent": true, "calculation_issues": [], "contradictions": [], "vague_language_count": 0, "red_flags": [], "methodology_concerns": [], "ai_summary": ""}}"""

    try:
        def _call():
            return client.chat.completions.create(
                model="llama-3.1-8b-instant",
                messages=[{"role": "user", "content": prompt}],
                max_tokens=1024,
                temperature=0.1,
            )
        response = await asyncio.to_thread(_call)
        raw = response.choices[0].message.content.strip()
        if "```" in raw:
            raw = raw.split("```")[1]
            if raw.startswith("json"):
                raw = raw[4:]
        return json.loads(raw)
    except Exception as e:
        logger.error(f"Groq document analysis failed: {e}")
        return None


async def run_document_analysis(
    document_text: str | None,
    claimed_credits: float | None = None,
    methodology: str | None = None,
) -> DocumentResult:
    if not document_text or len(document_text.strip()) < 50:
        return DocumentResult(
            details="No document text provided or text too short for analysis",
            red_flags=["No project documentation provided for analysis"],
        )

    red_flags = []

    greenwashing_score, flagged_phrases = detect_greenwashing(document_text)
    numbers = extract_numbers(document_text)
    calc_consistent, calc_flags = check_calculation_consistency(numbers, claimed_credits)
    contradictions = detect_contradictions(document_text)
    meth_flags = check_methodology_keywords(document_text, methodology)

    vague_count = 0
    for pattern in VAGUE_PATTERNS:
        vague_count += len(re.findall(pattern, document_text.lower()))

    ai_result = await _groq_analyze(document_text, claimed_credits, methodology)

    ai_analyzed = False
    if ai_result:
        ai_analyzed = True
        logger.info("Groq AI document analysis succeeded — merging results")

        ai_gw = ai_result.get("greenwashing_score", greenwashing_score)
        greenwashing_score = ai_gw * 0.7 + greenwashing_score * 0.3

        ai_phrases = ai_result.get("greenwashing_phrases", [])
        flagged_phrases = list(set(flagged_phrases + ai_phrases))[:20]

        if not ai_result.get("calculation_consistent", True):
            calc_consistent = False
            for issue in ai_result.get("calculation_issues", []):
                if issue not in calc_flags:
                    calc_flags.append(issue)

        ai_contradictions = ai_result.get("contradictions", [])
        contradictions = list(set(contradictions + ai_contradictions))

        ai_vague = ai_result.get("vague_language_count", 0)
        vague_count = max(vague_count, ai_vague)

        ai_flags = ai_result.get("red_flags", [])
        for f in ai_flags:
            if f not in red_flags:
                red_flags.append(f)

        for concern in ai_result.get("methodology_concerns", []):
            if concern not in red_flags:
                red_flags.append(concern)

    if greenwashing_score > 0.3:
        red_flags.append(f"High greenwashing language score: {greenwashing_score:.2f}/1.00")
    elif greenwashing_score > 0.15:
        red_flags.append(f"Moderate greenwashing language detected: {greenwashing_score:.2f}/1.00")

    red_flags.extend(calc_flags)
    for c in contradictions:
        if c not in red_flags:
            red_flags.append(c)
    red_flags.extend(meth_flags)

    engine = "Groq AI + rule-based NLP" if ai_analyzed else "Rule-based NLP"
    ai_summary = ai_result.get("ai_summary", "") if ai_result else ""
    details = (
        f"Engine: {engine} | "
        f"Analyzed {len(document_text.split())} words | "
        f"Greenwashing: {greenwashing_score:.2f} | "
        f"Claims: {len(numbers)} | "
        f"Vague: {vague_count} | "
        f"Contradictions: {len(contradictions)}"
    )
    if ai_summary:
        details += f" | AI: {ai_summary}"

    return DocumentResult(
        greenwashing_score=greenwashing_score,
        calculation_consistent=calc_consistent,
        vague_language_count=vague_count,
        contradictions=contradictions,
        flagged_phrases=flagged_phrases[:20],
        red_flags=red_flags,
        details=details,
    )
