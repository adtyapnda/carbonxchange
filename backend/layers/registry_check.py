import httpx
from bs4 import BeautifulSoup
from models.schemas import RegistryResult
import logging
import re

logger = logging.getLogger(__name__)

VERRA_SEARCH_URL = "https://registry.verra.org/app/search/VCS"
VERRA_API_URL = "https://registry.verra.org/uiapi/resource/resource/search"
GOLD_STANDARD_URL = "https://registry.goldstandard.org/projects"
ACR_URL = "https://acr2.apx.com/mymodule/reg/prjsearchlistingaction.asp"


async def check_verra(project_name: str, registry_id: str | None, claimed_credits: float | None) -> RegistryResult:
    red_flags = []
    details_parts = []

    try:
        async with httpx.AsyncClient(timeout=30.0, follow_redirects=True) as client:
            headers = {
                "Content-Type": "application/json",
                "User-Agent": "CarbonXchange/1.0 (Carbon Credit Verification Platform)",
            }

            payload = {"program": "VCS"}

            search_id = None
            if registry_id:
                search_id = registry_id.replace("VCS-", "").replace("VCS", "").strip()
                if search_id.isdigit():
                    payload["resourceIdentifier"] = search_id

            if "resourceIdentifier" not in payload and project_name:
                payload["resourceName"] = project_name

            api_url = f"{VERRA_API_URL}?$skip=0&$top=10&$count=true"

            response = await client.post(
                api_url,
                json=payload,
                headers=headers,
            )

            if response.status_code == 200:
                data = response.json()
                records = data.get("value", [])

                if isinstance(records, list) and len(records) > 0:
                    best_match = None
                    for record in records:
                        record_id = str(record.get("resourceIdentifier", ""))
                        record_name = record.get("resourceName", "")

                        if search_id and search_id == record_id:
                            best_match = record
                            break
                        if project_name and project_name.lower() in record_name.lower():
                            best_match = record
                            break

                    if not best_match and records:
                        best_match = records[0]

                    if best_match:
                        registered_credits = best_match.get("estAnnualEmissionReductions", 0) or 0
                        status = best_match.get("resourceStatus", "Unknown")
                        is_registered_status = status.lower() in ("registered",)
                        is_retired = "retired" in status.lower()
                        is_inactive = status.lower() in ("inactive", "withdrawn")

                        double_counting = False
                        if claimed_credits and registered_credits:
                            ratio = claimed_credits / max(registered_credits, 1)
                            if ratio > 1.1:
                                red_flags.append(
                                    f"Claimed credits ({claimed_credits:,.0f} tCO2e) exceed "
                                    f"registered amount ({registered_credits:,.0f} tCO2e) by {((ratio - 1) * 100):.0f}%"
                                )
                                double_counting = True
                            elif ratio < 0.5:
                                red_flags.append(
                                    f"Claimed credits ({claimed_credits:,.0f}) are significantly less "
                                    f"than registered ({registered_credits:,.0f}) — possible partial retirement"
                                )

                        if is_retired:
                            red_flags.append("Credits have been RETIRED — cannot be resold or reclaimed")
                        if is_inactive:
                            red_flags.append(f"Project status is '{status}' — project may no longer be active")

                        registry_name_returned = best_match.get("resourceName", "")
                        registry_proponent = best_match.get("proponent", "")
                        country = best_match.get("country", "N/A")
                        methodology = best_match.get("protocols", "N/A")

                        if project_name and registry_name_returned:
                            name_words = set(project_name.lower().split())
                            reg_words = set(registry_name_returned.lower().split())
                            overlap = name_words & reg_words
                            if len(overlap) < 2 and project_name.lower() not in registry_name_returned.lower():
                                red_flags.append(
                                    f"Name mismatch: submitted '{project_name}' but registry shows '{registry_name_returned}'"
                                )
                        details_parts.append(
                            f"Found on Verra VCS: {best_match.get('resourceName', 'N/A')} "
                            f"(ID: {best_match.get('resourceIdentifier', 'N/A')}) | "
                            f"Status: {status} | Est. Annual Reductions: {registered_credits:,.0f} tCO2e | "
                            f"Country: {country} | Methodology: {methodology}"
                        )

                        return RegistryResult(
                            registry_name="Verra VCS",
                            is_registered=True,
                            registered_credits=registered_credits,
                            status=status,
                            is_retired=is_retired,
                            double_counting_risk=double_counting,
                            details=" | ".join(details_parts),
                            red_flags=red_flags,
                        )

                details_parts.append(f"Project '{registry_id or project_name}' NOT found in Verra VCS registry")
                red_flags.append("Project not found in Verra VCS registry")

            else:
                details_parts.append(f"Verra API returned status {response.status_code}")
                red_flags.append(f"Could not verify with Verra (HTTP {response.status_code})")

    except httpx.TimeoutException:
        details_parts.append("Verra registry search timed out")
        red_flags.append("Verra registry verification timed out — manual check required")
    except Exception as e:
        logger.error(f"Verra check error: {e}")
        details_parts.append(f"Verra check encountered an error: {str(e)[:100]}")
        red_flags.append("Verra registry check failed — manual verification needed")

    return RegistryResult(
        registry_name="Verra VCS",
        is_registered=False,
        details=" | ".join(details_parts),
        red_flags=red_flags,
    )


