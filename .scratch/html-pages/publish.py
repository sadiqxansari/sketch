"""Publishes every sample through Sketch's MCP endpoint, the way an agent does.

python publish.py http://127.0.0.1:8371 sketch-html.localhost <token file>
"""

import base64
import json
import pathlib
import sys

import requests

base, host, token_file = sys.argv[1:4]
token = pathlib.Path(token_file).read_text().strip()
samples = pathlib.Path(__file__).parent / "samples"


def call(tool, **arguments):
	body = {"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": tool, "arguments": arguments}}
	headers = {"Host": host, "Authorization": f"Bearer {token}", "Accept": "application/json, text/event-stream"}
	reply = requests.post(f"{base}/mcp", json=body, headers=headers, timeout=60).json()
	result = reply.get("result") or reply
	if "structuredContent" not in result or result.get("isError"):
		raise SystemExit(json.dumps(result)[:600])
	return result["structuredContent"]


def packed(folder, path):
	name = str(path.relative_to(folder))
	try:
		return {"path": name, "content": path.read_text()}
	except UnicodeDecodeError:
		return {"path": name, "data_base64": base64.b64encode(path.read_bytes()).decode()}


have = {row["title"] for row in call("list_prototypes")["prototypes"]}
for entry in sorted(samples.iterdir()):
	name = entry.stem.split("-", 1)[1]
	if name in have:
		continue
	index = entry / "index.html" if entry.is_dir() else entry
	files = [packed(entry, p) for p in sorted(entry.rglob("*")) if p.is_file() and p != index] if entry.is_dir() else []
	page = call("create_html_page", name=name, html=index.read_text(), files=files)
	call("set_public", prototype=page["slug"], is_public=True)
	call("commit", prototype=page["slug"], prompt="Publish this page")
	print(page["url"], page["files"])
