"""Verifiera Next efter npm run build. Använd --socketpair när TCP är spärrat."""
import argparse
import json
import os
import re
import socket
import subprocess
import sys
import time
from contextlib import closing, contextmanager
from datetime import date
from html.parser import HTMLParser
from http.client import HTTPConnection
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit
from xml.etree import ElementTree

from sitemap_evidence import sitemap_dates

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://houseofawesome.se"
NS = "{http://www.sitemaps.org/schemas/sitemap/0.9}"

# Samma HTTP-parser och Next-server tar emot GET även i en miljö utan TCP-portar.
SOCKET_SERVER = """
const http = require("node:http");
const { Socket } = require("node:net");
const app = require("next")({ dev: false, hostname: "127.0.0.1" });
app.prepare().then(() => {
    const socket = new Socket({ fd: Number(process.argv[1]), readable: true, writable: true });
    http.createServer(app.getRequestHandler()).emit("connection", socket);
    socket.on("close", async () => { await app.close(); });
}).catch(error => { console.error(error); process.exit(1); });
"""


def require(condition, message):
    if not condition:
        raise ValueError(message)


class HomeHTML(HTMLParser):
    def __init__(self):
        super().__init__()
        self.fields = {"title": [], "h1": [], "jsonld": []}
        self.active = None
        self.descriptions = []
        self.canonicals = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in ("title", "h1"):
            self.active = tag
            self.fields[tag].append("")
        elif tag == "script" and attrs.get("type") == "application/ld+json":
            self.active = "jsonld"
            self.fields["jsonld"].append("")
        elif tag == "meta" and attrs.get("name") == "description":
            self.descriptions.append(attrs.get("content"))
        elif tag == "link" and "canonical" in attrs.get("rel", "").split():
            self.canonicals.append(attrs.get("href"))

    def handle_data(self, data):
        if self.active:
            self.fields[self.active][-1] += data

    def handle_endtag(self, tag):
        if tag == self.active or (tag == "script" and self.active == "jsonld"):
            self.active = None


def verify_home(body):
    site = json.loads((ROOT / "content/site.json").read_text())
    html = HomeHTML()
    html.feed(body.decode("utf-8"))
    html.close()
    require(html.fields["title"] == ["House of Awesome | Longevity i Stora Höga"], "Fel titel")
    headings = html.fields["h1"]
    require(len(headings) == 1 and all(word in headings[0] for word in ("House of Awesome", "Stora Höga")), "Fel huvudrubrik")
    require(html.descriptions == [site["description"]], "Fel metabeskrivning")
    require(html.canonicals in ([ORIGIN], [ORIGIN + "/"]), "Fel canonical för startsidan")
    nodes = [node for script in html.fields["jsonld"] for node in json.loads(script).get("@graph", [])]
    house_id = ORIGIN + "/#verksamhet"
    operator_id = site["operator"]["url"] + "/#organisation"
    seen = set()
    for node_id, expected in ((house_id, site["sameAs"]), (operator_id, site["operator"]["sameAs"])):
        matches = [node for node in nodes if node.get("@id") == node_id]
        require(len(matches) == 1, f"Fel antal noder för {node_id}")
        node = matches[0]
        require(node.get("sameAs") == expected and expected, f"Fel identitetslänkar för {node_id}")
        for url in expected:
            parts = urlsplit(url)
            require(parts.scheme == "https" and parts.hostname and url not in seen, f"Ogiltig eller delad länk {url}")
            seen.add(url)
        if node_id == house_id:
            require(node.get("parentOrganization") == {"@id": operator_id}, "Fel operatör för huset")


def verify_sitemap(body):
    expected = {ORIGIN + path: day for path, day in sitemap_dates().items()}
    root = ElementTree.fromstring(body)
    require(root.tag == NS + "urlset" and len(root) == 35, "Webbplatskartan ska ha 35 poster")
    seen = {}
    for entry in root:
        locs = entry.findall(NS + "loc")
        dates = entry.findall(NS + "lastmod")
        require(entry.tag == NS + "url" and len(locs) == len(dates) == 1, "Varje post ska ha en adress och ett datum")
        url, value = locs[0].text, dates[0].text or ""
        require(url not in seen, f"Duplicerad adress {url}")
        day = date.fromisoformat(value)
        require(value == day.isoformat() and day <= date.today(), f"Ogiltigt ändringsdatum för {url}")
        seen[url] = value
    require(seen.keys() == expected.keys(), "Webbplatskartans adresser skiljer sig från sidornas och katalogens adresser")
    errors = [f"{url}: XML {seen[url]}, Git {day}" for url, day in expected.items() if seen[url] != day]
    require(not errors, "Ändringsdatum skiljer sig från källhistoriken:\n" + "\n".join(errors))


def stop(server):
    if server.poll() is None:
        server.terminate()
        try:
            server.wait(timeout=5)
        except subprocess.TimeoutExpired:
            server.kill()
            server.wait()


@contextmanager
def tcp_connection():
    with TemporaryDirectory() as tmp:
        log = Path(tmp) / "next.log"
        with log.open("w") as output:
            server = subprocess.Popen(
                ["node", "node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "0"],
                cwd=ROOT, stdout=output, stderr=subprocess.STDOUT,
            )
        try:
            deadline = time.monotonic() + 30
            while time.monotonic() < deadline:
                if server.poll() is not None:
                    raise RuntimeError(log.read_text().strip())
                # Next skriver porten som operativsystemet tilldelade den här processen.
                match = re.search(r"http://127\.0\.0\.1:(\d+)", log.read_text())
                if match:
                    with closing(HTTPConnection("127.0.0.1", int(match[1]), timeout=20)) as connection:
                        yield connection
                    return
                time.sleep(0.1)
            raise TimeoutError("Next startade inte inom 30 sekunder")
        finally:
            stop(server)


@contextmanager
def socket_connection():
    client, peer = socket.socketpair()
    with client, peer:
        server = subprocess.Popen(
            ["node", "-e", SOCKET_SERVER, str(peer.fileno())], cwd=ROOT,
            pass_fds=(peer.fileno(),), env={**os.environ, "NODE_ENV": "production"},
        )
        try:
            peer.close()
            client.settimeout(20)
            with closing(HTTPConnection("127.0.0.1", timeout=20)) as connection:
                connection.sock = client
                yield connection
        finally:
            stop(server)


def verify_responses(connection):
    for path, content_types, check in (
        ("/", {"text/html"}, verify_home),
        ("/sitemap.xml", {"application/xml", "text/xml"}, verify_sitemap),
    ):
        connection.request("GET", path)
        response = connection.getresponse()
        require(response.status == 200, f"GET {path} gav HTTP {response.status}")
        content_type = response.headers.get_content_type()
        require(content_type in content_types, f"Fel innehållstyp för {path}: {content_type}")
        check(response.read())
        print(f"GET {path} gav HTTP 200. Innehållet är verifierat.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--socketpair", action="store_true", help="Kör HTTP över ett lokalt Unixuttag")
    args = parser.parse_args()
    try:
        with (socket_connection() if args.socketpair else tcp_connection()) as connection:
            verify_responses(connection)
    except (OSError, ValueError, RuntimeError) as error:
        sys.exit(str(error))
