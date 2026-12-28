"""`create_page`: a title and one .vue file in, a committed Prototype with a link out. Off unless the site says so."""

import json
from unittest.mock import patch

import frappe
from frappe.tests import IntegrationTestCase

from sketch import api, prototype_files, sharing, versions
from sketch.mcp import rpc, tools
from sketch.tests import utils

VUE = "<script setup>\nimport { Badge } from 'frappe-ui'\n</script>\n<template><h1>Kites</h1><Badge label=\"</script> & é\" /></template>\n"
PROMPT = "Make me a  report\non <kites>"


def rpc_call(method, **params):
	body = {"jsonrpc": "2.0", "id": 1, "method": method, "params": params}
	return rpc.handle(json.dumps(body).encode(), {})[1]


class TestCreatePage(IntegrationTestCase):
	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		utils.require_runtime()
		cls.owner = utils.make_user("pager", "d2tpager")
		cls.other = utils.make_user("pagerother", "d2tpagerother")
		for user in (cls.owner, cls.other):
			cls.addClassCleanup(utils.drop_user, user)

	def setUp(self):
		super().setUp()
		self.addCleanup(frappe.set_user, "Administrator")
		frappe.set_user(self.owner)
		self.turn(1)

	def turn(self, value):
		on = patch.dict(frappe.local.conf, {"one_call_pages": value})
		on.start()
		self.addCleanup(on.stop)

	def make(self, **arguments):
		reply = tools.call_tool(
			"create_page", {"name": "Paper kites", "vue": VUE, "prompt": PROMPT, **arguments}
		)
		if not reply["isError"]:
			self.addCleanup(utils.drop_prototype, reply["structuredContent"]["id"])
		return reply

	def test_off_it_is_not_there(self):
		for value in (0, None, "0"):
			with self.subTest(value=value):
				self.turn(value)
				names = [tool["name"] for tool in rpc_call("tools/list")["result"]["tools"]]
				self.assertEqual(names, list(tools.TOOLS))
				refused = rpc_call("tools/call", name="create_page", arguments={})
				self.assertEqual(refused["error"]["code"], -32602)

	def test_on_it_is_listed_with_a_closed_schema(self):
		listed = {tool["name"]: tool for tool in rpc_call("tools/list")["result"]["tools"]}
		self.assertFalse(listed["create_page"]["inputSchema"]["additionalProperties"])
		self.assertFalse(listed["create_page"]["annotations"]["readOnlyHint"])

	def test_one_call_saves_commits_and_links(self):
		reply = self.make()
		self.assertFalse(reply["isError"], reply)
		page = reply["structuredContent"]

		self.assertEqual(prototype_files.read_tree(page["id"]), {**tools.PAGE_SHELL, page["page"]: VUE})
		history = api.list_versions(page["slug"])
		self.assertEqual([row["prompt"] for row in history], [PROMPT])
		self.assertEqual(versions.pending_count(page["id"]), 0)
		self.assertTrue(page["url"].endswith(f"/u/d2tpager/{page['slug']}"))

	def test_nobody_else_can_open_it(self):
		page = self.make()["structuredContent"]

		self.assertFalse(page["is_public"])
		self.assertTrue(sharing.can_view(page["id"], self.owner))
		for user in (self.other, "Guest"):
			self.assertFalse(sharing.can_view(page["id"], user))

	def test_it_is_changed_like_any_prototype(self):
		page = self.make()["structuredContent"]

		edit = {"path": page["page"], "old_string": "Kites", "new_string": "Paper kites"}
		self.assertFalse(tools.call_tool("edit_file", {"prototype": page["slug"], **edit})["isError"])
		done = tools.call_tool("commit", {"prototype": page["slug"], "prompt": "Longer title"})
		self.assertEqual(done["structuredContent"]["sequence"], 2)

	def test_a_refused_page_leaves_nothing(self):
		too_big = "x" * (prototype_files.MAX_FILE_BYTES + 1)
		for arguments in ({"vue": too_big}, {"prompt": "  "}, {"name": "!!!"}):
			with self.subTest(arguments=list(arguments)):
				self.assertTrue(self.make(**arguments)["isError"])
				self.assertEqual(frappe.db.count("Sketch Prototype", {"owner": self.owner}), 0)
