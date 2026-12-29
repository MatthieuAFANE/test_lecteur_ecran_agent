# -*- coding: utf-8 -*-
"""
Add-on NVDA (Windows) pour le moteur d'audit RGAA 4.1.2 (rgaa-fabrique-test).
Installation sur VM/runner Windows :
  Copier le dossier `pilotes/nvda-addon` dans `%APPDATA%\\nvda\\addons\\rgaaAtDriver`
  et redémarrer NVDA (avec Firefox en français, base de référence RGAA 4.1.2).

Fonctionnalités exposées sur TCP 127.0.0.1:9234 (JSON-RPC 2.0, une ligne JSON par message) :
  - session.status               : version NVDA, OS, langue active
  - speech.clear                 : vide le tampon des annonces capturées
  - speech.getLog                : renvoie la liste horodatée des annonces brutes capturées
  - interaction.sendGesture      : envoie un geste NVDA (ex. "tab", "t", "control+alt+rightArrow", "NVDA+space")
  - rgaa.inspectCurrentObject    : renvoie rôle, nom, états, attributs IAccessible2 (dont `id` DOM !) et coordonnées tableau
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

    def _inspect_current(self):
        obj = api.getNavigatorObject() or api.getFocusObject()
        if not obj:
            return None
        ia2_attrs = getattr(obj, "IA2Attributes", None) or {}
        states = []
        try:
            states = sorted(str(controlTypes.State(s).name) for s in (obj.states or []))
        except Exception:
            states = [str(s) for s in (obj.states or [])]
        role_name = str(getattr(obj.role, "name", obj.role))
        return {
            "domId": ia2_attrs.get("id"),
            "tag": ia2_attrs.get("tag"),
            "xmlRoles": ia2_attrs.get("xml-roles"),
            "role": role_name,
            "nom": obj.name or "",
            "description": obj.description or "",
            "valeur": obj.value or "",
            "etats": states,
            "tableInfo": {
                "rowNumber": getattr(obj, "rowNumber", None),
                "columnNumber": getattr(obj, "columnNumber", None),
                "rowHeaderText": getattr(obj, "rowHeaderText", None),
                "columnHeaderText": getattr(obj, "columnHeaderText", None),
            },
        }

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
            done = threading.Event()
            err = {}

            def _send():
                try:
                    g = keyboardHandler.KeyboardInputGesture.fromName(gesture_id)
                    g.send()
                except Exception as e:
                    err["msg"] = str(e)
                finally:
                    done.set()

            wx.CallAfter(_send)
            done.wait(timeout=3.0)
            time.sleep(delay_ms / 1000.0)
            if "msg" in err:
                raise RuntimeError(err["msg"])
            return {"ok": True, "gesture": gesture_id}
        if method == "rgaa.inspectCurrentObject":
            res = {}
            done = threading.Event()

            def _read():
                try:
                    res["obj"] = self._inspect_current()
                finally:
                    done.set()

            wx.CallAfter(_read)
            done.wait(timeout=3.0)
            return res.get("obj")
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
