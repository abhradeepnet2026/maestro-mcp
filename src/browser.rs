//! Browser verification — Playwright-MCP-adapted mission behind a native
//! bridge: drive a real Chromium (local Playwright runtime) to navigate,
//! capture console errors and page text, and produce screenshot artifacts.
//! Graceful `unavailable` when the runtime is missing.

use crate::capabilities::{arg_str, arg_u64, Finding, Outcome};
use std::path::{Path, PathBuf};

fn node_bin() -> Option<PathBuf> {
    if let Ok(p) = std::env::var("MAESTRO_NODE_BIN") {
        let p = PathBuf::from(p);
        if p.is_file() {
            return Some(p);
        }
    }
    for c in ["/usr/bin/node", "/usr/local/bin/node", "/bin/node"] {
        let p = PathBuf::from(c);
        if p.is_file() {
            return Some(p);
        }
    }
    None
}

fn node_modules() -> PathBuf {
    std::env::var("MAESTRO_NODE_MODULES")
        .map(PathBuf::from)
        .unwrap_or_else(|_| PathBuf::from("/home/z/my-project/mcp-stack/node_modules"))
}

fn browsers_path() -> PathBuf {
    std::env::var("MAESTRO_PLAYWRIGHT_BROWSERS")
        .map(PathBuf::from)
        .unwrap_or_else(|_| PathBuf::from("/home/z/my-project/mcp-stack/ms-playwright"))
}

/// Auto-detect a full chromium executable under the browsers path (the
/// headless-shell download is often absent; the full browser works headless).
fn chromium_executable() -> Option<String> {
    if let Ok(p) = std::env::var("MAESTRO_CHROMIUM_PATH") {
        if PathBuf::from(&p).is_file() {
            return Some(p);
        }
    }
    let base = browsers_path();
    let dir = std::fs::read_dir(&base).ok()?;
    for entry in dir.flatten() {
        let name = entry.file_name().to_string_lossy().to_string();
        if !name.starts_with("chromium-") || name.starts_with("chromium_headless_shell") {
            continue;
        }
        for layout in ["chrome-linux64/chrome", "chrome-linux/chrome"] {
            let cand = entry.path().join(layout);
            if cand.is_file() {
                return Some(cand.to_string_lossy().to_string());
            }
        }
    }
    None
}

/// True when a real browser runtime is usable (node + playwright module).
pub fn runtime_available() -> Option<String> {
    let node = node_bin()?;
    let pw = node_modules().join("playwright");
    if !pw.is_dir() {
        return None;
    }
    Some(node.to_string_lossy().to_string())
}

const PROBE_JS: &str = r#"
// maestro-rs browser probe — driven by the Rust bridge via allowlisted `node`.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const [,, url, outPng, timeoutMs] = process.argv;
(async () => {
  const launchOpts = {};
  if (process.env.MAESTRO_CHROMIUM_PATH) launchOpts.executablePath = process.env.MAESTRO_CHROMIUM_PATH;
  const browser = await chromium.launch(launchOpts);
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const consoleErrors = [];
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 300)); });
  page.on('pageerror', e => consoleErrors.push(String(e).slice(0, 300)));
  try {
    const resp = await page.goto(url, { timeout: Number(timeoutMs) || 45000, waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1200);
    const title = await page.title();
    let heading = '';
    try { heading = (await page.$eval('h1', el => el.textContent || '')) || ''; } catch (e) {}
    let text = '';
    try { text = (await page.evaluate(() => document.body ? document.body.innerText.slice(0, 4000) : '')) || ''; } catch (e) {}
    await page.screenshot({ path: outPng, fullPage: false });
    await browser.close();
    console.log(JSON.stringify({ ok: true, url, status: resp ? resp.status() : null, title, heading: heading.trim().slice(0, 200), consoleErrors, text, screenshot: outPng }));
  } catch (e) {
    try { await browser.close(); } catch (e2) {}
    console.log(JSON.stringify({ ok: false, url, error: String(e).slice(0, 400) }));
  }
})().catch(e => { try { console.log(JSON.stringify({ ok: false, url, error: String(e).slice(0, 400) })); } catch (e2) { process.exit(1); } });
"#;

