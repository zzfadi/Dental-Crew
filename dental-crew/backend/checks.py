"""Output checks shared by the MCP server and the backend (API section 4).

Standard library only, and valid on Python 3.9, because the MCP server may run
on the Mac's plain python3. The backend re-runs these when it reads an inbox
file; that second check is the one that counts.
"""
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
APP_ROOT = os.path.dirname(HERE)

DISCLAIMER = "For dentist review only. Not a diagnosis. Not medical advice."
CLAIM_LAST_LINE = "For dentist review only. Not a diagnosis. Not billing advice."
HALLOWEEN_FOOTER = "Just for fun. Not dental advice."
CDT_RE = re.compile(r"\bD\d{4}\b")
RUN_ID_RE = re.compile(r"^R-[0-9a-f]{12}$")

# tool name -> run actions it may save for
TOOL_ACTIONS = {
    "save_analysis": ("analyze_image",),
    "save_note_draft": ("draft_note", "draft_post_op"),
    "save_claim_packet": ("draft_claim_packet",),
    "save_halloween": ("halloween",),
}

_FALLBACK_BANNED = [
    "disease", "decay", "infection", "pain", "bleeding", "inflamed", "cavity",
    "damage", "diagnosis", "treat", "risk", "healthy", "unhealthy",
]

_schema_cache = {}


def load_schema():
    if "s" not in _schema_cache:
        with open(os.path.join(HERE, "contract_schema.json"), encoding="utf-8") as f:
            _schema_cache["s"] = json.load(f)
    return _schema_cache["s"]


_TYPES = {
    "object": lambda v: isinstance(v, dict),
    "array": lambda v: isinstance(v, list),
    "string": lambda v: isinstance(v, str),
    "boolean": lambda v: isinstance(v, bool),
    "null": lambda v: v is None,
    "number": lambda v: isinstance(v, (int, float)) and not isinstance(v, bool),
    "integer": lambda v: isinstance(v, int) and not isinstance(v, bool),
}


def schema_errors(value, schema, path="$"):
    """First error of *value* against the subset of draft 2020-12 the contract uses.

    shortcut: covers type, enum, const, pattern, required, properties,
    additionalProperties and items only; upgrade if the contract grows.
    """
    if "type" in schema:
        types = schema["type"] if isinstance(schema["type"], list) else [schema["type"]]
        if not any(_TYPES[t](value) for t in types):
            return "%s: expected %s" % (path, " or ".join(types))
    if "const" in schema and value != schema["const"]:
        return "%s: must be exactly %r" % (path, schema["const"])
    if "enum" in schema and value not in schema["enum"]:
        return "%s: must be one of %s" % (path, ", ".join(map(str, schema["enum"])))
    # fullmatch: "$" in re.search also matches before a trailing newline ("11\n"; 0.3.3 break try)
    if "pattern" in schema and isinstance(value, str) and not re.fullmatch(schema["pattern"], value):
        return "%s: %r does not match %s" % (path, value, schema["pattern"])
    if isinstance(value, dict):
        for key in schema.get("required", []):
            if key not in value:
                return "%s: missing %s" % (path, key)
        props = schema.get("properties", {})
        for key, sub in value.items():
            if key in props:
                e = schema_errors(sub, props[key], "%s.%s" % (path, key))
                if e:
                    return e
            elif schema.get("additionalProperties") is False:
                return "%s: unknown field %s" % (path, key)
    if isinstance(value, list) and "items" in schema:
        for i, item in enumerate(value):
            e = schema_errors(item, schema["items"], "%s[%d]" % (path, i))
            if e:
                return e
    return None


# 0.3.3: the host drops an empty list from MCP tool arguments before they reach this
# server (live run R-14ea699279ce: the model sent "notes_considered": [], the dispatched
# arguments had no such key). A field the contract lets be empty or null is filled in
# when absent; a present value is never changed, so a wrong one is still refused.
RESULT_DEFAULTS = {"findings": [], "notes_considered": [], "follow_ups": []}
FINDING_DEFAULTS = {"tooth": None}


def fill_result_defaults(result):
    """Add absent empty-able fields to *result* in place; return it."""
    if isinstance(result, dict):
        for key, empty in RESULT_DEFAULTS.items():
            if key not in result:
                result[key] = list(empty)
        for f in result.get("findings") if isinstance(result.get("findings"), list) else []:
            if isinstance(f, dict):
                for key, empty in FINDING_DEFAULTS.items():
                    f.setdefault(key, empty)
    return result


def check_result(result):
    """None when *result* is a valid AnalysisResult, else the first error."""
    return schema_errors(result, load_schema())


def banned_words(app_root=APP_ROOT):
    path = os.path.join(app_root, "skills", "halloween-content", "references", "style.md")
    try:
        with open(path, encoding="utf-8") as f:
            for line in f:
                if line.startswith("Banned:"):
                    words = []
                    for part in line[len("Banned:"):].strip().rstrip(".").split(","):
                        part = part.strip()
                        if part and " " not in part:
                            words.extend(w for w in part.split("/") if w)
                    if words:
                        return words
    except OSError:
        pass
    return list(_FALLBACK_BANNED)


def _last_line(text):
    lines = [ln for ln in text.strip().splitlines() if ln.strip()]
    return lines[-1].strip() if lines else ""


def _str(payload, key, limit):
    v = payload.get(key)
    if not isinstance(v, str) or not v.strip():
        return ("schema_invalid", "%s must be a non-empty string" % key)
    if len(v) > limit:
        return ("too_long", "%s is over %d characters" % (key, limit))
    return None