async def check_gold_standard(project_name: str, registry_id: str | None, claimed_credits: float | None) -> RegistryResult:
    red_flags = []
    details_parts = []

    try:
        async with httpx.AsyncClient(timeout=30.0, follow_redirects=True) as client:
            search_term = registry_id if registry_id else project_name
            params = {"q": search_term}
            headers = {
                "User-Agent": "CarbonXchange/1.0 (Carbon Credit Verification Platform)",
            }

            response = await client.get(
                f"{GOLD_STANDARD_URL}",
                params=params,
                headers=headers,
            )

            if response.status_code == 200:
                soup = BeautifulSoup(response.text, "html.parser")

                project_elements = soup.find_all(
                    ["div", "tr", "a"],
                    string=re.compile(re.escape(project_name[:30]), re.IGNORECASE) if project_name else None,
                )

                if project_elements:
                    details_parts.append(f"Potential match found on Gold Standard for '{search_term}'")
                    return RegistryResult(
                        registry_name="Gold Standard",
                        is_registered=True,
                        details=" | ".join(details_parts),
                        red_flags=red_flags,
                    )

                api_response = await client.get(
                    "https://registry.goldstandard.org/api/projects",
                    params={"keyword": search_term, "limit": 5},
                    headers=headers,
                )

                if api_response.status_code == 200:
                    try:
                        data = api_response.json()
                        projects = data if isinstance(data, list) else data.get("data", data.get("projects", []))

                        for proj in projects:
                            name = proj.get("name", proj.get("title", ""))
                            if project_name.lower() in name.lower():
                                gs_credits = proj.get("estimatedAnnualEmissionReductions", 0)
                                gs_status = proj.get("status", "Unknown")

                                if claimed_credits and gs_credits and claimed_credits > gs_credits * 1.1:
                                    red_flags.append(
                                        f"Claimed credits exceed Gold Standard registered amount"
                                    )

                                details_parts.append(
                                    f"Found on Gold Standard: {name} | Status: {gs_status}"
                                )
                                return RegistryResult(
                                    registry_name="Gold Standard",
                                    is_registered=True,
                                    registered_credits=gs_credits if gs_credits else None,
                                    status=gs_status,
                                    details=" | ".join(details_parts),
                                    red_flags=red_flags,
                                )
                    except Exception:
                        pass

                details_parts.append(f"Project '{search_term}' not found on Gold Standard")
            else:
                details_parts.append(f"Gold Standard returned status {response.status_code}")

    except Exception as e:
        logger.error(f"Gold Standard check error: {e}")
        details_parts.append(f"Gold Standard check error: {str(e)[:100]}")

    return RegistryResult(
        registry_name="Gold Standard",
        is_registered=False,
        details=" | ".join(details_parts),
        red_flags=red_flags,
    )


async def check_acr(project_name: str, registry_id: str | None, claimed_credits: float | None) -> RegistryResult:
    red_flags = []
    details_parts = []

    try:
        async with httpx.AsyncClient(timeout=30.0, follow_redirects=True) as client:
            search_term = registry_id if registry_id else project_name
            headers = {
                "User-Agent": "CarbonXchange/1.0 (Carbon Credit Verification Platform)",
            }

            response = await client.get(
                ACR_URL,
                params={"Search": search_term},
                headers=headers,
            )

            if response.status_code == 200:
                soup = BeautifulSoup(response.text, "html.parser")
                rows = soup.find_all("tr")

                for row in rows:
                    cells = row.find_all("td")
                    row_text = " ".join(c.get_text(strip=True) for c in cells)

                    if project_name.lower() in row_text.lower() or (
                        registry_id and registry_id in row_text
                    ):
                        details_parts.append(f"Found on ACR: {row_text[:200]}")
                        return RegistryResult(
                            registry_name="ACR (American Carbon Registry)",
                            is_registered=True,
                            details=" | ".join(details_parts),
                            red_flags=red_flags,
                        )

                details_parts.append(f"Project '{search_term}' not found on ACR")
            else:
                details_parts.append(f"ACR returned status {response.status_code}")

    except Exception as e:
        logger.error(f"ACR check error: {e}")
        details_parts.append(f"ACR check error: {str(e)[:100]}")

    return RegistryResult(
        registry_name="ACR (American Carbon Registry)",
        is_registered=False,
        details=" | ".join(details_parts),
        red_flags=red_flags,
    )


async def run_registry_check(
    project_name: str,
    registry_id: str | None = None,
    claimed_credits: float | None = None,
) -> list[RegistryResult]:
    import asyncio

    results = await asyncio.gather(
        check_verra(project_name, registry_id, claimed_credits),
        check_gold_standard(project_name, registry_id, claimed_credits),
        check_acr(project_name, registry_id, claimed_credits),
        return_exceptions=True,
    )

    final_results = []
    for r in results:
        if isinstance(r, Exception):
            logger.error(f"Registry check exception: {r}")
            final_results.append(
                RegistryResult(
                    registry_name="Unknown",
                    is_registered=False,
                    details=f"Error: {str(r)[:200]}",
                    red_flags=["Registry check failed with exception"],
                )
            )
        else:
            final_results.append(r)

    return final_results
