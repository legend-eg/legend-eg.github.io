/* Legend Google Analytics 4 — installed 2026-12-27.
   Measurement ID G-W2XPQLNJN0, property "Legend Website" under amgdlegend@gmail.com.
   Loads lazily after page load so it never blocks rendering or slows the shop. */
(function () {
  "use strict";
  var GA_ID = "G-W2XPQLNJN0";
  if (!/^G-[A-Z0-9]+$/.test(GA_ID)) return;

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag("js", new Date());
  gtag("config", GA_ID);

  function load() {
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_ID;
    document.head.appendChild(s);
  }
  if (document.readyState === "complete") load();
  else window.addEventListener("load", load);

  function gaEvent(name, params) {
    try { gtag("event", name, params || {}); } catch (e) {}
  }
  window.legendGaEvent = gaEvent;

  function itemOf(id, qty, price, name) {
    return {
      item_id: String(id),
      item_name: name || String(id),
      price: Number(price) || 0,
      quantity: Number(qty) || 1
    };
  }

  /* Mirror the same commerce moments the Meta Pixel tracks, in GA4 names.
     Hooks attach after the pixel file wraps the page functions, so both run. */
  function hook() {
    document.addEventListener("click", function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href*="wa.me"]') : null;
      if (a) gaEvent("generate_lead", { method: "WhatsApp" });
    }, true);

    if (typeof window.addToCart === "function" && !window.addToCart.__legendGa) {
      var origAdd = window.addToCart;
      var wrappedAdd = function (id, qty) {
        var result = origAdd.apply(this, arguments);
        var p = null;
        try { if (typeof window.byId === "function") p = window.byId(id); } catch (e) {}
        var price = p ? Number(p.price) || 0 : 0;
        gaEvent("add_to_cart", {
          currency: "EGP",
          value: price * (Number(qty) || 1),
          items: [itemOf(id, qty, price, p ? (p.en || p.name) : null)]
        });
        return result;
      };
      wrappedAdd.__legendGa = true;
      window.addToCart = wrappedAdd;
    }

    var page = (location.pathname.split("/").pop() || "index.html").toLowerCase();
    if (page === "product.html") {
      var pid = new URLSearchParams(location.search).get("id");
      var tries = 0;
      var iv = setInterval(function () {
        tries++;
        var p = null;
        try { if (pid && typeof window.byId === "function") p = window.byId(pid); } catch (e) {}
        if (p) {
          clearInterval(iv);
          gaEvent("view_item", {
            currency: "EGP",
            value: Number(p.price) || 0,
            items: [itemOf(pid, 1, p.price, p.en || p.name)]
          });
        } else if (tries > 40) clearInterval(iv);
      }, 250);
    }

    if (page === "checkout.html") {
      gaEvent("begin_checkout", { currency: "EGP" });
      var sent = false;
      var mo = new MutationObserver(function () {
        if (sent) return;
        var txt = document.body ? document.body.innerText : "";
        var m = txt.match(/LG-\d{6}-\d+/);
        if (m) {
          sent = true;
          mo.disconnect();
          gaEvent("purchase", { transaction_id: m[0], currency: "EGP" });
        }
      });
      if (document.body) mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", hook);
  else hook();
})();

/* Microsoft Clarity — installed 2026-12-27, project zzcg9o7ygu under amgdlegend@gmail.com.
   Session recordings and heatmaps, loaded lazily after page load like GA. */
(function () {
  "use strict";
  function load() {
    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r); t.async = 1; t.src = "https://www.clarity.ms/tag/" + i;
      y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
    })(window, document, "clarity", "script", "zzcg9o7ygu");
  }
  if (document.readyState === "complete") load();
  else window.addEventListener("load", load);
})();
