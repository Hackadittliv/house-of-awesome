"""Datera sidornas egna källor med Git. Körs vid granskning, utanför Nextbygget."""
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CTA = "src/components/CtaLink.tsx"
LONGEVITY = "src/components/LongevityPage.tsx"

# De ursprungliga fasta adresserna och källorna utöver respektive page.tsx.
PAGES = {
    "/": [CTA],
    "/tjanster": ["src/components/ServiceCard.tsx"],
    "/medlemskap": [CTA, "content/memberships.json"],
    "/om": [CTA],
    "/powered-by": [CTA, "src/components/powered-by/PoweredByExplorer.tsx", "src/lib/powered-by.ts"],
    "/halsoambassador": [CTA],
    "/longevity-behandlingar": [CTA],
    "/funktionsmedicin": [CTA],
    "/behandlingar-och-samtal": [CTA, "src/lib/practitioners.ts"],
    "/awesome-protocol": [CTA],
    "/klinik-24-7": [CTA],
    "/event-och-lokaler": [CTA, "src/components/events/EventDetail.tsx", "src/lib/events.ts"],
    "/longevity-resor": [CTA],
    "/butik": [CTA, "src/components/giftcard/GiftCardForm.tsx"],
    "/zazen-scalar": [],
    "/besok": [CTA],
    "/behovsanalys": ["src/components/assessment/AssessmentExperience.tsx", "src/lib/assessment.ts"],
    "/faq": [CTA, "content/faq.json"],
    "/integritetspolicy": [],
    "/cookies": ["src/lib/consent.ts"],
}


def git(*args):
    return subprocess.check_output(["git", "--literal-pathspecs", *args], cwd=ROOT, text=True).strip()


def source_date(*files):
    for file in files:
        if not (ROOT / file).is_file():
            raise ValueError(f"Datumkälla saknas: {file}")
    return git("log", "-1", "--format=%as", "--", *files)


def section_date(*sections):
    ranges = [arg for section in sections for arg in ("-L", section)]
    return git("log", "-1", "--no-patch", "--format=%as", *ranges)


def record_dates(project, *files):
    """En ändrad eller borttagen post daterar endast de sidor där den används."""
    dates, previous = {}, {}
    revisions = git("log", "--reverse", "--first-parent", "--format=%H %as", "--", *files)
    for revision in revisions.splitlines():
        commit, day = revision.split()
        current = project(*(json.loads(git("show", f"{commit}:{file}")) for file in files))
        for path in previous.keys() | current.keys():
            if previous.get(path) != current.get(path):
                dates[path] = day
        previous = current
    return dates


def fields(data, *names):
    return tuple(data.get(name) for name in names)


def site_sources(site):
    return {
        "graph": (
            fields(site, "name", "formerName", "sameAs", "description", "url"),
            fields(site.get("address", {}), "street", "postalCode", "city", "region", "country"),
            fields(site.get("contact", {}), "phone", "email"),
            fields(site.get("operator", {}), "url", "legalName", "orgNr", "sameAs"),
        ),
        "locale": site.get("locale"),
        "/": fields(site.get("booking", {}), "base", "utmSource", "utmMedium", "utmCampaign"),
    }


def catalog_sources(rows, snapshot):
    # Samma bokningsurval och ordning som getServices vid respektive revision.
    events = {event["slug"]: event for event in snapshot["services"]}
    bookable = [row for row in rows if row["kind"] == "bookable" and row["slug"] in events]
    bookable.sort(key=lambda row: events[row["slug"]]["sort_order"])
    inquiry = [row for row in rows if row["kind"] == "inquiry" or row["slug"] not in events]
    sources = {"graph": [], "/tjanster": []}
    for row in bookable + inquiry:
        slug = row["slug"]
        event = events.get(slug, {}) if row["kind"] == "bookable" else {}
        sources["graph"].append((slug, row["name"]))
        sources["/tjanster"].append((fields(row, "slug", "kind", "name", "lead", "durationLabel"),
                                     fields(event, "duration_minutes", "price_label_sv"), bool(event)))
        sources["/tjanster/" + slug] = (row, fields(event, "duration_minutes", "price_label_sv", "location_type"))
    return sources


def graph_date():
    # Bara koden som skapar grafen och skriver ut den i rotlayouten.
    return section_date(
        "/^export const BUSINESS_ID/,+1:src/lib/seo.ts",
        "/^const ORGANIZATION_ID/,+1:src/lib/seo.ts",
        "/^export function businessJsonLd(/,/^}/:src/lib/seo.ts",
        "/<JsonLd data={businessJsonLd()/,+1:src/app/layout.tsx",
        "/^export function JsonLd(/,/^}/:src/components/JsonLd.tsx",
        "/^export function getServices(/,/^}/:src/lib/content.ts",
        "/^  name:/,+1:src/lib/rebecca.ts",
        "/^  service:/,+1:src/lib/rebecca.ts",
        "/^  options:/,/^  ],/:src/lib/rebecca.ts",
        "/^  requestPath:/,+1:src/lib/rebecca.ts",
    )


def sitemap_dates():
    if git("rev-parse", "--is-shallow-repository") != "false":
        raise ValueError("Granskningen av ändringsdatum kräver full Git historik")
    site = record_dates(site_sources, "content/site.json")
    metadata_code = section_date("/^export const siteUrl/,+1:src/lib/seo.ts",
                                 "/^export function pageMetadata(/,/^}/:src/lib/seo.ts")
    meta = max(metadata_code, site["locale"])
    image = source_date("src/app/opengraph-image.jpg", "src/app/opengraph-image.alt.txt")
    image_meta = section_date("/^export const DEFAULT_OG_IMAGE/,/^};/:src/lib/seo.ts")
    pages = dict(PAGES)
    longevity_file = "content/longevity.json"
    longevity_dates = record_dates(lambda data: {item["path"]: item for item in data.values()}, longevity_file)
    for item in json.loads((ROOT / longevity_file).read_text()).values():
        pages[item["path"]] = [LONGEVITY, CTA, "src/lib/longevity.ts"]
    dates = {}
    for path, extra in pages.items():
        page = str(Path("src/app") / path.strip("/") / "page.tsx")
        dates[path] = max(meta, image, image_meta, source_date(page, *extra),
                          longevity_dates.get(path, ""), site.get(path, ""))

    template = source_date("src/app/tjanster/[slug]/page.tsx", "src/app/tjanster/[slug]/opengraph-image.tsx",
                           "src/lib/og.tsx", "src/assets/og-logo-liggande-guld.png", "src/assets/og-bakgrund.jpg", CTA)
    copy_file = "content/services.json"
    services = json.loads((ROOT / copy_file).read_text())
    catalog = record_dates(catalog_sources, copy_file, "content/services.snapshot.json")
    dates["/tjanster"] = max(dates["/tjanster"], catalog["/tjanster"])
    for service in services:
        path = "/tjanster/" + service["slug"]
        dates[path] = max(template, meta, catalog[path])

    graph = max(graph_date(), site["graph"], catalog["graph"])
    return {path: max(day, graph) for path, day in dates.items()}
