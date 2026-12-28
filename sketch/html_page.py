# Copyright (c) 2026, Faris Ansari and contributors
# For license information, please see license.txt

"""Plain HTML pages, stored and opened like a Prototype. An experiment, off unless `sketch_html_pages` is set
in the site config.

The row is a Sketch Prototype whose `kind` is HTML, so versions, sharing, comments and pictures are the same. Its
tree is `index.html` and whatever files sit beside it. The Viewer's shell is unchanged; its frame request
(`?frame=1`), and `check`'s signed one, answer with a redirect to the page's own folder:

    /u/<username>/<slug>/<pass>/index.html

The folder is what makes `images/a.png` and `fetch('data.json')` resolve. The pass is why they load: the frame's
origin is opaque, so its requests carry no cookie. The pass is encrypted and names the reader, and every request
asks `sharing.can_view` about them again, so a person taken off a page loses its files at once. The page can read its
own pass, which opens nothing but the files the page already holds.

Every answer here carries the sandbox, not only the pages: an HTML or SVG file opened on its own would otherwise run
on Sketch's origin.
"""

import json
import mimetypes
import os
import re
import time
from urllib.parse import urlencode

import frappe
from cryptography.fernet import Fernet, InvalidToken
from frappe.utils.password import get_encryption_key
from frappe.website.page_renderers.base_renderer import BaseRenderer

from sketch import prototype, prototype_files, runtime_assets, sharing

KIND = "HTML"
INDEX = "index.html"

#: How long an open page can load its own files, and how long `check` can.
READER_SECONDS = 24 * 60 * 60
CHECK_SECONDS = 120

#: The outside hosts a page may load libraries and fonts from: the ones a Claude artifact may use, so a page moved
#: here keeps working. Nothing else leaves the page, and nothing may be sent (`connect-src`).
LIBRARIES = (
	"https://cdnjs.cloudflare.com",
	"https://cdn.jsdelivr.net/npm/",
	"https://cdn.jsdelivr.net/pyodide/",
	"https://unpkg.com",
	"https://cdn.tailwindcss.com",
	"https://code.jquery.com",
	"https://cdn.plot.ly",
)
STYLES = ("https://cdnjs.cloudflare.com", "https://cdn.jsdelivr.net/npm/", "https://unpkg.com")
FONT_STYLES = "https://fonts.googleapis.com"
FONT_FILES = "https://fonts.gstatic.com"

HEAD = re.compile(r"<head(\s[^>]*)?>|<html(\s[^>]*)?>|<!doctype[^>]*>", re.IGNORECASE)


def enabled() -> bool:
	return bool(frappe.conf.get("sketch_html_pages"))


def is_html(doc) -> bool:
	return doc.get("kind") == KIND


def folder_url(username: str, slug: str) -> str:
	return f"/u/{username}/{slug}/"


def frame_url(doc, username: str, checked: bool) -> str:
	"""Where the frame goes. The caller has passed the Viewer's access ladder as this session's user.

	`checked` is a request let in by `check`'s signature, which has no user to ask about.
	"""
	seconds = CHECK_SECONDS if checked else READER_SECONDS
	who = None if checked else frappe.session.user
	theme = urlencode({key: frappe.form_dict[key] for key in ("theme", "pref") if frappe.form_dict.get(key)})
	return f"{folder_url(username, doc.slug)}{mint(doc.name, who, seconds)}/{INDEX}?{theme}"


def mint(name: str, user: str | None, seconds: int) -> str:
	"""A pass to one page's files. `user` None is `check`. Encrypted: the page must not learn who reads it."""
	claim = {"html_page": name, "user": user, "until": int(time.time()) + seconds}
	return Fernet(get_encryption_key()).encrypt(json.dumps(claim).encode()).decode().rstrip("=")


def admits(name: str, text: str) -> bool:
	"""True when this pass opens this page now. Never raises."""
	try:
		claim = json.loads(Fernet(get_encryption_key()).decrypt(text + "=" * (-len(text) % 4)))
	except (InvalidToken, ValueError):
		return False

	if not isinstance(claim, dict) or claim.get("html_page") != name or claim.get("until", 0) < time.time():
		return False

	return claim["user"] is None or sharing.can_view(name, claim["user"])


