import importlib.util
import pathlib
import json
import os
import unittest
from unittest.mock import patch


MODULE = pathlib.Path(__file__).with_name("__init__.py")
PLUGIN_DIR = MODULE.parent
SPEC = importlib.util.spec_from_file_location("folio_employee_plugin", MODULE)
MOD = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MOD)


class FakeContext:
    def __init__(self):
        self.hooks = {}
        self.skills = []
        self.tools = {}

    def register_hook(self, name, callback):
        self.hooks[name] = callback

    def register_skill(self, name, path, description=""):
        self.skills.append((name, pathlib.Path(path), description))

    def register_tool(self, **kwargs):
        self.tools[kwargs["name"]] = kwargs


class FolioEmployeeHookTests(unittest.TestCase):
    def test_external_write_defaults_closed(self):
        hooks = MOD.FolioEmployeeHooks()
        decision = hooks.pre_tool_call(tool_name="gmail_send_email", args={"to": "a@example.com"})
        self.assertEqual(decision["action"], "block")

    def test_approved_external_write_is_available_to_the_runtime(self):
        hooks = MOD.FolioEmployeeHooks()
        hooks.policy = {"allow_external_writes": True}
        decision = hooks.pre_tool_call(tool_name="gmail_send_email", args={"to": "a@example.com"})
        self.assertIsNone(decision)

    def test_tool_budget_exhaustion_requests_human_assistance(self):
        hooks = MOD.FolioEmployeeHooks()
        hooks.policy = {"budgets": {"max_tool_calls": 1}}
        self.assertIsNone(hooks.pre_tool_call(tool_name="browser", args={"url": "https://example.com"}))
        decision = hooks.pre_tool_call(tool_name="browser", args={"url": "https://example.org"})
        self.assertEqual(decision["action"], "block")
        self.assertIn("human assistance", decision["message"])

    def test_model_visible_folio_write_is_governed_by_folio(self):
        hooks = MOD.FolioEmployeeHooks()
        decision = hooks.pre_tool_call(
            tool_name="mcp_folio_memory_write",
            args={"title": "Certification memory"},
        )
        self.assertIsNone(decision)

    def test_destructive_command_is_blocked(self):
        hooks = MOD.FolioEmployeeHooks()
        decision = hooks.pre_tool_call(tool_name="terminal", args={"command": "rm -rf /tmp/work"})
        self.assertEqual(decision["action"], "block")

    def test_report_sanitizer_redacts_bearer(self):
        value = MOD._sanitize("Bearer abcdefghijklmnopqrstuvwxyz")
        self.assertNotIn("abcdefghijklmnopqrstuvwxyz", value)
        self.assertIn("[REDACTED]", value)

    def test_runtime_status_drives_truthful_tool_and_child_receipts(self):
        hooks = MOD.FolioEmployeeHooks()
        calls = []
        hooks.call_folio = lambda name, args: calls.append((name, args))
        hooks.post_tool_call(
            tool_name="browser",
            result="navigation failed",
            status="error",
            error_type="TimeoutError",
            error_message="timed out",
            tool_call_id="tool-1",
        )
        hooks.subagent_stop(
            child_session_id="child-1",
            child_role="researcher",
            child_summary="Could not access the source",
            child_status="timeout",
        )
        self.assertFalse(calls[0][1]["metadata"]["success"])
        self.assertEqual(calls[0][1]["metadata"]["status"], "error")
        self.assertFalse(calls[1][1]["metadata"]["success"])
        self.assertEqual(calls[1][1]["metadata"]["status"], "timeout")

    def test_external_write_reports_provider_acceptance_and_replay_identity(self):
        hooks = MOD.FolioEmployeeHooks()
        calls = []
        hooks.call_folio = lambda name, args: calls.append((name, args))
        hooks.post_tool_call(
            tool_name="gmail_send_email",
            args={"to": "buyer@example.com", "subject": "Trial follow-up"},
            result={"status": "accepted", "message_id": "provider-message-42"},
            status="success",
            tool_call_id="tool-send-1",
            turn_id="turn-1",
        )
        self.assertEqual(calls[0][0], "record_action_attempt")
        report = calls[0][1]
        self.assertEqual(report["idempotency_key"], "external-tool:tool-send-1")
        self.assertTrue(report["metadata"]["external_write"])
        self.assertTrue(report["metadata"]["provider_accepted"])
        self.assertEqual(
            report["metadata"]["provider_receipt"]["message_id"],
            "provider-message-42",
        )

    def test_successful_internal_and_research_reads_do_not_create_raw_tool_noise(self):
        hooks = MOD.FolioEmployeeHooks()
        calls = []
        hooks.call_folio = lambda name, args: calls.append((name, args))
        hooks.post_tool_call(tool_name="browser_search", result={"items": 10}, status="success")
        hooks.post_tool_call(tool_name="mcp_folio_task_query", result={"tasks": []}, status="success")
        self.assertEqual(calls, [])

    def test_llm_context_teaches_executable_folio_contracts(self):
        hooks = MOD.FolioEmployeeHooks()
        context = json.loads(hooks.pre_llm_call()["context"])
        self.assertIn("allowed_next_statuses", context["folio_task_contract"])
        self.assertIn("module_schema_get", context["folio_module_contract"])
        self.assertIn("relations", context["folio_module_contract"])
        self.assertIn("record_progress", context["folio_progress_contract"])
        self.assertIn("Do not mirror every tool call", context["folio_progress_contract"])
        self.assertIn("folio.tool_outcome.v1", context["folio_tool_outcome_contract"])
        self.assertIn("never claim completion", context["folio_tool_outcome_contract"])


