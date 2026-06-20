#!/usr/bin/env python3
"""
twenty-bootstrap.py -- idempotent schema provisioner for Phase 14 CRM.

Creates:
  * 10 custom fields on the Person object
  * Patches 8 Spanish stages onto Opportunity.stage

Requirements: Python 3.12+, httpx (pip install httpx).
Env:
  TWENTY_BASE_URL  default http://100.64.0.20:3000 (Tailscale IP).
                   Docker port bind pins Twenty to this IP on VPS-2 (Pitfall H),
                   so 127.0.0.1:3000 is NOT open. Override to the HTTPS public URL
                   when running from a dev machine without Tailscale.
  TWENTY_API_KEY   required (Bearer token from Settings -> API & Webhooks)
  BOOTSTRAP_DRYRUN any truthy value -> no writes, just report diffs

Run:
  export TWENTY_API_KEY=...
  python3 twenty-bootstrap.py
  python3 twenty-bootstrap.py   # second run: all skips, exit 0 (idempotency check)

Design notes (discovered during live bootstrap runs):
  * The `_extract` helper tolerates both {data: {...}} and {...} wrappers --
    Twenty's REST has been known to vary by endpoint.
  * Field-type enum casing: v2.0.0 uses SCREAMING_SNAKE_CASE (PHONES,
    MULTI_SELECT, SELECT, NUMBER, RICH_TEXT) -- verified against the live v2.0.0
    Metadata API on 2026-04-21. All 10 POSTs succeeded with these literal types.
  * Stage PATCH gotcha (the design notes Pitfall D / Open Question #2):
      PATCH /rest/metadata/fields/{id} with just {options: [...]} returns
      400 "Multiple validation errors occurred while updating field".
      Works when each option includes an `id` UUID AND the payload carries
      `defaultValue` matching an existing option value (wrapped in single
      quotes, e.g. "'NUEVO'"). Existing option IDs (returned by GET) are
      reused where the value matches; new option values get a fresh uuid4.
  * Script is safe to re-run because every write is gated by an existence check
    (and the stage comparator ignores `id` so re-runs produce a skip).
"""
from __future__ import annotations

import os
import sys
import uuid
from typing import Any

import httpx

BASE = os.environ.get("TWENTY_BASE_URL", "http://100.64.0.20:3000").rstrip("/")
KEY = os.environ["TWENTY_API_KEY"]  # KeyError -> fail fast with clear message
DRYRUN = bool(os.environ.get("BOOTSTRAP_DRYRUN"))
HEADERS = {"Authorization": f"Bearer {KEY}", "Content-Type": "application/json"}
CLIENT = httpx.Client(base_url=BASE, headers=HEADERS, timeout=15.0)

