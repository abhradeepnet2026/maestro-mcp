//! Security scan — port of the Cloudflare security-audit-skill checklists to a
//! native Rust scanner: secrets, risky patterns, committed env files, loose
//! permissions. Secrets are always masked in output.

use crate::capabilities::{arg_str, arg_u64, walk_files, Finding, Outcome};
use std::path::Path;

struct Pattern {
    name: &'static str,
    severity: &'static str,
    /// (needle, optional second needle that must also appear)
    needle: &'static str,
    also: Option<&'static str>,
    /// true → only scan code files (reduce false positives in docs)
    code_only: bool,
    mask: bool,
}

const PATTERNS: &[Pattern] = &[
    Pattern { name: "Private key material", severity: "high", needle: "PRIVATE KEY-----", also: Some("-----BEGIN"), code_only: false, mask: true },
    Pattern { name: "AWS access key id", severity: "high", needle: "AKIA", also: None, code_only: false, mask: true },
    Pattern { name: "Google API key", severity: "high", needle: "AIza", also: None, code_only: false, mask: true },
    Pattern { name: "GitHub token", severity: "high", needle: "ghp_", also: None, code_only: false, mask: true },
    Pattern { name: "GitHub token", severity: "high", needle: "gho_", also: None, code_only: false, mask: true },
    Pattern { name: "GitHub token", severity: "high", needle: "ghs_", also: None, code_only: false, mask: true },
    Pattern { name: "Slack token", severity: "high", needle: "xox", also: None, code_only: false, mask: true },
    Pattern { name: "OpenAI-style secret key", severity: "medium", needle: "sk-", also: None, code_only: false, mask: true },
    Pattern { name: "Hardcoded credential assignment", severity: "medium", needle: "assword", also: None, code_only: true, mask: false },
    Pattern { name: "Generic api key assignment", severity: "medium", needle: "api_key", also: None, code_only: true, mask: false },
    Pattern { name: "eval() usage", severity: "medium", needle: "eval(", also: None, code_only: true, mask: false },
    Pattern { name: "dangerouslySetInnerHTML", severity: "medium", needle: "dangerouslySetInnerHTML", also: None, code_only: true, mask: false },
    Pattern { name: "innerHTML assignment", severity: "low", needle: ".innerHTML =", also: None, code_only: true, mask: false },
    Pattern { name: "document.write usage", severity: "low", needle: "document.write(", also: None, code_only: true, mask: false },
    Pattern { name: "shell with user input", severity: "medium", needle: "child_process", also: None, code_only: true, mask: false },
    Pattern { name: "shell=True (python)", severity: "medium", needle: "shell=True", also: None, code_only: true, mask: false },
    Pattern { name: "pickle.loads deserialization", severity: "medium", needle: "pickle.loads", also: None, code_only: true, mask: false },
    Pattern { name: "TLS verification disabled", severity: "high", needle: "verify=False", also: None, code_only: true, mask: false },
    Pattern { name: "TLS verification disabled", severity: "high", needle: "InsecureSkipVerify", also: None, code_only: true, mask: false },
    Pattern { name: "Weak hash (md5)", severity: "low", needle: "md5(", also: None, code_only: true, mask: false },
    Pattern { name: "Weak hash (sha1)", severity: "low", needle: "sha1(", also: None, code_only: true, mask: false },
    Pattern { name: "chmod 777", severity: "medium", needle: "chmod 777", also: None, code_only: false, mask: false },
];

fn is_code_file(ext: &str) -> bool {
    matches!(ext, "rs" | "ts" | "tsx" | "js" | "jsx" | "mjs" | "py" | "go" | "java" | "c" | "h" | "cpp" | "sh" | "rb" | "php")
}

fn is_text_file(name: &str, ext: &str) -> bool {
    if ext.is_empty() && !name.starts_with('.') {
        return true; // Dockerfile, Makefile…
    }
    matches!(ext, "env" | "txt" | "json" | "toml" | "yaml" | "yml" | "cfg" | "ini" | "conf" | "md" | "sh" | "example" | "pem" | "key" | "pub")
}

