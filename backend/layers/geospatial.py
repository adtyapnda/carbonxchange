import httpx
import logging
from models.schemas import GeospatialResult

logger = logging.getLogger(__name__)

OVERPASS_URL = "https://overpass-api.de/api/interpreter"
NOMINATIM_URL = "https://nominatim.openstreetmap.org/reverse"

PROJECT_TYPE_LANDUSE_MAP = {
    "redd+": ["forest", "wood", "meadow", "nature_reserve", "national_park", "conservation", "protected_area", "scrub", "wetland", "grass", "heath"],
    "redd": ["forest", "wood", "meadow", "nature_reserve", "national_park", "conservation", "protected_area", "scrub", "wetland"],
    "afforestation": ["forest", "wood", "farmland", "grass", "meadow", "scrub", "heath", "nature_reserve", "protected_area", "bare_rock", "sand"],
    "reforestation": ["forest", "wood", "farmland", "grass", "meadow", "scrub", "nature_reserve", "protected_area"],
    "avoided deforestation": ["forest", "wood", "nature_reserve", "national_park", "protected_area", "conservation"],
    "solar": ["solar", "industrial", "commercial", "farmland", "brownfield", "bare_rock", "sand", "scrub", "grass", "meadow", "reservoir", "water"],
    "wind": ["wind", "farmland", "industrial", "grass", "meadow", "scrub", "heath", "sand", "bare_rock"],
    "renewable energy": ["solar", "wind", "industrial", "commercial", "farmland", "grass", "meadow"],
    "cookstove": ["residential", "village", "hamlet", "town"],
    "clean water": ["residential", "village", "hamlet", "town"],
    "mangrove": ["forest", "wood", "wetland", "swamp", "marsh", "water", "coastline", "tidal", "riverbank", "bay", "beach", "mud", "nature_reserve", "national_park", "conservation", "protected_area"],
    "blue carbon": ["wetland", "swamp", "marsh", "water", "forest", "coastline", "tidal", "mud", "bay"],
    "peatland": ["wetland", "swamp", "marsh", "peat", "moor"],
    "biogas": ["farmland", "industrial", "residential", "village", "hamlet", "commercial"],
    "methane capture": ["landfill", "industrial", "farmland"],
    "clean transport": ["residential", "commercial", "industrial", "urban", "retail", "highway", "road", "railway", "village", "town", "city"],
    "clean industry": ["industrial", "commercial", "retail", "residential", "urban"],
    "ev": ["residential", "commercial", "industrial", "urban", "retail", "highway", "road"],
    "biochar": ["farmland", "industrial", "residential", "village", "commercial"],
    "vermicompost": ["farmland", "industrial", "residential", "landfill", "village"],
}

INCOMPATIBLE_LANDUSE = [
    "military", "quarry", "mining", "landfill",
    "construction", "railway",
]


async def reverse_geocode(lat: float, lon: float) -> dict:
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            params = {
                "lat": lat,
                "lon": lon,
                "format": "json",
                "zoom": 14,
                "addressdetails": 1,
            }
            headers = {
                "User-Agent": "CarbonXchange/1.0 (Carbon Credit Verification Platform)",
            }

            response = await client.get(NOMINATIM_URL, params=params, headers=headers)

            if response.status_code == 200:
                return response.json()

    except Exception as e:
        logger.error(f"Nominatim error: {e}")

    return {}


async def query_overpass_landuse(lat: float, lon: float, radius: int = 2000) -> list[dict]:
    features = []

    try:
        overpass_query = f"""
        [out:json][timeout:25];
        (
          way["landuse"](around:{radius},{lat},{lon});
          way["natural"](around:{radius},{lat},{lon});
          relation["landuse"](around:{radius},{lat},{lon});
          relation["boundary"="protected_area"](around:{radius},{lat},{lon});
          relation["boundary"="national_park"](around:{radius},{lat},{lon});
          way["power"="generator"](around:{radius},{lat},{lon});
          node["power"="generator"](around:{radius},{lat},{lon});
        );
        out tags;
        """

        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                OVERPASS_URL,
                data={"data": overpass_query},
                headers={"User-Agent": "CarbonXchange/1.0"},
            )

            if response.status_code == 200:
                data = response.json()
                elements = data.get("elements", [])

                for element in elements:
                    tags = element.get("tags", {})
                    feature = {
                        "type": element.get("type"),
                        "landuse": tags.get("landuse", ""),
                        "natural": tags.get("natural", ""),
                        "boundary": tags.get("boundary", ""),
                        "name": tags.get("name", ""),
                        "power": tags.get("power", ""),
                        "generator_source": tags.get("generator:source", ""),
                        "description": tags.get("description", ""),
                        "protection_title": tags.get("protection_title", ""),
                    }
                    features.append(feature)

    except Exception as e:
        logger.error(f"Overpass API error: {e}")

    return features