# Caps on a saved AnalysisResult (build review r3 #7). The contract schema has none.
RESULT_STR_MAX = 1000
RESULT_LIST_MAX = 40
RESULT_JSON_MAX = 64 * 1024


def _strings(value, path="result"):
    """Yield (path, value) for every string and list in a nested JSON value."""
    if isinstance(value, str):
        yield path, value
    elif isinstance(value, list):
        yield path, value
        for i, v in enumerate(value):
            for x in _strings(v, "%s[%d]" % (path, i)):
                yield x
    elif isinstance(value, dict):
        for k, v in value.items():
            for x in _strings(v, "%s.%s" % (path, k)):
                yield x


def check_sizes_and_codes(value, root="result"):
    """(code, message) for the first oversized string or list, or CDT-like code, else None."""
    if len(json.dumps(value)) > RESULT_JSON_MAX:
        return ("too_long", "The result is over %d bytes." % RESULT_JSON_MAX)
    for path, v in _strings(value, root):
        if isinstance(v, list):
            if len(v) > RESULT_LIST_MAX:
                return ("too_long", "%s has more than %d items." % (path, RESULT_LIST_MAX))
            continue
        if len(v) > RESULT_STR_MAX:
            return ("too_long", "%s is over %d characters." % (path, RESULT_STR_MAX))
        if CDT_RE.search(v):
            return ("cdt_code_found", "Remove the code %s from %s." % (CDT_RE.search(v).group(0), path))
    return None


def check_payload(tool, action, payload, expect, app_root=APP_ROOT):
    """(code, message) when *payload* fails the tool's checks, else None."""
    if not isinstance(payload, dict):
        return ("schema_invalid", "arguments must be an object")
    if tool == "save_analysis":
        result = fill_result_defaults(payload.get("result"))
        e = check_result(result)
        if e:
            return ("schema_invalid", e)
        if result["image_path"] != expect.get("image_path"):
            return ("image_mismatch", "image_path must be %r" % expect.get("image_path"))
        return check_sizes_and_codes(result)
    if tool == "save_note_draft":
        limit = 20000 if action == "draft_note" else 1000
        for key, lim in (("title", 120), ("markdown", limit)):
            e = _str(payload, key, lim)
            if e:
                return e
        text = payload["title"] + "\n" + payload["markdown"]
        if CDT_RE.search(text):
            return ("cdt_code_found", "Remove the code %s." % CDT_RE.search(text).group(0))
        if action == "draft_note" and _last_line(payload["markdown"]) != DISCLAIMER:
            return ("missing_last_line", "The last line must be: " + DISCLAIMER)
        return None
    if tool == "save_claim_packet":
        e = _str(payload, "markdown", 40000)
        if e:
            return e
        md = payload["markdown"]
        if _last_line(md) != CLAIM_LAST_LINE:
            return ("missing_last_line", "The last line must be: " + CLAIM_LAST_LINE)
        for line in md.splitlines():
            if CDT_RE.search(line) and not line.rstrip().endswith("[plan, not checked]"):
                return ("cdt_code_found", "Remove the code %s." % CDT_RE.search(line).group(0))
        if "X-rays go out unmarked" not in md:
            return ("missing_required_text", "The packet must say: X-rays go out unmarked.")
        return None
    if tool == "save_halloween":
        for key in ("title", "caption", "poem", "costume"):
            e = _str(payload, key, 80 if key == "title" else 1000)
            if e:
                return e
        if re.search(r"[\x00-\x1f\x7f\x85\u2028\u2029]", payload["title"]):  # FIX-0.3.4 (live check #2)
            return ("schema_invalid", "title must be one line")
        e = _str(payload, "svg", 60000)
        if e:
            return e
        for key in ("title", "caption", "poem", "costume", "svg"):
            if CDT_RE.search(payload[key]):
                return ("cdt_code_found", "Remove the code %s from %s." % (CDT_RE.search(payload[key]).group(0), key))
        if payload.get("footer") != HALLOWEEN_FOOTER:
            return ("missing_last_line", "footer must be exactly: " + HALLOWEEN_FOOTER)
        svg = payload["svg"]
        root = re.search(r"<svg\b[^>]*>", svg, re.I)
        if not root or "viewBox" not in root.group(0):
            return ("svg_unsafe", "The SVG root needs a viewBox.")
        unsafe = [
            (r"<script", "script"), (r"\son[a-z]+\s*=", "event attribute"),
            (r"(?:xlink:)?href\s*=\s*[\"']\s*(?!#)", "outside link"),
            (r"<foreignObject", "foreignObject"), (r"<image\b", "image"),
        ]
        for pat, label in unsafe:
            if re.search(pat, svg, re.I):
                return ("svg_unsafe", "The SVG has a %s, which is not allowed." % label)
        text = " ".join(payload[k] for k in ("title", "caption", "poem", "costume"))
        # "trick or treat" is the holiday greeting, not a clinical "treat" (build review point 6).
        text = re.sub(r"\btrick[- ]or[- ]treat(?:ing|ers?)?\b", " ", text, flags=re.I)
        for word in banned_words(app_root):
            if re.search(r"\b%s\b" % re.escape(word), text, re.I):
                return ("banned_word", "Do not use the word %r." % word)
        return None
    return ("wrong_action", "unknown tool %s" % tool)
