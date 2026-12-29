#!/usr/bin/env python3
"""
Sonde AT-SPI2 réelle (Linux / Firefox) rattachant l'arbre natif de la plateforme
aux ID_ELEMENT / attributs DOM `id` ou `data-rgaa-id` de la collecte.

Interroge :
- Rôle AT-SPI2 natif, nom accessible exposé à Orca, description, états (SHOWING, PRESSED, CHECKED, FOCUSED...)
- Interface Text (contenu textuel effectivement lisible par le lecteur d'écran)
- Interfaces Table et TableCell (nombre lignes/colonnes, caption, en-têtes de ligne/colonne réels par cellule !)
- Attributs Gecko (tag, id, xml-roles, live, atomic, relevant, hidden)
"""
import json
import sys
import warnings
import gi

warnings.filterwarnings("ignore", category=DeprecationWarning)
gi.require_version("Atspi", "2.0")
from gi.repository import Atspi


def safe_call(fn, default=None):
    try:
        return fn()
    except Exception:
        return default


def get_states(acc):
    st = safe_call(acc.get_state_set)
    if not st:
        return []
    out = []
    for s in safe_call(st.get_states, []) or []:
        try:
            out.append(Atspi.state_get_name(s))
        except Exception:
            out.append(str(s))
    return sorted(out)


def get_text(acc):
    ti = safe_call(acc.get_text_iface)
    if not ti:
        return None
    n = safe_call(ti.get_character_count, 0) or 0
    if n <= 0:
        return ""
    txt = safe_call(lambda: ti.get_text(0, min(n, 2000)), "")
    return (txt or "").replace("\ufffc", " ").strip()


def get_value(acc):
    vi = safe_call(acc.get_value_iface)
    if not vi:
        return None
    return {
        "courante": safe_call(vi.get_current_value),
        "minimum": safe_call(vi.get_minimum_value),
        "maximum": safe_call(vi.get_maximum_value),
    }


def get_actions(acc):
    ai = safe_call(acc.get_action_iface)
    if not ai:
        return []
    n = safe_call(ai.get_n_actions, 0) or 0
    return [safe_call(lambda i=i: ai.get_action_name(i), "") for i in range(min(n, 10))]


def inspect_table(acc):
    t = safe_call(acc.get_table_iface)
    if not t:
        return None
    nrows = safe_call(t.get_n_rows, 0) or 0
    ncols = safe_call(t.get_n_columns, 0) or 0
    cap = safe_call(t.get_caption)
    cap_name = safe_call(cap.get_name) if cap else None
    if cap and not cap_name:
        cap_name = get_text(cap)
    cellules = []
    for r in range(min(nrows, 20)):
        for c in range(min(ncols, 20)):
            cell = safe_call(lambda r=r, c=c: t.get_accessible_at(r, c))
            if not cell:
                continue
            attrs = safe_call(cell.get_attributes, {}) or {}
            col_hdr = safe_call(lambda c=c: t.get_column_header(c))
            row_hdr = safe_call(lambda r=r: t.get_row_header(r))
            # Also try TableCell interface (method name is get_table_cell in Atspi 2.x GI)
            tc = safe_call(cell.get_table_cell) if hasattr(cell, "get_table_cell") else None
            col_hdrs = []
            row_hdrs = []
            if tc:
                for h in safe_call(tc.get_column_header_cells, []) or []:
                    col_hdrs.append(safe_call(h.get_name) or get_text(h) or "")
                for h in safe_call(tc.get_row_header_cells, []) or []:
                    row_hdrs.append(safe_call(h.get_name) or get_text(h) or "")
            if not col_hdrs and col_hdr:
                h_txt = safe_call(col_hdr.get_name) or get_text(col_hdr) or ""
                if h_txt:
                    col_hdrs.append(h_txt)
            if not row_hdrs and row_hdr:
                h_txt = safe_call(row_hdr.get_name) or get_text(row_hdr) or ""
                if h_txt:
                    row_hdrs.append(h_txt)

            cellules.append({
                "ligne": r,
                "colonne": c,
                "domId": attrs.get("id"),
                "roleAtspi": safe_call(cell.get_role_name),
                "xmlRoles": attrs.get("xml-roles"),
                "tag": attrs.get("tag"),
                "nom": safe_call(cell.get_name) or get_text(cell) or "",
                "enTetesColonneExposes": [x for x in col_hdrs if x],
                "enTetesLigneExposes": [x for x in row_hdrs if x],
            })
    return {
        "nbLignes": nrows,
        "nbColonnes": ncols,
        "captionAtspi": cap_name,
        "cellules": cellules,
    }