pub fn exec_browser_check(home: &Path, args: &serde_json::Value) -> Outcome {
    let started = std::time::Instant::now();
    let capability = "playwright";
    let url = match arg_str(args, "url") {
        Some(u) => u.to_string(),
        None => return Outcome::error(capability, started, "Missing required argument «url»."),
    };
    let scheme = url.split("://").next().unwrap_or("");
    if scheme != "http" && scheme != "https" && url != "about:blank" {
        return Outcome::error(capability, started, &format!("Refusing «{url}»: only http/https/about:blank are driven (least privilege)."));
    }
    let Some(node) = node_bin() else {
        return Outcome::unavailable(capability, started, "Node runtime not found — browser verification needs node (set MAESTRO_NODE_BIN).");
    };
    if !node_modules().join("playwright").is_dir() {
        return Outcome::unavailable(capability, started, "Playwright package not found — set MAESTRO_NODE_MODULES to a node_modules containing playwright.");
    }
    if !browsers_path().is_dir() {
        return Outcome::unavailable(capability, started, "Chromium browsers not found — set MAESTRO_PLAYWRIGHT_BROWSERS to the ms-playwright directory.");
    }

    // Write the probe script (idempotent) under the brain home.
    let bin_dir = home.join("bin");
    let _ = std::fs::create_dir_all(&bin_dir);
    let probe = bin_dir.join("browser_probe.js");
    let _ = std::fs::write(&probe, PROBE_JS);

    let art_dir = home.join("artifacts");
    let _ = std::fs::create_dir_all(&art_dir);
    let shot = art_dir.join(format!("browser-{}.png", crate::engine::now_ms()));
    let shot_s = shot.to_string_lossy().to_string();
    let timeout = arg_u64(args, "timeoutMs").unwrap_or(45_000);

    let mut env: Vec<(String, String)> = vec![
        ("NODE_PATH".into(), node_modules().to_string_lossy().to_string()),
        ("PLAYWRIGHT_BROWSERS_PATH".into(), browsers_path().to_string_lossy().to_string()),
        ("NO_COLOR".into(), "1".into()),
    ];
    if let Some(chrome) = chromium_executable() {
        env.push(("MAESTRO_CHROMIUM_PATH".into(), chrome));
    }
    let node_s = node.to_string_lossy().to_string();
    let probe_s = probe.to_string_lossy().to_string();
    let timeout_s = timeout.to_string();
    let args_v = [probe_s.as_str(), url.as_str(), shot_s.as_str(), timeout_s.as_str()];
    let raw = crate::capabilities::run_command(&node_s, &args_v, timeout + 5_000, 256 * 1024, &env);
    let stdout = match raw {
        Ok(o) => o,
        Err(e) => return Outcome::unavailable(capability, started, &format!("Browser runtime failed to run: {e}")),
    };
    // The probe prints a single JSON line; tolerate surrounding noise.
    let json_line = stdout
        .lines()
        .rev()
        .find(|l| l.trim_start().starts_with('{'))
        .unwrap_or("");
    let parsed: Option<serde_json::Value> = serde_json::from_str(json_line.trim()).ok();
    let Some(v) = parsed else {
        return Outcome::error(capability, started, &format!("Browser probe returned unparseable output: {}", stdout.chars().take(200).collect::<String>()));
    };
    if v.get("ok").and_then(|x| x.as_bool()) != Some(true) {
        let err = v.get("error").and_then(|x| x.as_str()).unwrap_or("unknown browser error");
        return Outcome::error(capability, started, &format!("Navigation failed for {url}: {err}"));
    }
    let title = v.get("title").and_then(|x| x.as_str()).unwrap_or("");
    let heading = v.get("heading").and_then(|x| x.as_str()).unwrap_or("");
    let status = v.get("status").and_then(|x| x.as_i64()).unwrap_or(0);
    let errors: Vec<String> = v
        .get("consoleErrors")
        .and_then(|x| x.as_array())
        .map(|a| a.iter().filter_map(|e| e.as_str().map(String::from)).collect())
        .unwrap_or_default();
    let text_len = v.get("text").and_then(|x| x.as_str()).map(|t| t.len()).unwrap_or(0);

    let mut out = Outcome::ok(
        capability,
        started,
        format!("Navigated {url} (HTTP {status}) — title: «{title}» · h1: «{heading}» · {} console errors · page text {text_len} chars.", errors.len()),
    );
    out.artifacts.push(shot_s.clone());
    if let Some(text) = v.get("text").and_then(|x| x.as_str()) {
        out.findings.push(Finding::info("__reference__", &serde_json::json!({"url": url, "title": title, "snippet": text.chars().take(500).collect::<String>()}).to_string()));
    }
    for e in &errors {
        out.findings.push(Finding::info("Browser console error", &format!("`{e}`")).sev("medium"));
    }
    if errors.is_empty() {
        out.findings.push(Finding::info("No console errors", &format!("Page loaded and rendered (title «{title}», HTTP {status}) with a clean console. Screenshot: {shot_s}")));
    }
    out
}
