import httpx
from bs4 import BeautifulSoup
import re
import logging
from models.schemas import NewsResult
from urllib.parse import quote_plus

logger = logging.getLogger(__name__)

CONTROVERSY_KEYWORDS = [
    "fraud", "scam", "fake", "investigation", "lawsuit", "legal action",
    "regulatory action", "fine", "penalty", "violation", "accused",
    "alleged", "scandal", "controversy", "criticized", "complaint",
    "enforcement", "revoked", "suspended", "banned", "misleading",
    "greenwashing", "phantom credits", "junk credits", "worthless",
    "overestimate", "inflated", "fabricated", "questionable",
    "double counting", "double-counting", "human rights", "displacement",
    "deforestation", "illegal logging",
]

HIGH_SEVERITY_KEYWORDS = [
    "fraud", "scam", "criminal", "indictment", "SEC", "DOJ",
    "phantom credits", "fabricated", "money laundering",
]

TRUSTED_SOURCES = [
    "reuters.com", "bloomberg.com", "theguardian.com", "nytimes.com",
    "washingtonpost.com", "bbc.com", "bbc.co.uk", "propublica.org",
    "follow the money", "sourcematerial.org", "unearthed.greenpeace.org",
    "carbonbrief.org", "climatechangenews.com",
]


async def search_duckduckgo(query: str) -> list[dict]:
    results = []

    try:
        async with httpx.AsyncClient(timeout=20.0, follow_redirects=True) as client:
            url = f"https://html.duckduckgo.com/html/?q={quote_plus(query)}"
            headers = {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
            }

            response = await client.get(url, headers=headers)

            if response.status_code == 200:
                soup = BeautifulSoup(response.text, "html.parser")
                result_links = soup.find_all("a", class_="result__a")
                result_snippets = soup.find_all("a", class_="result__snippet")

                for i, link in enumerate(result_links[:10]):
                    title = link.get_text(strip=True)
                    href = link.get("href", "")
                    snippet = ""
                    if i < len(result_snippets):
                        snippet = result_snippets[i].get_text(strip=True)

                    results.append({
                        "title": title,
                        "url": href,
                        "snippet": snippet,
                    })

    except Exception as e:
        logger.error(f"DuckDuckGo search error: {e}")

    return results


async def search_news_api(query: str) -> list[dict]:
    results = []

    try:
        async with httpx.AsyncClient(timeout=20.0, follow_redirects=True) as client:
            url = f"https://news.google.com/rss/search?q={quote_plus(query)}&hl=en"
            headers = {
                "User-Agent": "CarbonXchange/1.0",
            }

            response = await client.get(url, headers=headers)

            if response.status_code == 200:
                soup = BeautifulSoup(response.text, "xml")
                items = soup.find_all("item")

                for item in items[:10]:
                    title = item.find("title")
                    link = item.find("link")
                    description = item.find("description")
                    pub_date = item.find("pubDate")

                    results.append({
                        "title": title.get_text(strip=True) if title else "",
                        "url": link.get_text(strip=True) if link else "",
                        "snippet": description.get_text(strip=True) if description else "",
                        "date": pub_date.get_text(strip=True) if pub_date else "",
                    })

    except Exception as e:
        logger.error(f"News RSS search error: {e}")

    return results


def analyze_results(results: list[dict], project_name: str, developer: str | None) -> dict:
    controversies = []
    fraud_allegations = False
    legal_disputes = False
    regulatory_actions = False
    red_flags = []

    for result in results:
        text = f"{result.get('title', '')} {result.get('snippet', '')}".lower()

        found_keywords = [kw for kw in CONTROVERSY_KEYWORDS if kw in text]

        if not found_keywords:
            continue

        high_severity = any(kw in text for kw in HIGH_SEVERITY_KEYWORDS)
        from_trusted_source = any(src in result.get("url", "").lower() for src in TRUSTED_SOURCES)

        severity = "HIGH" if (high_severity or from_trusted_source) else "MEDIUM"

        controversy = {
            "title": result.get("title", ""),
            "url": result.get("url", ""),
            "snippet": result.get("snippet", "")[:300],
            "keywords_found": found_keywords,
            "severity": severity,
            "trusted_source": from_trusted_source,
        }
        controversies.append(controversy)

        if any(kw in text for kw in ["fraud", "scam", "fabricated", "phantom", "fake"]):
            fraud_allegations = True
        if any(kw in text for kw in ["lawsuit", "legal action", "sued", "court"]):
            legal_disputes = True
        if any(kw in text for kw in ["regulatory", "SEC", "fine", "penalty", "enforcement", "revoked"]):
            regulatory_actions = True

        source_tag = " [TRUSTED SOURCE]" if from_trusted_source else ""
        flag = f"[{severity}]{source_tag} {result.get('title', 'Article')}: {', '.join(found_keywords[:3])}"
        red_flags.append(flag)

    return {
        "controversies": controversies,
        "fraud_allegations": fraud_allegations,
        "legal_disputes": legal_disputes,
        "regulatory_actions": regulatory_actions,
        "red_flags": red_flags,
    }


async def run_news_scan(
    project_name: str,
    developer: str | None = None,
) -> NewsResult:
    import asyncio

    all_results = []

    queries = [
        f'"{project_name}" carbon credit',
        f'"{project_name}" controversy OR fraud OR investigation',
    ]
    if developer:
        queries.append(f'"{developer}" carbon credit controversy OR fraud OR scandal')
        queries.append(f'"{developer}" carbon offset investigation')

    search_tasks = []
    for query in queries:
        search_tasks.append(search_duckduckgo(query))
        search_tasks.append(search_news_api(query))

    results_lists = await asyncio.gather(*search_tasks, return_exceptions=True)

    for result_list in results_lists:
        if isinstance(result_list, list):
            all_results.extend(result_list)

    seen_urls = set()
    unique_results = []
    for r in all_results:
        url = r.get("url", "")
        if url and url not in seen_urls:
            seen_urls.add(url)
            unique_results.append(r)

    analysis = analyze_results(unique_results, project_name, developer)

    details = (
        f"Searched {len(queries)} queries | "
        f"Found {len(unique_results)} results | "
        f"Controversies: {len(analysis['controversies'])} | "
        f"Fraud allegations: {analysis['fraud_allegations']} | "
        f"Legal disputes: {analysis['legal_disputes']} | "
        f"Regulatory actions: {analysis['regulatory_actions']}"
    )

    return NewsResult(
        articles_found=len(unique_results),
        controversies=analysis["controversies"],
        fraud_allegations=analysis["fraud_allegations"],
        legal_disputes=analysis["legal_disputes"],
        regulatory_actions=analysis["regulatory_actions"],
        red_flags=analysis["red_flags"],
        details=details,
    )