def sources(path: str) -> str:
	"""One folder of this site, as policy sources. Both schemes: WebKit matches nothing without one, and TLS may end at a proxy."""
	host = frappe.local.request.host
	return f"http://{host}{path} https://{host}{path}"


def policy(folder: str, runtime: str) -> str:
	"""The content policy of one page. `folder` and `runtime` come from `sources`."""
	from sketch.viewer import HEADERS, SANDBOX

	rules = {
		"default-src": "'none'",
		"script-src": f"'unsafe-inline' 'unsafe-eval' blob: {folder} {runtime} {' '.join(LIBRARIES)}",
		"style-src": f"'unsafe-inline' {folder} {FONT_STYLES} {' '.join(STYLES)}",
		"font-src": f"data: {folder} {FONT_FILES} {' '.join(STYLES)}",
		"img-src": f"data: blob: {folder}",
		"media-src": f"data: blob: {folder}",
		"connect-src": f"data: blob: {folder}",
		"worker-src": f"blob: {folder}",
		"form-action": "'none'",
		"base-uri": "'none'",
	}
	own = "; ".join(f"{name} {value}" for name, value in rules.items())
	return f"{SANDBOX}; {HEADERS['Content-Security-Policy']}; {own}"


class SketchHtmlFileRenderer(BaseRenderer):
	"""Serves one file of an HTML page at /u/<username>/<slug>/<pass>/<path>."""

	def can_render(self) -> bool:
		# The request's own path: the resolver has already cut ".html" off `self.path`.
		parts = frappe.local.request.path.strip("/").split("/", 4)
		if len(parts) != 5 or parts[0] != "u" or not enabled():
			return False

		# A 404 for one reader must not be kept for the next.
		frappe.local.no_cache = True
		_u, self.username, slug, text, self.file = parts
		self.doc = prototype.resolve_public(self.username, slug)
		if not self.doc or not is_html(self.doc) or not admits(self.doc.name, text):
			return False

		try:
			self.absolute = prototype_files.safe_join(self.doc.name, self.file)
		except frappe.ValidationError:
			frappe.clear_messages()
			return False

		return os.path.isfile(self.absolute)

	def render(self):
		with open(self.absolute, "rb") as handle:
			data = handle.read()

		kind = mimetypes.guess_type(self.file)[0] or "application/octet-stream"
		if kind == "text/html":
			data = self.document(data.decode("utf-8", errors="replace")).encode()

		return self.build_response(data, 200, self.response_headers(kind))

	def response_headers(self, kind: str) -> dict:
		folder = sources(folder_url(self.username, self.doc.slug))
		runtime = sources(runtime_assets.url_prefix(self.doc.pin))
		return {
			# The frame's origin is opaque, so its own scripts, fonts and data are cross-origin to it. The pass is the lock.
			"Access-Control-Allow-Origin": "*",
			"Cache-Control": "no-store",
			"Content-Security-Policy": policy(folder, runtime),
			"Content-Type": f"{kind}; charset=utf-8" if kind.startswith("text/") else kind,
			# A library's host learns nothing of which page asked, and an outside link does not carry the pass.
			"Referrer-Policy": "no-referrer",
			"X-Content-Type-Options": "nosniff",
			"X-DNS-Prefetch-Control": "off",
		}

	def document(self, html: str) -> str:
		"""The page with Sketch's shim first in its head."""
		found = max(HEAD.finditer(html[:5000]), key=lambda match: match.end(), default=None)
		at = found.end() if found else 0
		return html[:at] + shim(runtime_assets.url_prefix(self.doc.pin)) + html[at:]


def shim(runtime: str) -> str:
	"""The script every page starts with, and the import map the frame agent it loads needs."""
	with open(frappe.get_app_path("sketch", "html_page_shim.js"), encoding="utf-8") as handle:
		script = handle.read()

	files = {"vue": "vue", "vue-router": "vue-router", "frappe-ui": "frappe-ui", "frappe-ui/list": "frappe-ui-list", "sketch:agent": "agent"}
	imports = json.dumps({"imports": {name: f"{runtime}{file}.js" for name, file in files.items()}})
	return f'<script type="importmap">{imports}</script><script>{script}</script>'
