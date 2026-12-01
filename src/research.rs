//! Web research — Scrapling-adapted fetching (allowlisted curl, robots
//! respect, size/time caps) and Context7-adapted library docs lookup.

use crate::capabilities::{arg_str, urlencode, Finding, Outcome};
use serde_json::{json, Value};
use std::path::Path;

const FETCH_TIMEOUT_MS: u64 = 10_000;
const FETCH_MAX_BYTES: usize = 512 * 1024;

fn scheme_of(url: &str) -> Option<String> {
    let idx = url.find("://")?;
    Some(url[..idx].to_string())
}

fn host_of(url: &str) -> Option<String> {
    let rest = url.split_once("://")? .1;
    Some(rest.split('/').next()?.to_string())
}

fn path_of(url: &str) -> String {
    let rest = url.split_once("://").map(|(_, r)| r).unwrap_or(url);
    let after_host = rest.find('/').map(|i| &rest[i..]).unwrap_or("/");
    after_host.to_string()
}

/// Parse robots.txt (subset): return disallowed path prefixes for any UA / *.
fn robots_disallows(body: &str) -> Vec<String> {
    let mut rules: Vec<String> = Vec::new();
    let mut applies = false;
    for line in body.lines() {
        let l = line.split('#').next().unwrap_or("").trim().to_string();
        if l.is_empty() {
            continue;
        }
        let low = l.to_lowercase();
        if low.starts_with("user-agent:") {
            let ua = l[11..].trim().to_string();
            applies = ua == "*" || ua.eq_ignore_ascii_case("maestro");
        } else if applies && low.starts_with("disallow:") {
            let p = l[9..].trim().to_string();
            if !p.is_empty() {
                rules.push(p);
            }
        }
    }
    rules
}

pub fn exec_research_web(_home: &Path, args: &Value) -> Outcome {
    let started = std::time::Instant::now();
    let capability = "scrapling";
    let url = match arg_str(args, "url") {
        Some(u) => u.to_string(),
        None => return Outcome::error(capability, started, "Missing required argument «url»."),
    };
    let respect_robots = args.get("respectRobots").and_then(|v| v.as_bool()).unwrap_or(true);
    let scheme = scheme_of(&url).unwrap_or_default();
    if scheme != "http" && scheme != "https" {
        return Outcome::error(capability, started, &format!("Refusing «{url}»: only http/https are fetched (least privilege)."));
    }
    let Some(host) = host_of(&url) else {
        return Outcome::error(capability, started, "URL has no host.");
    };

    // robots.txt respect (fetch failures mean allow — standard behavior)
    if respect_robots {
        let robots_url = format!("{scheme}://{host}/robots.txt");
        if let Ok(body) = crate::capabilities::run_command(
            "curl",
            &["-sS", "--max-time", "5", "--max-filesize", "65536", "-A", "maestro-rs/2.0", &robots_url],
            6_000,
            64 * 1024,
            &[],
        ) {
            let path = path_of(&url);
            for rule in robots_disallows(&body) {
                if path.starts_with(&rule) {
                    return Outcome::ok(capability, started, format!("Refused: robots.txt for {host} disallows {path} (respectRobots=true)."));
                }
            }
        }
    }

    let fetched = crate::capabilities::run_command(
        "curl",
        &["-sS", "-L", "--max-time", "10", "--max-filesize", "524288", "-A", "maestro-rs/2.0", "-w", "\n__STATUS__%{http_code}__URL__%{url_effective}", &url],
        FETCH_TIMEOUT_MS,
        FETCH_MAX_BYTES,
        &[],
    );
    let body = match fetched {
        Ok(b) => b,
        Err(e) => return Outcome::unavailable(capability, started, &format!("Fetch failed: {e}")),
    };
    let (content, status, final_url) = match body.rfind("__STATUS__") {
        Some(pos) => {
            let content = body[..pos].to_string();
            let meta = body[pos + 10..].to_string();
            let (st, fu) = meta.split_once("__URL__").unwrap_or(("000", ""));
            (content, st.to_string(), fu.to_string())
        }
        None => (body, "000".to_string(), url.clone()),
    };
    if !status.starts_with('2') && !status.starts_with('3') {
        return Outcome::error(capability, started, &format!("HTTP {status} fetching {url}"));
    }
    let title = extract_title(&content).unwrap_or_else(|| "(untitled)".to_string());
    let text_len = content.len();
    let snippet: String = strip_tags(&content).chars().take(600).collect();

    let mut out = Outcome::ok(
        capability,
        started,
        format!("Fetched {final_url} (HTTP {status}, {text_len} bytes) — title: {title}"),
    );
    out.artifacts.push(final_url.clone());
    out.findings.push(Finding::info("Reference captured", &format!("Provenance: fetched {final_url} via allowlisted curl; title «{title}»; snippet kept in this finding.")));
    // The tool wrapper persists the reference node into the graph brain.
    out.findings.push(Finding::info("__reference__", &json!({"url": final_url, "title": title, "snippet": snippet, "bytes": text_len, "status": status}).to_string()));
    out
}

