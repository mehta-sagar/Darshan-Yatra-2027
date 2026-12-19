import Foundation

/// JavaScript injected into the web app at document start.
/// - Tells the page it runs inside the iPhone app (window.YatraNative).
/// - Sends the family identity (name, device, family code, language) to native when it changes.
/// - Replaces navigator.geolocation with the native one (one iOS permission, works in background).
/// - Adds a temporary 👪 button next to SOS until the web app ships its own #findBtn.
enum Bridge {
    static let js = #"""
(function () {
  if (window.YatraNative) return;
  var post = function (m) { try { window.webkit.messageHandlers.yatra.postMessage(m); } catch (e) {} };
  window.YatraNative = {
    version: 1, platform: "ios",
    findFamily: function (device) { post({ action: "findFamily", device: device || null }); },
    haptic: function (kind) { post({ action: "haptic", kind: kind || "light" }); }
  };

  // ---- identity ----
  var KEYS = ["famKey", "familyCode", "me", "device", "lang", "shareLoc", "relay"];
  var sendIdentity = function () {
    var o = { action: "identity" };
    KEYS.forEach(function (k) { try { o[k] = localStorage.getItem(k); } catch (e) { o[k] = null; } });
    post(o);
  };
  var origSet = Storage.prototype.setItem, origRemove = Storage.prototype.removeItem;
  Storage.prototype.setItem = function (k, v) { origSet.call(this, k, v); if (this === window.localStorage && KEYS.indexOf(k) >= 0) sendIdentity(); };
  Storage.prototype.removeItem = function (k) { origRemove.call(this, k); if (this === window.localStorage && KEYS.indexOf(k) >= 0) sendIdentity(); };

  // ---- geolocation ----
  var cbs = {}, next = 1;
  var toPos = function (p) {
    return { coords: { latitude: p.lat, longitude: p.lng, accuracy: p.acc, altitude: p.alt, altitudeAccuracy: p.altAcc,
      heading: p.hdg, speed: p.spd }, timestamp: p.at };
  };
  window.__yatraGeo = function (id, p, err) {
    var c = cbs[id]; if (!c) return;
    if (err) { if (c.e) c.e({ code: err, message: err === 1 ? "User denied Geolocation" : (err === 3 ? "Timeout" : "Position unavailable"), PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 }); }
    else if (c.s) c.s(toPos(p));
    if (c.once) delete cbs[id];
  };
  var geo = {
    getCurrentPosition: function (s, e, o) { var id = next++; cbs[id] = { s: s, e: e, once: true }; post({ action: "geo", op: "get", id: id, high: !!(o && o.enableHighAccuracy), maxAge: (o && o.maximumAge) || 0, timeout: (o && o.timeout) || 20000 }); },
    watchPosition: function (s, e, o) { var id = next++; cbs[id] = { s: s, e: e }; post({ action: "geo", op: "watch", id: id, high: !!(o && o.enableHighAccuracy) }); return id; },
    clearWatch: function (id) { delete cbs[id]; post({ action: "geo", op: "clear", id: id }); }
  };
  try { Object.defineProperty(navigator, "geolocation", { value: geo, configurable: true }); } catch (e) {}

  // ---- 👪 button beside SOS (temporary until the web app adds #findBtn itself) ----
  var ensureButton = function () {
    var all = document.querySelectorAll("#findBtn");
    if (all.length > 1) { all.forEach(function (b) { if (b.dataset.native === "1") b.remove(); }); return; }
    if (all.length === 1) return;
    var sos = document.getElementById("sosBtn"); if (!sos) return;
    var b = document.createElement("button");
    b.id = "findBtn"; b.className = "rb"; b.dataset.native = "1";
    b.setAttribute("aria-label", "Find family"); b.textContent = "👪";
    b.style.fontSize = "18px";
    b.addEventListener("click", function () { window.YatraNative.haptic("light"); window.YatraNative.findFamily(); });
    sos.parentNode.insertBefore(b, sos);
  };

  var boot = function () {
    sendIdentity(); ensureButton();
    var top = document.getElementById("top");
    new MutationObserver(ensureButton).observe(top || document.body, { childList: true, subtree: !!top });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
"""#
}