def classify_land_use(features: list[dict]) -> list[str]:
    land_uses = []

    for feature in features:
        if feature["landuse"]:
            land_uses.append(feature["landuse"])
        if feature["natural"]:
            land_uses.append(feature["natural"])
        if feature["boundary"]:
            land_uses.append(feature["boundary"])
        if feature["generator_source"]:
            land_uses.append(feature["generator_source"])
        if feature["protection_title"]:
            land_uses.append(feature["protection_title"])

    return land_uses


def check_consistency(detected_uses: list[str], project_type: str | None) -> tuple[bool, list[str]]:
    red_flags = []

    if not project_type:
        return True, ["No project type specified — cannot verify land use consistency"]

    project_type_lower = project_type.lower()

    expected_uses = []
    for key, uses in PROJECT_TYPE_LANDUSE_MAP.items():
        if key in project_type_lower:
            expected_uses.extend(uses)

    if not expected_uses:
        return True, [f"Project type '{project_type}' not in verification database"]

    if not detected_uses:
        red_flags.append("No land use data found at specified coordinates — location may be undeveloped or unmapped")
        return False, red_flags

    detected_lower = [d.lower() for d in detected_uses]
    matches = [e for e in expected_uses if any(e in d for d in detected_lower)]

    incompatible_found = [d for d in detected_lower if any(inc in d for inc in INCOMPATIBLE_LANDUSE)]

    if incompatible_found:
        red_flags.append(
            f"INCOMPATIBLE land use detected: {', '.join(set(incompatible_found))} — "
            f"inconsistent with {project_type} project"
        )
        return False, red_flags

    if not matches:
        red_flags.append(
            f"Land use mismatch: expected {', '.join(expected_uses[:5])} for {project_type} project, "
            f"but found: {', '.join(set(detected_lower[:10]))}"
        )
        return False, red_flags

    return True, red_flags


async def run_geospatial_check(
    latitude: float | None,
    longitude: float | None,
    project_type: str | None = None,
    country: str | None = None,
) -> GeospatialResult:
    if latitude is None or longitude is None:
        return GeospatialResult(
            land_use_match=True,
            details="No coordinates provided — geospatial check skipped",
            red_flags=["No project coordinates provided for geospatial verification"],
        )

    if not (-90 <= latitude <= 90) or not (-180 <= longitude <= 180):
        return GeospatialResult(
            land_use_match=False,
            details="Invalid coordinates provided",
            red_flags=["Invalid coordinates — cannot verify project location"],
        )

    import asyncio

    red_flags = []

    geocode_result, features = await asyncio.gather(
        reverse_geocode(latitude, longitude),
        query_overpass_landuse(latitude, longitude),
    )

    address = geocode_result.get("address", {})
    detected_country = address.get("country", "")
    location_name = geocode_result.get("display_name", "Unknown location")

    if country and detected_country:
        if country.lower() not in detected_country.lower() and detected_country.lower() not in country.lower():
            red_flags.append(
                f"Country mismatch: claimed '{country}' but coordinates point to '{detected_country}'"
            )

    osm_type = geocode_result.get("type", "")
    water_adjacent_types = ["mangrove", "blue carbon", "tidal", "coastal"]
    is_water_project = project_type and any(w in project_type.lower() for w in water_adjacent_types)
    if osm_type in ["ocean", "sea"] or "ocean" in location_name.lower():
        if not is_water_project:
            red_flags.append("Coordinates are in an ocean/water body — not valid project land")

    detected_uses = classify_land_use(features)

    land_use_match, consistency_flags = check_consistency(detected_uses, project_type)
    red_flags.extend(consistency_flags)

    nearby = []
    for f in features[:10]:
        parts = []
        if f["name"]:
            parts.append(f["name"])
        if f["landuse"]:
            parts.append(f"landuse={f['landuse']}")
        if f["natural"]:
            parts.append(f"natural={f['natural']}")
        if f["boundary"]:
            parts.append(f"boundary={f['boundary']}")
        if parts:
            nearby.append(" | ".join(parts))

    detected_label = ", ".join(set(detected_uses[:5])) if detected_uses else "Unknown/Unmapped"
    claimed_label = project_type if project_type else "Not specified"

    details = (
        f"Location: {location_name} | "
        f"Detected land use: {detected_label} | "
        f"OSM features found: {len(features)} | "
        f"Land use match: {'Yes' if land_use_match else 'NO'}"
    )

    return GeospatialResult(
        land_use_match=land_use_match,
        detected_land_use=detected_label,
        claimed_land_use=claimed_label,
        nearby_features=nearby[:10],
        red_flags=red_flags,
        details=details,
    )
