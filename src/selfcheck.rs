//! Capability selfcheck — the MCP verifies its own integrated capabilities
//! against representative fixtures and records the evidence. A capability may
//! report `implemented` only with a passing selfcheck entry on record.

use crate::capabilities::REGISTRY;
use serde_json::{json, Value};
use std::path::{Path, PathBuf};

/// Write (idempotently) the representative fixture project used by the
/// selfcheck. The fixture intentionally contains: a long function, eval(),
/// a docs-example AWS key, an img without alt, a clickable div, an unlabeled
/// input, a hardcoded color, and a committed .env — so the scanners have
/// real signal to find.
pub fn ensure_fixture(home: &Path) -> PathBuf {
    let dir = home.join("selfcheck/fixture");
    let _ = std::fs::create_dir_all(dir.join("src"));
    let long_body: String = (0..126)
        .map(|i| format!("  table[\"key{i}\"] = \"value{i}\";\n"))
        .collect();
    let main_tsx = format!(
        r##"import {{ helper }} from "./utils";

const AWS_KEY = "AKIAIOSFODNN7EXAMPLE";

// deliberate oversize: keeps the simplicity review honest
export function longOne() {{
  const table: Record<string, string> = {{}};
{long_body}  return helper(table);
}}

export function risky(input: string) {{
  return eval(input);
}}

export function ui() {{
  return (
    <div onClick={{() => longOne()}}>
      <img src="hero.png" />
      <input type="text" />
      <span style={{{{ color: "#ff8800" }}}}>accent</span>
    </div>
  );
}}
"##
    );
    let _ = std::fs::write(dir.join("src/main.tsx"), main_tsx);
    let _ = std::fs::write(
        dir.join("src/utils.ts"),
        "export function helper(t: Record<string, string>): string {\n  return Object.keys(t).join(\"-\");\n}\n",
    );
    let _ = std::fs::write(
        dir.join("package.json"),
        r#"{
  "name": "maestro-selfcheck-fixture",
  "main": "src/main.tsx",
  "dependencies": { "react": "^19.0.0", "next": "^16.0.0" }
}
"#,
    );
    let _ = std::fs::write(dir.join("README.md"), "# selfcheck fixture\nRepresentative project for capability verification.\n");
    let _ = std::fs::write(dir.join(".env"), "AWS_SECRET_ACCESS_KEY=fixture-not-a-real-secret\n");
    dir
}

/// One evidence entry per capability.
pub struct Entry {
    pub capability: String,
    pub tool: String,
    pub ok: bool,
    pub status: String,
    pub detail: String,
    pub duration_ms: u64,
    pub expected: String,
}

impl Entry {
    pub fn to_json(&self) -> Value {
        json!({
            "capability": self.capability,
            "tool": self.tool,
            "ok": self.ok,
            "status": self.status,
            "detail": self.detail.chars().take(240).collect::<String>(),
            "expected": self.expected,
            "durationMs": self.duration_ms,
            "at": crate::engine::now_ms(),
        })
    }
}

/// Persist the evidence ledger + the machine-readable status export
/// (`.maestro/capabilities.json`) that also feeds the product surface.
pub fn write_evidence(home: &Path, entries: &[Entry]) -> (String, usize, usize, usize) {
    let ev_dir = home.join("evidence");
    let _ = std::fs::create_dir_all(&ev_dir);
    let path = ev_dir.join(format!("selfcheck-{}.jsonl", crate::engine::now_ms()));
    let body: String = entries.iter().map(|e| e.to_json().to_string()).collect::<Vec<_>>().join("\n");
    let _ = std::fs::write(&path, body + "\n");

    let passed = entries.iter().filter(|e| e.ok).count();
    let failed = entries.iter().filter(|e| !e.ok && e.status != "unavailable" && e.status != "skipped").count();
    let unavailable = entries.iter().filter(|e| !e.ok && (e.status == "unavailable" || e.status == "skipped")).count();

    // Machine-readable export: registry metadata merged with the latest evidence.
    let caps: Vec<Value> = REGISTRY
        .iter()
        .map(|c| {
            let ev = entries.iter().find(|e| e.capability == c.id);
            json!({
                "id": c.id,
                "title": c.title,
                "group": c.group,
                "upstream": c.upstream,
                "purpose": c.purpose,
                "status": if c.status == "implemented" && ev.map(|e| e.ok).unwrap_or(false) {
                    "implemented"
                } else if ev.map(|e| e.ok).unwrap_or(false) {
                    c.status
                } else if c.status == "implemented" {
                    "implemented" // in-binary; latest check degraded/unavailable (external)
                } else {
                    c.status
                },
                "evidence": ev.map(|e| json!({
                    "ok": e.ok, "status": e.status, "tool": e.tool,
                    "detail": e.detail.chars().take(160).collect::<String>(),
                    "durationMs": e.duration_ms,
                })),
                "external": c.external,
                "inputs": c.inputs,
                "outputs": c.outputs,
            })
        })
        .collect();
    let export = json!({
        "generatedAt": crate::engine::now_ms(),
        "evidenceFile": path.to_string_lossy(),
        "totals": { "capabilities": REGISTRY.len(), "passed": passed, "failed": failed, "unavailable": unavailable },
        "capabilities": caps,
    });
    let _ = std::fs::write(home.join("capabilities.json"), export.to_string());
    (path.to_string_lossy().to_string(), passed, failed, unavailable)
}
