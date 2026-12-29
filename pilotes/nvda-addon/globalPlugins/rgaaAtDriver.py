# -*- coding: utf-8 -*-
"""
Add-on NVDA (Windows) pour le moteur d'audit RGAA 4.1.2 (test_lecteur_ecran_agent / rgaa-fabrique-test).

Installation sur Windows :
  Exécuter `scripts/windows/installer-windows.ps1` ou copier `pilotes/nvda-addon`
  dans `%APPDATA%\\nvda\\addons\\rgaaAtDriver`, puis redémarrer NVDA.

Protocole JSON-RPC 2.0 sur TCP 127.0.0.1:9234 (une ligne JSON par message) :
  - session.status            : version NVDA, OS, langue active
  - speech.clear              : vide le journal des annonces capturées
  - speech.getLog             : renvoie les annonces horodatées brutes capturées avant synthèse
  - interaction.sendGesture   : envoie un geste NVDA ("tab", "t", "control+alt+rightArrow", "NVDA+space"...)
  - rgaa.inspectCurrentObject : inspecte l'objet navigateur/focus courant (IA2Attributes.id, rôle, états, tableau)
  - rgaa.inspectByDomIds      : parcourt le document Firefox actif et renvoie les nœuds NVDA/IA2 pour une liste d'IDs DOM
"""
import json
import platform
import socket
import threading
import time
import globalPluginHandler
import api
import controlTypes
import keyboardHandler
import languageHandler
import speech
import versionInfo
import wx

HOST = "127.0.0.1"
PORT = 9234


def _serialize_obj(obj):
    if not obj:
        return None
    ia2_attrs = getattr(obj, "IA2Attributes", None) or {}
    states = []
    try:
        states = sorted(str(controlTypes.State(s).name) for s in (obj.states or []))
    except Exception:
        states = [str(s) for s in (obj.states or [])]
    role_name = str(getattr(obj.role, "name", obj.role))
    table_info = None
    try:
        row_num = getattr(obj, "rowNumber", None)
        col_num = getattr(obj, "columnNumber", None)
        row_cnt = getattr(obj, "rowCount", None)
        col_cnt = getattr(obj, "columnCount", None)
        if any(x is not None for x in (row_num, col_num, row_cnt, col_cnt)):
            table_info = {
                "rowNumber": row_num,
                "columnNumber": col_num,
                "rowCount": row_cnt,
                "columnCount": col_cnt,
                "rowHeaderText": getattr(obj, "rowHeaderText", None),
                "columnHeaderText": getattr(obj, "columnHeaderText", None),
            }
    except Exception:
        table_info = None

    return {
        "domId": ia2_attrs.get("id"),
        "tag": ia2_attrs.get("tag"),
        "xmlRoles": ia2_attrs.get("xml-roles"),
        "live": ia2_attrs.get("live"),
        "role": role_name,
        "nom": obj.name or "",
        "description": obj.description or "",
        "valeur": obj.value or "",
        "etats": states,
        "nbEnfants": getattr(obj, "childCount", 0) or 0,
        "tableInfo": table_info,
    }


def _find_web_document():
    obj = api.getFocusObject() or api.getForegroundObject()
    cur = obj
    for _ in range(20):
        if not cur:
            break
        rname = str(getattr(cur.role, "name", cur.role)).upper()
        if "DOCUMENT" in rname:
            return cur
        cur = getattr(cur, "parent", None)
    # Fallback : descente depuis la fenêtre active
    fg = api.getForegroundObject()
    queue = [(fg, 0)] if fg else []
    while queue:
        node, depth = queue.pop(0)
        if not node or depth > 10:
            continue
        rname = str(getattr(node.role, "name", node.role)).upper()
        if "DOCUMENT" in rname:
            return node
        try:
            for child in (node.children or [])[:40]:
                queue.append((child, depth + 1))
        except Exception:
            pass
    return fg


