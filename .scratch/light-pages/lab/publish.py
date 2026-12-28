"""Makes the five pages through Sketch's MCP endpoint, one call each, as an agent does.

python publish.py http://127.0.0.1:8000 <site> <token file>
"""

import json
import pathlib
import sys
import time

import requests

base, host, token_file = sys.argv[1:4]
token = pathlib.Path(token_file).read_text().strip()
headers = {"Host": host, "Authorization": f"Bearer {token}", "Accept": "application/json, text/event-stream"}
for path in sorted((pathlib.Path(__file__).parent.parent / "vue").glob("*.vue")):
	arguments = {
		"name": path.stem[2:].title(),
		"vue": path.read_text(),
		"prompt": f"Make me a {path.stem[2:]} on kites",
	}
	params = {"name": "create_page", "arguments": arguments}
	started = time.monotonic()
	reply = requests.post(
		f"{base}/mcp",
		json={"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": params},
		headers=headers,
		timeout=60,
	).json()
	page = reply.get("result", {}).get("structuredContent") or sys.exit(json.dumps(reply)[:600])
	print(f"{(time.monotonic() - started) * 1000:.0f} ms  {page['url']}  {page['page']}")