def collect_subtree_text(acc, depth=0):
    if not acc or depth > 6:
        return ""
    parts = []
    name = safe_call(acc.get_name) or ""
    if name:
        parts.append(name.strip())
    txt = get_text(acc)
    if txt and txt not in parts:
        parts.append(txt)
    n = safe_call(acc.get_child_count, 0) or 0
    for i in range(min(n, 40)):
        sub = collect_subtree_text(safe_call(lambda i=i: acc.get_child_at_index(i)), depth + 1)
        if sub and sub not in parts:
            parts.append(sub)
    return " ".join(p for p in parts if p).strip()


def find_web_documents(desktop):
    docs = []

    def walk(acc, depth=0):
        if not acc or depth > 14:
            return
        role = safe_call(acc.get_role_name, "")
        if role == "document web":
            docs.append(acc)
            return
        n = safe_call(acc.get_child_count, 0) or 0
        for i in range(min(n, 80)):
            walk(safe_call(lambda i=i: acc.get_child_at_index(i)), depth + 1)

    for i in range(safe_call(desktop.get_child_count, 0) or 0):
        app = safe_call(lambda i=i: desktop.get_child_at_index(i))
        aname = (safe_call(app.get_name, "") or "").lower()
        if "firefox" in aname or "nightly" in aname or "gecko" in aname:
            walk(app, 0)
    return docs


def main():
    cibles = set(sys.argv[1:])
    desktop = Atspi.get_desktop(0)
    docs = find_web_documents(desktop)
    result = {
        "documentsTrouves": len(docs),
        "parDomId": {},
        "tousNoeuds": [],
    }

    for doc in docs:
        doc_title = safe_call(doc.get_name, "")
        doc_url = (safe_call(doc.get_attributes, {}) or {}).get("DocURL", "")

        def walk_doc(acc, depth=0):
            if not acc or depth > 25:
                return
            role = safe_call(acc.get_role_name, "")
            name = safe_call(acc.get_name, "") or ""
            desc = safe_call(acc.get_description, "") or ""
            attrs = safe_call(acc.get_attributes, {}) or {}
            dom_id = attrs.get("id")
            states = get_states(acc)

            if (cibles and dom_id in cibles) or (not cibles and dom_id):
                entry = {
                    "document": doc_title,
                    "url": doc_url,
                    "domId": dom_id,
                    "roleAtspi": role,
                    "nomAtspi": name,
                    "descriptionAtspi": desc,
                    "texteAtspi": get_text(acc),
                    "texteSousArbre": collect_subtree_text(acc),
                    "etatsAtspi": states,
                    "actionsAtspi": get_actions(acc),
                    "valeurAtspi": get_value(acc),
                    "attributsGecko": {
                        k: v for k, v in attrs.items()
                        if k in ("id", "tag", "xml-roles", "live", "atomic", "relevant", "busy", "hidden", "haspopup", "expanded", "pressed", "checked", "level")
                    },
                    "nbEnfantsAtspi": safe_call(acc.get_child_count, 0) or 0,
                }
                if role in ("table", "tree table"):
                    entry["tableauAtspi"] = inspect_table(acc)
                result["parDomId"][dom_id] = entry

            if role in ("heading", "canvas", "image", "table", "push button", "alert", "status bar", "section", "paragraph", "toggle button", "slider") and (dom_id or name):
                result["tousNoeuds"].append({
                    "domId": dom_id,
                    "role": role,
                    "nom": name[:120],
                    "tag": attrs.get("tag"),
                    "xmlRoles": attrs.get("xml-roles"),
                    "live": attrs.get("live"),
                })

            n = safe_call(acc.get_child_count, 0) or 0
            for i in range(min(n, 200)):
                walk_doc(safe_call(lambda i=i: acc.get_child_at_index(i)), depth + 1)

        walk_doc(doc, 0)

    print(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    main()