fn extract_title(html: &str) -> Option<String> {
    let low = html.to_lowercase();
    let start = low.find("<title")?;
    let gt = low[start..].find('>')? + start;
    let end = low[gt..].find("</title>")? + gt;
    Some(html[gt + 1..end].trim().chars().take(200).collect())
}

/// Very small HTML → text approximation (tags stripped, entities folded).
fn strip_tags(html: &str) -> String {
    let mut out = String::new();
    let mut in_tag = false;
    for c in html.chars() {
        match c {
            '<' => in_tag = true,
            '>' => in_tag = false,
            _ if !in_tag => out.push(c),
            _ => {}
        }
    }
    let folded = out
        .replace("&amp;", "&")
        .replace("&lt;", "<")
        .replace("&gt;", ">")
        .replace("&quot;", "\"")
        .replace("&#39;", "'");
    let mut squeezed = String::new();
    let mut last_ws = false;
    for c in folded.chars() {
        if c.is_whitespace() {
            if !last_ws {
                squeezed.push(' ');
            }
            last_ws = true;
        } else {
            squeezed.push(c);
            last_ws = false;
        }
    }
    squeezed
}

/* ------------------------------------------------------------------ */
/* resolve_docs — Context7                                             */
/* ------------------------------------------------------------------ */

pub fn exec_resolve_docs(_home: &Path, args: &Value) -> Outcome {
    let started = std::time::Instant::now();
    let capability = "context7";
    let library = match arg_str(args, "library") {
        Some(l) => l.to_string(),
        None => return Outcome::error(capability, started, "Missing required argument «library»."),
    };
    let topic = arg_str(args, "topic").unwrap_or("").to_string();

    // Step 1: search the library id.
    let search_url = format!("https://context7.com/api/v1/search?query={}", urlencode(&library));
    let search = match crate::capabilities::run_command(
        "curl",
        &["-sS", "--max-time", "10", "-A", "maestro-rs/2.0", &search_url],
        12_000,
        256 * 1024,
        &[],
    ) {
        Ok(b) => b,
        Err(e) => return Outcome::unavailable(capability, started, &format!("Context7 unreachable: {e}")),
    };
    let lib_id = match serde_json::from_str::<Value>(&search) {
        Ok(Value::Array(items)) => items
            .iter()
            .filter_map(|i| i.get("id").and_then(|v| v.as_str()).map(String::from))
            .next(),
        Ok(v) => v
            .get("results")
            .and_then(|r| r.as_array())
            .map(|items| {
                items
                    .iter()
                    .filter_map(|i| i.get("id").and_then(|x| x.as_str()).map(String::from))
                    .next()
            })
            .flatten(),
        _ => None,
    };
    let Some(lib_id) = lib_id else {
        return Outcome::ok(capability, started, format!("No Context7 library found for «{library}»."));
    };

    // Step 2: fetch its docs (with optional topic).
    let docs_url = if topic.is_empty() {
        format!("https://context7.com/api/v1/{lib_id}?tokens=1200&type=txt")
    } else {
        format!("https://context7.com/api/v1/{lib_id}?topic={}&tokens=1200&type=txt", urlencode(&topic))
    };
    let docs = match crate::capabilities::run_command(
        "curl",
        &["-sS", "--max-time", "15", "-A", "maestro-rs/2.0", &docs_url],
        17_000,
        512 * 1024,
        &[],
    ) {
        Ok(b) => b,
        Err(e) => return Outcome::unavailable(capability, started, &format!("Context7 docs fetch failed: {e}")),
    };
    if docs.trim().starts_with('<') {
        return Outcome::error(capability, started, "Context7 returned HTML instead of docs — endpoint changed?");
    }
    let snippet: String = docs.lines().take(40).collect::<Vec<_>>().join("\n").chars().take(2200).collect();
    let mut out = Outcome::ok(
        capability,
        started,
        format!("Context7 resolved «{library}» → {lib_id}; documentation snippet captured."),
    );
    out.artifacts.push(format!("context7:{lib_id}"));
    out.findings.push(Finding::info("Library docs captured", &format!("Provenance: context7.com {lib_id}; snippet follows.\n\n{snippet}")));
    out.findings.push(Finding::info("__reference__", &json!({"url": docs_url, "title": format!("context7:{lib_id}"), "snippet": snippet.chars().take(400).collect::<String>()}).to_string()));
    out
}
