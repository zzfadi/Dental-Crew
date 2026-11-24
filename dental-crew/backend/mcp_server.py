"""dental-crew store MCP server (API section 4). Stdio, standard library only.

Started by the agent as ``python3 backend/mcp_server.py`` (the gateway anchors
the relative path to the app root). The data folder is found from THIS file's
path, never from the current folder: <app root>/data. The server writes only
data/inbox/{run_id}.json and never touches data/kv/. No network.
Works on Python 3.9 and later.
"""
import datetime
import json
import os
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

import checks  # noqa: E402

APP_ROOT = os.path.dirname(HERE)
DATA_DIR = os.path.join(APP_ROOT, "data")
SERVER_INFO = {"name": "dental-crew-store", "version": "0.3.4"}
DEFAULT_PROTOCOL = "2024-11-05"

_RUN = {"type": "string", "description": "The Run id from the message, like R-0123456789ab."}
_S = {"type": "string"}
TOOLS = [
    {"name": "save_analysis",
     "description": "Save one dental image analysis result for a run. Schema: skills/dental-image-analysis/references/contract.md in this app.",
     "inputSchema": {"type": "object", "required": ["run_id", "result"],
                     "properties": {"run_id": _RUN, "result": {"type": "object"}}}},
    {"name": "save_note_draft",
     "description": "Save a chart note draft or a post-op message draft for a run.",
     "inputSchema": {"type": "object", "required": ["run_id", "title", "markdown"],
                     "properties": {"run_id": _RUN, "title": _S, "markdown": _S}}},
    {"name": "save_claim_packet",
     "description": "Save a claim packet draft (markdown) for a run.",
     "inputSchema": {"type": "object", "required": ["run_id", "markdown"],
                     "properties": {"run_id": _RUN, "markdown": _S}}},
    {"name": "save_halloween",
     "description": "Save a Halloween card (text and SVG) for a run. Never clinical.",
     "inputSchema": {"type": "object",
                     "required": ["run_id", "title", "caption", "poem", "costume", "svg", "footer"],
                     "properties": {"run_id": _RUN, "title": _S, "caption": _S, "poem": _S,
                                    "costume": _S, "svg": _S,
                                    "footer": {"type": "string", "const": checks.HALLOWEEN_FOOTER}}}},
]
_TOOL_NAMES = {t["name"] for t in TOOLS}


def _now():
    return datetime.datetime.now().astimezone().isoformat(timespec="seconds")


def _refuse(code, message):
    return {"content": [{"type": "text", "text": json.dumps(
        {"ok": False, "code": code, "message": message})}], "isError": True}


def _ok(body):
    return {"content": [{"type": "text", "text": json.dumps(body)}], "isError": False}


def _atomic_write(path, text):
    folder = os.path.dirname(path)
    os.makedirs(folder, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=folder, prefix=".tmp-", suffix=".json")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            f.write(text)
        os.replace(tmp, path)
    except BaseException:
        try:
            os.unlink(tmp)
        except OSError:
            pass
        raise


def call_tool(name, args, data_dir=DATA_DIR):
    if name not in _TOOL_NAMES:
        return _refuse("wrong_action", "There is no tool named %s." % name)
    if not isinstance(args, dict):
        return _refuse("schema_invalid", "Arguments must be an object.")
    run_id = args.get("run_id")
    if not isinstance(run_id, str) or not checks.RUN_ID_RE.match(run_id):
        return _refuse("unknown_run", "That run id is not one this app started.")
    run_dir = os.path.join(data_dir, "runs", run_id)
    try:
        with open(os.path.join(run_dir, "expect.json"), encoding="utf-8") as f:
            expect = json.load(f)
    except (OSError, ValueError):
        return _refuse("unknown_run", "That run id is not one this app started.")
    action = expect.get("action")
    if action not in checks.TOOL_ACTIONS[name]:
        return _refuse("wrong_action", "Run %s is a %s run; %s cannot save for it." % (run_id, action, name))
    if os.path.exists(os.path.join(run_dir, "done")):
        return _refuse("run_closed", "Run %s is already closed." % run_id)
    payload = {k: v for k, v in args.items() if k != "run_id"}
    bad = checks.check_payload(name, action, payload, expect, APP_ROOT)
    if bad:
        return _refuse(bad[0], bad[1])
    _atomic_write(os.path.join(data_dir, "inbox", run_id + ".json"),
                  json.dumps({"tool": name, "saved_at": _now(), "payload": payload}))
    body = {"ok": True, "run_id": run_id}
    if name == "save_analysis":
        body["findings"] = len(payload["result"]["findings"])
    elif name == "save_note_draft":
        body["chars"] = len(payload["markdown"])
    elif name == "save_claim_packet":
        body["sections"] = sum(1 for ln in payload["markdown"].splitlines() if ln.startswith("## "))
    return _ok(body)


def handle(msg):
    """One JSON-RPC message in, one response dict out (None for a notification)."""
    if not isinstance(msg, dict):
        return {"jsonrpc": "2.0", "id": None, "error": {"code": -32600, "message": "Invalid Request"}}
    mid = msg.get("id")
    method = msg.get("method")
    params = msg.get("params") or {}
    if mid is None:
        return None  # notification, e.g. notifications/initialized
    if method == "initialize":
        result = {"protocolVersion": params.get("protocolVersion") or DEFAULT_PROTOCOL,
                  "capabilities": {"tools": {"listChanged": False}}, "serverInfo": SERVER_INFO}
    elif method == "ping":
        result = {}
    elif method == "tools/list":
        result = {"tools": TOOLS}
    elif method == "tools/call":
        try:
            result = call_tool(params.get("name"), params.get("arguments"))
        except OSError as exc:
            result = _refuse("write_failed", "Could not save: %s" % exc.strerror)
    else:
        return {"jsonrpc": "2.0", "id": mid, "error": {"code": -32601, "message": "Method not found"}}
    return {"jsonrpc": "2.0", "id": mid, "result": result}


def main():
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            msg = json.loads(line)
        except ValueError:
            out = {"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": "Parse error"}}
        else:
            out = handle(msg)
        if out is not None:
            sys.stdout.write(json.dumps(out) + "\n")
            sys.stdout.flush()


if __name__ == "__main__":
    main()