pub fn exec_security_scan(_home: &Path, args: &serde_json::Value) -> Outcome {
    let started = std::time::Instant::now();
    let capability = "cloudflare-security-audit";
    let path_s = match arg_str(args, "path") {
        Some(p) => p.to_string(),
        None => return Outcome::error(capability, started, "Missing required argument «path»."),
    };
    let max_files = arg_u64(args, "maxFiles").unwrap_or(1200) as usize;
    let root = Path::new(&path_s);
    if !root.is_dir() {
        return Outcome::error(capability, started, &format!("Not a directory: {path_s}"));
    }
    let mut findings: Vec<Finding> = Vec::new();
    let mut files_scanned = 0usize;
    let mut env_committed = false;

    walk_files(root, max_files, &mut |path| {
        let name = path.file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or_default();
        let ext = path.extension().and_then(|e| e.to_str()).unwrap_or("").to_lowercase();
        // Committed .env (real secrets file, not .env.example)
        if name == ".env" {
            env_committed = true;
            findings.push(Finding::info("Committed .env file", "Environment files often carry secrets; keep them out of version control (commit .env.example instead).").at(&path.to_string_lossy(), 0).sev("high"));
        }
        if name == ".env.example" || name.ends_with(".example") {
            return true;
        }
        let code = is_code_file(&ext);
        let text = is_text_file(&name, &ext) || code;
        if !text {
            return true;
        }
        let content = match crate::capabilities::read_capped(path, 512 * 1024) {
            Some(c) => c,
            None => return true,
        };
        files_scanned += 1;
        for line in content.lines().take(20000).enumerate() {
            let (idx, raw) = line;
            let low = raw.to_lowercase();
            for p in PATTERNS {
                if p.code_only && !code {
                    continue;
                }
                // secrets only on plausible token shapes; credential words validated below
                let hit = match p.name {
                    "AWS access key id" => raw.contains(p.needle) && looks_like_aws_key(raw),
                    "Google API key" => raw.contains(p.needle) && raw.len() > 40,
                    "GitHub token" => raw.contains(p.needle),
                    "Slack token" => raw.contains("xoxb-") || raw.contains("xoxp-") || raw.contains("xoxa-") || raw.contains("xoxr-") || raw.contains("xoxs-"),
                    "OpenAI-style secret key" => low.contains("sk-") && raw.matches('-').count() >= 3 && raw.len() > 30,
                    "Hardcoded credential assignment" => low.contains(p.needle) && (low.contains("=") || low.contains(":")) && (low.contains("\"") || low.contains("'")) && !low.contains("process.env") && !low.contains("placeholder") && !low.contains("example"),
                    "Generic api key assignment" => low.contains(p.needle) && (low.contains("=") || low.contains(":")) && !low.contains("process.env") && !low.contains("schema"),
                    _ => raw.contains(p.needle) && p.also.map(|a| raw.contains(a)).unwrap_or(true),
                };
                if hit {
                    let detail = if p.mask {
                        let token: String = raw
                            .chars()
                            .filter(|c| c.is_ascii_alphanumeric() || *c == '_' || *c == '-' || *c == '.' || *c == '=')
                            .collect();
                        let masked = extract_token(&raw).map(|t| crate::capabilities::mask_secret(&t)).unwrap_or_else(|| token.chars().take(30).collect());
                        format!("Secret-shaped content detected and masked: {masked}")
                    } else {
                        format!("Matched «{}» in this line.", p.needle)
                    };
                    findings.push(
                        Finding::info(p.name, &detail)
                            .at(&path.to_string_lossy(), (idx + 1) as u64)
                            .sev(p.severity),
                    );
                    // one hit per pattern per file is enough signal
                    break;
                }
            }
        }
        // loose permissions on sensitive files (unix)
        #[cfg(unix)]
        {
            let sensitive = name == ".env" || name.starts_with("id_rsa") || ext == "pem" || ext == "key";
            if sensitive {
                use std::os::unix::fs::PermissionsExt;
                if let Ok(meta) = std::fs::metadata(path) {
                    let mode = meta.permissions().mode();
                    if mode & 0o077 != 0 {
                        findings.push(
                            Finding::info("Loose permissions on sensitive file", &format!("Mode {mode:o} grants group/other access; restrict to 0600."))
                                .at(&path.to_string_lossy(), 0)
                                .sev("medium"),
                        );
                    }
                }
            }
        }
        true
    });

    let high = findings.iter().filter(|f| f.severity == "high").count();
    let medium = findings.iter().filter(|f| f.severity == "medium").count();
    let low = findings.iter().filter(|f| f.severity == "low").count();
    let summary = format!(
        "Scanned {files_scanned} files under {path_s}: {} findings ({} high, {} medium, {} low). Secrets are masked in all output.",
        findings.len(), high, medium, low
    );
    let mut out = Outcome::ok(capability, started, summary);
    if findings.is_empty() {
        out.findings.push(Finding::info("Clean scan", "No secret or risky patterns matched. This scan is pattern-based and does not replace a full security audit."));
    } else {
        out.findings = findings;
    }
    out
}

fn looks_like_aws_key(line: &str) -> bool {
    // AKIA + 16 [0-9A-Z]
    if let Some(pos) = line.find("AKIA") {
        let tail: String = line[pos + 4..].chars().filter(|c| c.is_ascii_uppercase() || c.is_ascii_digit()).take(16).collect();
        return tail.len() == 16;
    }
    false
}

/// Extract the most secret-looking token from a line for masking.
fn extract_token(line: &str) -> Option<String> {
    let mut best: Option<String> = None;
    for raw in line.split(|c: char| c.is_whitespace() || c == '"' || c == '\'' || c == '=' || c == ':' || c == ',') {
        if raw.len() >= 16 && raw.chars().any(|c| c.is_ascii_alphanumeric()) {
            let alpha = raw.chars().filter(|c| c.is_ascii_alphanumeric()).count();
            if alpha >= 12 {
                match &best {
                    Some(b) if b.len() >= raw.len() => {}
                    _ => best = Some(raw.to_string()),
                }
            }
        }
    }
    best
}
