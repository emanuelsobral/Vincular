"""Run core flows against an already running local HTTP server."""
import json
import os
import unittest
from pathlib import Path

os.environ.setdefault("VINCULAR_BASE_URL", "http://127.0.0.1:18746/index.html")
from test_project import ProjectTests, JSONResult, OUT

names = ["test_whatsapp_destinations_and_messages", "test_preview_device_sizes_and_live_content",
         "test_draft_reload_publish_restore", "test_task_delivery_review_replacement",
         "test_article_share_preserves_private_guidance"]
suite = unittest.TestSuite(ProjectTests(name) for name in names)
result = unittest.TextTestRunner(verbosity=2, resultclass=JSONResult).run(suite)
(OUT / "http-smoke-results.json").write_text(json.dumps({
    "tests": result.testsRun, "failures": len(result.failures), "errors": len(result.errors),
    "results": result.records
}, ensure_ascii=False, indent=2), encoding="utf-8")
raise SystemExit(0 if result.wasSuccessful() else 1)
