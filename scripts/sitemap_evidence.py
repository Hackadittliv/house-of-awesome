"""Datera sidornas egna källor med Git. Körs vid granskning, utanför Nextbygget."""
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CTA = "src/components/CtaLink.tsx"
LONGEVITY = "src/components/LongevityPage.tsx"

# De ursprungliga fasta adresserna och källorna utöver respektive page.tsx.
# Husets identitet gäller startsidan. Gemensam navigering daterar inte om varje sida.
PAGES = {
    "/": ["content/site.json", "src/lib/seo.ts"],
    "/tjanster": ["src/components/ServiceCard.tsx"],
    "/medlemskap": [CTA, "content/memberships.json"],
    "/om": [CTA],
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


def record_dates(file, project):
    """En ändrad eller borttagen post daterar endast de sidor där den används."""
    dates, previous = {}, {}
    revisions = git("log", "--reverse", "--topo-order", "--format=%H %as", "--", file)
    for revision in revisions.splitlines():
        commit, day = revision.split()
        current = project(json.loads(git("show", f"{commit}:{file}")))
        for path in previous.keys() | current.keys():
            if previous.get(path) != current.get(path):
                dates[path] = day
        previous = current
    return dates


def service_copy(rows):
    pages = {"/tjanster/" + row["slug"]: row for row in rows}
    fields = ("slug", "kind", "name", "lead", "durationLabel")
    pages["/tjanster"] = [tuple(row.get(field) for field in fields) for row in rows]
    return pages


def booking_catalog(data, bookable):
    rows = sorted((row for row in data["services"] if row["slug"] in bookable), key=lambda row: row["sort_order"])
    pages = {"/tjanster/" + row["slug"]: (row["duration_minutes"], row["price_label_sv"], row["location_type"])
             for row in rows}
    pages["/tjanster"] = [(row["slug"], row["duration_minutes"], row["price_label_sv"]) for row in rows]
    return pages


def sitemap_dates():
    if git("rev-parse", "--is-shallow-repository") != "false":
        raise ValueError("Granskningen av ändringsdatum kräver full Git historik")
    meta = git("log", "-1", "--no-patch", "--format=%as",
               "-L", "/^export function pageMetadata(/,/^}/:src/lib/seo.ts")
    image = source_date("src/app/opengraph-image.jpg", "src/app/opengraph-image.alt.txt")
    image_meta = git("log", "-1", "--no-patch", "--format=%as",
                     "-L", "/^export const DEFAULT_OG_IMAGE/,/^};/:src/lib/seo.ts")
    pages = dict(PAGES)
    longevity_file = "content/longevity.json"
    longevity_dates = record_dates(longevity_file, lambda data: {item["path"]: item for item in data.values()})
    for item in json.loads((ROOT / longevity_file).read_text()).values():
        pages[item["path"]] = [LONGEVITY, CTA, "src/lib/longevity.ts"]
    dates = {}
    for path, extra in pages.items():
        page = str(Path("src/app") / path.strip("/") / "page.tsx")
        dates[path] = max(meta, image, image_meta, source_date(page, *extra), longevity_dates.get(path, ""))

    template = source_date("src/app/tjanster/[slug]/page.tsx", "src/app/tjanster/[slug]/opengraph-image.tsx",
                           "src/lib/og.tsx", "src/assets/og-logo-liggande-guld.png", "src/assets/og-bakgrund.jpg", CTA)
    copy_file = "content/services.json"
    services = json.loads((ROOT / copy_file).read_text())
    bookable = {row["slug"] for row in services if row["kind"] == "bookable"}
    copy = record_dates(copy_file, service_copy)
    booking = record_dates("content/services.snapshot.json", lambda data: booking_catalog(data, bookable))
    for path in service_copy(services):
        base = dates[path] if path == "/tjanster" else max(template, meta)
        dates[path] = max(base, copy[path], booking.get(path, ""))
    return dates