# === Field definitions (authoritative -- matches the design notes Field Type Mapping) ===
PERSON_FIELDS: list[dict[str, Any]] = [
    {
        "name": "whatsappNumber",
        "label": "WhatsApp Number",
        "type": "PHONES",
        "description": "Primary WhatsApp contact",
    },
    {
        "name": "developmentInterest",
        "label": "Development Interest",
        "type": "MULTI_SELECT",
        "options": [
            {"value": "MAREA_33",     "label": "Marea 33",     "position": 0, "color": "blue"},
            {"value": "SELVA_36", "label": "Selva 36", "position": 1, "color": "green"},
        ],
    },
    {
        "name": "budgetRange",
        "label": "Budget Range",
        "type": "SELECT",
        "options": [
            {"value": "UNDER_250K",      "label": "Under $250K",  "position": 0, "color": "gray"},
            {"value": "RANGE_250K_500K", "label": "$250K-$500K",  "position": 1, "color": "blue"},
            {"value": "RANGE_500K_1M",   "label": "$500K-$1M",    "position": 2, "color": "purple"},
            {"value": "OVER_1M",         "label": "Over $1M",     "position": 3, "color": "green"},
            {"value": "UNKNOWN",         "label": "Unknown",      "position": 4, "color": "gray"},
        ],
    },
    {
        "name": "buyerType",
        "label": "Buyer Type",
        "type": "SELECT",
        "options": [
            {"value": "INVESTOR",          "label": "Investor",          "position": 0, "color": "purple"},
            {"value": "PRIMARY_RESIDENCE", "label": "Primary Residence", "position": 1, "color": "green"},
            {"value": "VACATION_HOME",     "label": "Vacation Home",     "position": 2, "color": "orange"},
            {"value": "UNKNOWN",           "label": "Unknown",           "position": 3, "color": "gray"},
        ],
    },
    {
        "name": "nationality",
        "label": "Nationality",
        "type": "SELECT",
        "options": [
            {"value": "MEXICAN",  "label": "Mexican",  "position": 0, "color": "green"},
            {"value": "US",       "label": "US",       "position": 1, "color": "blue"},
            {"value": "CANADIAN", "label": "Canadian", "position": 2, "color": "red"},
            {"value": "EUROPEAN", "label": "European", "position": 3, "color": "purple"},
            {"value": "OTHER",    "label": "Other",    "position": 4, "color": "gray"},
            {"value": "UNKNOWN",  "label": "Unknown",  "position": 5, "color": "gray"},
        ],
    },
    {
        "name": "timeline",
        "label": "Timeline",
        "type": "SELECT",
        "options": [
            {"value": "IMMEDIATE", "label": "Immediate (<3mo)",   "position": 0, "color": "red"},
            {"value": "NEAR_TERM", "label": "Near-term (3-6mo)",  "position": 1, "color": "orange"},
            {"value": "MID_TERM",  "label": "Mid-term (6-12mo)",  "position": 2, "color": "yellow"},
            {"value": "LONG_TERM", "label": "Long-term (12mo+)",  "position": 3, "color": "blue"},
            {"value": "UNKNOWN",   "label": "Unknown",            "position": 4, "color": "gray"},
        ],
    },
    {
        "name": "leadSource",
        "label": "Lead Source",
        "type": "SELECT",
        "options": [
            {"value": "WEB_CHAT",          "label": "Web Chat",          "position": 0, "color": "turquoise"},
            {"value": "WHATSAPP",          "label": "WhatsApp",          "position": 1, "color": "green"},
            {"value": "VOICE_CALL",        "label": "Voice Call",        "position": 2, "color": "orange"},
            {"value": "CONTACT_FORM",      "label": "Contact Form",      "position": 3, "color": "blue"},
            {"value": "REFERRAL",          "label": "Referral",          "position": 4, "color": "purple"},
            {"value": "HISTORICAL_IMPORT", "label": "Historical Import", "position": 5, "color": "gray"},
            {"value": "OTHER",             "label": "Other",             "position": 6, "color": "gray"},
        ],
    },
    {
        "name": "leadScore",
        "label": "Lead Score",
        "type": "NUMBER",
        "description": "Integer 0-100",
    },
    {
        "name": "qualificationSummary",
        "label": "Qualification Summary",
        "type": "RICH_TEXT",
    },
    {
        "name": "aiConversationSummary",
        "label": "AI Conversation Summary",
        "type": "RICH_TEXT",
    },
]

OPPORTUNITY_STAGES: list[dict[str, Any]] = [
    {"value": "NUEVO",           "label": "Nuevo",            "position": 0, "color": "gray"},
    {"value": "CONTACTADO",      "label": "Contactado",       "position": 1, "color": "blue"},
    {"value": "CALIFICADO",      "label": "Calificado",       "position": 2, "color": "turquoise"},
    {"value": "VISITA_AGENDADA", "label": "Visita Agendada",  "position": 3, "color": "sky"},
    {"value": "NEGOCIACION",     "label": "Negociacion",      "position": 4, "color": "purple"},
    {"value": "RESERVADO",       "label": "Reservado",        "position": 5, "color": "orange"},
    {"value": "CERRADO",         "label": "Cerrado",          "position": 6, "color": "green"},
    {"value": "PERDIDO",         "label": "Perdido",          "position": 7, "color": "red"},
]

# Labels keep Spanish accents; value stays ASCII so queries/URLs are safe.
OPPORTUNITY_STAGES[4]["label"] = "Negociación"


# === API helpers ===
def _extract(resp: dict, *path: str) -> Any:
    """Unwrap both {...} and {data:{...}} variants (Twenty's REST varies by endpoint)."""
    node: Any = resp
    if isinstance(node, dict) and "data" in node and isinstance(node["data"], dict):
        node = node["data"]
    if not path:
        return node
    for key in path:
        if isinstance(node, dict) and key in node:
            node = node[key]
        else:
            return None
    return node


def list_objects() -> list[dict]:
    r = CLIENT.get("/rest/metadata/objects")
    r.raise_for_status()
    body = r.json()
    objs = _extract(body, "objects")
    if objs is None:
        # Some wrappers: { objects: [...] } directly (no 'data')
        objs = body.get("objects") if isinstance(body, dict) else None
    if objs is None:
        raise SystemExit(f"unexpected objects response: {r.text[:200]}")
    return objs


def find_object(name_singular: str) -> dict:
    for obj in list_objects():
        if obj.get("nameSingular") == name_singular:
            return obj
    raise SystemExit(f"object '{name_singular}' not found")


