//! maestro-rs — entry point.
//!
//! A single Rust MCP server (stdio, newline-delimited JSON-RPC 2.0) that
//! reconstructs the Maestro Master Instructions: the methodology engine
//! (16 capabilities, 11 phases, 11 superpowers skills, 9-category quality
//! gate), the graph brain (persistent knowledge graph = shared memory and
//! agent communication bus) and the agent crew (gstack-style subagents with
//! real internal workers).

mod agents;
mod analyze;
mod browser;
mod capabilities;
mod design;
mod engine;
mod graph;
mod knowledge;
mod render;
mod research;
mod security;
mod selfcheck;
mod server;
mod text;
mod tools;
mod workflows;

use serde_json::{json, Map, Value};
use std::io::{BufRead, Write};
use std::path::PathBuf;
use std::sync::Mutex;
use tools::{error_text, Maestro};

const PROTOCOL_VERSION: &str = "2025-06-18";
const SERVER_NAME: &str = "maestro-rs";
const SERVER_VERSION: &str = "1.0.0";

fn main() {
    let home = std::env::var("MAESTRO_HOME")
        .map(PathBuf::from)
        .unwrap_or_else(|_| PathBuf::from("/home/z/my-project/.maestro"));
    let maestro = match Maestro::new(home) {
        Ok(m) => m,
        Err(e) => {
            eprintln!("fatal: {e}");
            std::process::exit(1);
        }
    };
    let state = Mutex::new(maestro);
    let stdin = std::io::stdin();
    let stdout = std::io::stdout();
    let mut out = stdout.lock();

    for line in stdin.lock().lines() {
        let line = match line {
            Ok(l) => l,
            Err(_) => break,
        };
        let trimmed = line.trim();
        if trimmed.is_empty() {
            continue;
        }
        let msg: Value = match serde_json::from_str(trimmed) {
            Ok(v) => v,
            Err(e) => {
                let _ = write_response(
                    &mut out,
                    &json!({ "jsonrpc": "2.0", "id": Value::Null, "error": { "code": -32700, "message": format!("Parse error: {e}") } }),
                );
                continue;
            }
        };
        // Notifications get no response.
        if msg.get("method").is_some() && msg.get("id").is_none() {
            continue;
        }
        let id = msg.get("id").cloned().unwrap_or(Value::Null);
        let method = msg.get("method").and_then(|m| m.as_str()).unwrap_or("");
        let params = msg.get("params").cloned().unwrap_or(json!({}));
        let response = handle(&state, method, &params, &id);
        if write_response(&mut out, &response).is_err() {
            break;
        }
    }
}

fn write_response(out: &mut dyn Write, v: &Value) -> std::io::Result<()> {
    serde_json::to_writer(&mut *out, v)?;
    out.write_all(b"\n")?;
    out.flush()
}

fn handle(state: &Mutex<Maestro>, method: &str, params: &Value, id: &Value) -> Value {
    let mut m = match state.lock() {
        Ok(g) => g,
        Err(_) => return rpc_error(id, -32603, "internal state poisoned"),
    };
    match method {
        "initialize" => {
            let client = params.get("clientInfo").cloned().unwrap_or(json!({}));
            json!({
                "jsonrpc": "2.0", "id": id,
                "result": {
                    "protocolVersion": PROTOCOL_VERSION,
                    "capabilities": { "tools": {}, "resources": {}, "prompts": {} },
                    "serverInfo": { "name": SERVER_NAME, "version": SERVER_VERSION },
                    "instructions": "Maestro reborn in Rust: orchestrate with orchestrate_task, keep evidence in record_finding / run_quality_gate, coordinate the crew with agent_* tools, and use the graph brain (graph_*) as the shared memory. Client: ".to_string() + &client.to_string()
                }
            })
        }
        "ping" => json!({ "jsonrpc": "2.0", "id": id, "result": {} }),
        "tools/list" => json!({ "jsonrpc": "2.0", "id": id, "result": server::tools_list() }),
        "tools/call" => {
            let name = params.get("name").and_then(|v| v.as_str()).unwrap_or("");
            let args: Map<String, Value> = params
                .get("arguments")
                .and_then(|v| v.as_object())
                .cloned()
                .unwrap_or_default();
            if name.is_empty() {
                return rpc_error(id, -32602, "tools/call requires a tool name");
            }
            let result = m.call_tool(name, &args);
            match result {
                Ok(v) => json!({ "jsonrpc": "2.0", "id": id, "result": v }),
                Err(e) => {
                    let err = error_text(&e);
                    json!({ "jsonrpc": "2.0", "id": id, "result": err })
                }
            }
        }
        "resources/list" => json!({ "jsonrpc": "2.0", "id": id, "result": server::resources_list(&m.k) }),
        "resources/read" => {
            let uri = params.get("uri").and_then(|v| v.as_str()).unwrap_or("");
            match server::resources_read(&mut m, uri) {
                Ok(v) => json!({ "jsonrpc": "2.0", "id": id, "result": v }),
                Err(e) => rpc_error(id, -32002, &e),
            }
        }
        "prompts/list" => json!({ "jsonrpc": "2.0", "id": id, "result": server::prompts_list() }),
        "prompts/get" => {
            let name = params.get("name").and_then(|v| v.as_str()).unwrap_or("");
            let arguments = params.get("arguments").cloned().unwrap_or(json!({}));
            match server::prompts_get(&mut m, name, &arguments) {
                Ok(v) => json!({ "jsonrpc": "2.0", "id": id, "result": v }),
                Err(e) => rpc_error(id, -32002, &e),
            }
        }
        other => rpc_error(id, -32601, &format!("Method not found: {other}")),
    }
}

fn rpc_error(id: &Value, code: i64, message: &str) -> Value {
    json!({ "jsonrpc": "2.0", "id": id, "error": { "code": code, "message": message } })
}