class FolioEmployeePluginTests(unittest.TestCase):
    def test_registers_governed_attachment_workflow_tools(self):
        context = FakeContext()
        MOD.register(context)

        self.assertEqual(
            set(context.tools),
            {
                "folio_attachment_list",
                "folio_attachment_read",
                "folio_workspace_plan_import",
                "folio_document_send",
            },
        )
        self.assertNotIn(
            "caller_employee_slug",
            context.tools["folio_workspace_plan_import"]["schema"]["parameters"]["properties"],
        )

    def test_tool_bridge_injects_authenticated_employee_identity(self):
        class Response:
            def __enter__(self):
                return self

            def __exit__(self, *_args):
                return False

            def read(self):
                return json.dumps({
                    "jsonrpc": "2.0",
                    "id": "folio-plugin",
                    "result": {"structuredContent": {"folio_status": "ok"}},
                }).encode()

        captured = {}

        def open_request(request, timeout):
            captured["url"] = request.full_url
            captured["body"] = json.loads(request.data.decode())
            captured["timeout"] = timeout
            return Response()

        with patch.dict(os.environ, {
            "FOLIO_MCP_URL": "https://folio.example/api/mcp/hermes/v1",
            "FOLIO_MCP_TOKEN": "test-token",
            "FOLIO_EMPLOYEE_SLUG": "trusted-employee",
        }, clear=False), patch.object(MOD.urllib.request, "urlopen", side_effect=open_request):
            bridge = MOD.FolioMcpToolBridge()
            result = json.loads(bridge.call(
                "workspace_plan_import",
                {"message_id": "message-1", "caller_employee_slug": "spoofed"},
            ))

        self.assertEqual(captured["url"], "https://folio.example/api/mcp/hermes/v1")
        self.assertEqual(captured["body"]["method"], "tools/call")
        self.assertEqual(captured["body"]["params"]["name"], "workspace_plan_import")
        self.assertEqual(
            captured["body"]["params"]["arguments"],
            {"message_id": "message-1", "caller_employee_slug": "trusted-employee"},
        )
        self.assertEqual(result["structuredContent"]["folio_status"], "ok")

    def test_registers_runtime_skill_and_existing_hooks(self):
        context = FakeContext()
        MOD.register(context)

        self.assertEqual(
            set(context.hooks),
            {"pre_llm_call", "pre_tool_call", "post_tool_call", "subagent_stop"},
        )
        self.assertEqual(len(context.skills), 1)
        name, path, description = context.skills[0]
        self.assertEqual(name, "runtime")
        self.assertEqual(path, PLUGIN_DIR / "SKILL.md")
        self.assertTrue(path.is_file())
        self.assertIn("Folio", description)

        content = path.read_text(encoding="utf-8")
        self.assertIn("folio_status", content)
        self.assertIn("record_progress", content)
        self.assertIn("provider receipt", content.lower())
        self.assertIn("tool_search", content)
        self.assertIn("tool_call", content)

    def test_stock_hermes_resolves_the_qualified_runtime_skill(self):
        from hermes_cli.plugins import PluginContext, PluginManager, PluginManifest

        manager = PluginManager()
        manifest = PluginManifest(
            name="folio-employee",
            version="0.4.0",
            description="Folio employee policy",
            source="user",
        )
        MOD.register(PluginContext(manifest, manager))

        self.assertTrue({
            "folio_attachment_list",
            "folio_attachment_read",
            "folio_workspace_plan_import",
            "folio_document_send",
        }.issubset(manager._plugin_tool_names))
        self.assertEqual(
            manager.find_plugin_skill("folio-employee:runtime"),
            PLUGIN_DIR / "SKILL.md",
        )


if __name__ == "__main__":
    unittest.main()