def list_fields(object_id: str) -> list[dict]:
    r = CLIENT.get(f"/rest/metadata/objects/{object_id}")
    r.raise_for_status()
    body = r.json()
    fields = _extract(body, "object", "fields")
    if fields is None:
        fields = _extract(body, "fields")
    if fields is None and isinstance(body, dict):
        obj = body.get("object") or body
        if isinstance(obj, dict):
            fields = obj.get("fields")
    return fields or []


def create_field(object_id: str, spec: dict) -> str:
    payload = {"objectMetadataId": object_id, **spec}
    if DRYRUN:
        return "DRYRUN"
    r = CLIENT.post("/rest/metadata/fields", json=payload)
    if r.status_code not in (200, 201):
        raise SystemExit(
            f"create field {spec['name']} FAILED {r.status_code}: {r.text}"
        )
    body = r.json()
    return (
        _extract(body, "createField", "id")
        or _extract(body, "field", "id")
        or _extract(body, "id")
        or (body.get("id") if isinstance(body, dict) else None)
        or "?"
    )


def patch_field_options(
    field_id: str, options: list[dict], default_value: str | None = None
) -> None:
    if DRYRUN:
        return
    payload: dict[str, Any] = {"options": options}
    if default_value is not None:
        payload["defaultValue"] = default_value
    r = CLIENT.patch(f"/rest/metadata/fields/{field_id}", json=payload)
    if r.status_code not in (200, 201):
        raise SystemExit(
            f"patch field options FAILED {r.status_code}: {r.text}"
        )


def options_equal(a: list[dict], b: list[dict]) -> bool:
    """Compare option sets ignoring `id` (Twenty always adds UUIDs server-side)."""
    def canon(opts: list[dict]) -> list[tuple]:
        return sorted(
            (o.get("value"), o.get("label"), o.get("position"), o.get("color"))
            for o in (opts or [])
        )
    return canon(a) == canon(b)


def merge_option_ids(
    target: list[dict], current: list[dict]
) -> list[dict]:
    """Return target options with `id` fields reused from current-by-value.
    New options (unmatched value) get a freshly-generated uuid4. Required by
    Twenty's PATCH shape to avoid 400 validation errors.
    """
    by_value = {o.get("value"): o.get("id") for o in (current or []) if o.get("id")}
    merged: list[dict] = []
    for spec in target:
        out = dict(spec)
        out["id"] = by_value.get(spec["value"]) or str(uuid.uuid4())
        merged.append(out)
    return merged


# === Provisioning flow ===
def provision_person_fields() -> tuple[int, int]:
    print("[person] fetching current schema")
    person = find_object("person")
    existing = {f["name"]: f for f in list_fields(person["id"])}
    created = skipped = 0
    for spec in PERSON_FIELDS:
        if spec["name"] in existing:
            print(f"  skip {spec['name']} (exists)")
            skipped += 1
            continue
        create_field(person["id"], spec)
        print(f"  created {spec['name']}")
        created += 1
    return created, skipped


def provision_opportunity_stage() -> str:
    print("[opportunity.stage] fetching current schema")
    opp = find_object("opportunity")
    fields = list_fields(opp["id"])
    stage = next((f for f in fields if f["name"] == "stage"), None)
    if stage is None:
        raise SystemExit(
            "opportunity.stage field not found -- Twenty default schema missing?"
        )

    current_opts = stage.get("options") or []
    if options_equal(current_opts, OPPORTUNITY_STAGES):
        print("  skip stage options (exists, match)")
        return "skip"

    print(
        f"  patching stage options ({len(current_opts)} -> {len(OPPORTUNITY_STAGES)})"
    )
    # Twenty requires `id` UUIDs on each option AND a defaultValue that
    # references an existing value (wrapped in single quotes like "'NUEVO'").
    # Preserve existing option IDs so the default value remains valid during
    # the PATCH transition.
    merged = merge_option_ids(OPPORTUNITY_STAGES, current_opts)
    default_value = f"'{OPPORTUNITY_STAGES[0]['value']}'"  # "'NUEVO'"
    patch_field_options(stage["id"], merged, default_value=default_value)
    return "patched"


def main() -> int:
    print(f"==> bootstrap target: {BASE}  dryrun={DRYRUN}")
    p_created, p_skipped = provision_person_fields()
    stage_result = provision_opportunity_stage()
    print(
        f"\nsummary: person fields created={p_created} skipped={p_skipped}"
        f"  stage={stage_result}"
    )
    # Idempotency gate: a second run should yield p_created=0 and stage=skip.
    return 0


if __name__ == "__main__":
    sys.exit(main())
