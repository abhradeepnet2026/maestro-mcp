# Installation and Runtime

## One product

`maestro-rs` is a single static Rust binary (≈1.66 MB, `serde`/`serde_json`
only). Build: `cargo build --release` inside `maestro-rs/`; the binary is
`target/release/maestro-rs` (conventionally copied to `bin/maestro-rs-bin`).

Register once in any MCP client (`.mcp.json`):

```json
{ "mcpServers": { "maestro-rs": {
    "command": "/home/z/my-project/mcp-stack/maestro-rs/bin/maestro-rs-bin",
    "env": { "MAESTRO_HOME": "/home/z/my-project/.maestro" }
} } }
```

No other MCP server, plugin or upstream repository needs to be installed,
registered, cloned or running for the integrated capabilities. Verify after
install with `tools/list` (39 tools) and `capability_selfcheck` (expect 17/17
PASS in this environment).

## Runtime requirements

| Requirement | Needed by | Present in this environment |
|---|---|---|
| none | 13 of 16 capabilities, incl. graph brain, crew, craft loop, security scan, design/simplicity reviews, repo analysis, understanding, workflows, build patterns | yes (in-binary) |
| network + system `curl` | `research_web` (scrapling), `resolve_docs` (context7) | yes |
| node runtime + `playwright` npm package + a Chromium | `browser_check` (playwright) | yes — `/home/z/my-project/mcp-stack/node_modules` + `ms-playwright/chromium-1255` |

Environment overrides (all optional): `MAESTRO_HOME`, `MAESTRO_NODE_BIN`,
`MAESTRO_NODE_MODULES`, `MAESTRO_PLAYWRIGHT_BROWSERS`, `MAESTRO_CHROMIUM_PATH`.

Missing externals degrade honestly: the tool returns a structured
`unavailable` outcome with the exact diagnostic (`capability_status` shows
which externals are ready). Core Maestro functionality never requires them.

## Browser runtime detail

The Playwright integration deliberately drives the **local Playwright CLI
runtime** through a native bridge (allowlisted `node` + a generated probe
script) rather than shipping the TypeScript MCP server: the browser binary is
discovered via `MAESTRO_CHROMIUM_PATH` or auto-detected under the browsers
path (full Chromium runs headless even when the headless-shell download is
absent). Navigation is limited to http/https/about:blank, with hard timeouts
and capped output.

## Upgrading

The brain is append-logged JSON; new binary versions read the same stores.
After any upgrade, re-run `capability_selfcheck` — the evidence ledger is the
status of record (`capabilities.json` regenerates from it).