def _inspect_dom_ids(dom_ids):
    cibles = set(x for x in (dom_ids or []) if x)
    doc = _find_web_document()
    found = {}
    if not doc or not cibles:
        return {"documentTrouve": bool(doc), "parDomId": found}

    visited = 0
    stack = [(doc, 0)]
    while stack and visited < 1500 and len(found) < len(cibles):
        node, depth = stack.pop()
        if not node or depth > 25:
            continue
        visited += 1
        ia2 = getattr(node, "IA2Attributes", None) or {}
        did = ia2.get("id")
        if did and did in cibles:
            data = _serialize_obj(node)
            # Pour un tableau, relever les cellules enfants (rôles & en-têtes)
            if data and "TABLE" in (data.get("role") or "").upper():
                cellules = []
                cstack = [(node, 0)]
                while cstack and len(cellules) < 80:
                    cn, cd = cstack.pop()
                    if not cn or cd > 6:
                        continue
                    cr = str(getattr(cn.role, "name", cn.role)).upper()
                    if any(k in cr for k in ("TABLECELL", "COLUMNHEADER", "ROWHEADER")):
                        cellules.append(_serialize_obj(cn))
                    try:
                        for ch in reversed((cn.children or [])[:40]):
                            cstack.append((ch, cd + 1))
                    except Exception:
                        pass
                data["cellules"] = cellules
            found[did] = data
        try:
            for ch in reversed((node.children or [])[:120]):
                stack.append((ch, depth + 1))
        except Exception:
            pass

    return {"documentTrouve": True, "parDomId": found}


class GlobalPlugin(globalPluginHandler.GlobalPlugin):
    def __init__(self):
        super().__init__()
        self._lock = threading.Lock()
        self._phrases = []
        self._running = True
        self._orig_speak = speech.speech.speak
        speech.speech.speak = self._hook_speak
        self._server_thread = threading.Thread(target=self._serve, daemon=True)
        self._server_thread.start()

    def terminate(self):
        self._running = False
        speech.speech.speak = self._orig_speak
        super().terminate()

    def _hook_speak(self, speechSequence, *args, **kwargs):
        textes = [item for item in speechSequence if isinstance(item, str) and item.strip()]
        if textes:
            with self._lock:
                self._phrases.append({
                    "horodatage": time.strftime("%H:%M:%S") + f".{int((time.time() % 1) * 1000):03d}",
                    "texte": " ".join(textes),
                })
        return self._orig_speak(speechSequence, *args, **kwargs)

    def _run_on_main(self, fn, timeout=5.0):
        res = {}
        done = threading.Event()

        def _exec():
            try:
                res["val"] = fn()
            except Exception as e:
                res["err"] = str(e)
            finally:
                done.set()

        wx.CallAfter(_exec)
        if not done.wait(timeout=timeout):
            raise TimeoutError("Délai dépassé sur le thread principal NVDA")
        if "err" in res:
            raise RuntimeError(res["err"])
        return res.get("val")

    def _dispatch(self, method, params):
        if method == "session.status":
            return {
                "os": f"Windows {platform.release()}",
                "nvdaVersion": versionInfo.version,
                "langue": languageHandler.getLanguage(),
            }
        if method == "speech.clear":
            with self._lock:
                self._phrases.clear()
            return {"ok": True}
        if method == "speech.getLog":
            with self._lock:
                return {"phrases": list(self._phrases)}
        if method == "interaction.sendGesture":
            gesture_id = params.get("gesture", "tab")
            delay_ms = int(params.get("delayMs", 500))
            self._run_on_main(lambda: keyboardHandler.KeyboardInputGesture.fromName(gesture_id).send())
            time.sleep(delay_ms / 1000.0)
            return {"ok": True, "gesture": gesture_id}
        if method == "rgaa.inspectCurrentObject":
            return self._run_on_main(lambda: _serialize_obj(api.getFocusObject() or api.getNavigatorObject()))
        if method == "rgaa.inspectByDomIds":
            dom_ids = params.get("domIds") or []
            return self._run_on_main(lambda: _inspect_dom_ids(dom_ids), timeout=8.0)
        raise ValueError(f"Méthode inconnue : {method}")

    def _serve(self):
        srv = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        srv.bind((HOST, PORT))
        srv.listen(5)
        srv.settimeout(1.0)
        while self._running:
            try:
                conn, _ = srv.accept()
            except socket.timeout:
                continue
            except Exception:
                break
            with conn:
                data = b""
                while not data.endswith(b"\n"):
                    chunk = conn.recv(4096)
                    if not chunk:
                        break
                    data += chunk
                if not data:
                    continue
                try:
                    req = json.loads(data.decode("utf-8"))
                    result = self._dispatch(req.get("method"), req.get("params") or {})
                    resp = {"jsonrpc": "2.0", "id": req.get("id"), "result": result}
                except Exception as e:
                    resp = {"jsonrpc": "2.0", "id": None, "error": {"code": -32000, "message": str(e)}}
                conn.sendall((json.dumps(resp, ensure_ascii=False) + "\n").encode("utf-8"))
        srv.close()
