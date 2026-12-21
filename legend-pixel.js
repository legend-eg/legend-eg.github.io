/* Legend Meta Pixel — installed 2026-12-21.
   Replace 1825517692085555 with the numeric dataset/pixel ID from Events Manager.
   Until then this file is a no-op and never breaks the site. */
(function () {
  "use strict";
  var PIXEL_ID = "1825517692085555";
  if (!/^\d{10,}$/.test(PIXEL_ID)) return;

  /* Base code */
  if (!window.fbq) {
    var fbq = window.fbq = function () {
      fbq.callMethod ? fbq.callMethod.apply(fbq, arguments) : fbq.queue.push(arguments);
    };
    if (!window._fbq) window._fbq = fbq;
    fbq.push = fbq; fbq.loaded = true; fbq.version = "2.0"; fbq.queue = [];
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://connect.facebook.net/en_US/fbevents.js";
    var first = document.getElementsByTagName("script")[0];
    first.parentNode.insertBefore(s, first);
  }
  window.fbq("init", PIXEL_ID);
  window.fbq("track", "PageView");

  function track(event, params) {
    try { window.fbq("track", event, params || {}); } catch (e) {}
  }
  window.legendPixelTrack = track;

  function productOf(id) {
    try {
      if (typeof window.byId === "function") return window.byId(id);
    } catch (e) {}
    try {
      if (window.PRODUCTS && !Array.isArray(window.PRODUCTS)) return window.PRODUCTS[id] || null;
      if (Array.isArray(window.PRODUCTS)) {
        for (var i = 0; i < window.PRODUCTS.length; i++)
          if (window.PRODUCTS[i].id === id) return window.PRODUCTS[i];
      }
    } catch (e) {}
    return null;
  }
  function priceOf(p, color) {
    try {
      if (p && typeof window.varOf === "function") return Number(window.varOf(p, color).price) || Number(p.price) || 0;
    } catch (e) {}
    return p ? (Number(p.price) || 0) : 0;
  }
  function contentParams(id, qty, color) {
    var p = productOf(id);
    var price = priceOf(p, color);
    var q = Number(qty) || 1;
    return {
      content_ids: [String(id)],
      content_name: p ? (p.en || p.name || String(id)) : String(id),
      content_type: "product",
      value: price * q,
      currency: "EGP"
    };
  }

  /* Lead: any WhatsApp link click (same hook point as GoatCounter whatsapp-click) */
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href*="wa.me"]') : null;
    if (a) track("Lead", { content_name: "WhatsApp click" });
  }, true);

  /* AddToCart + quick-view ViewContent: wrap the page's own functions, keep behavior */
  if (typeof window.addToCart === "function" && !window.addToCart.__legendPixel) {
    var origAdd = window.addToCart;
    var wrappedAdd = function (id, qty) {
      var color = null;
      for (var i = 2; i < arguments.length; i++)
        if (typeof arguments[i] === "string" && arguments[i]) color = arguments[i];
      var result = origAdd.apply(this, arguments);
      track("AddToCart", contentParams(id, qty, color));
      return result;
    };
    wrappedAdd.__legendPixel = true;
    window.addToCart = wrappedAdd;
  }
  if (typeof window.openModal === "function" && !window.openModal.__legendPixel) {
    var origModal = window.openModal;
    var wrappedModal = function (id) {
      var result = origModal.apply(this, arguments);
      track("ViewContent", contentParams(id, 1, null));
      return result;
    };
    wrappedModal.__legendPixel = true;
    window.openModal = wrappedModal;
  }

  var page = (location.pathname.split("/").pop() || "index.html").toLowerCase();

  /* ViewContent on product page, once the product data is loaded */
  if (page === "product.html") {
    var pid = new URLSearchParams(location.search).get("id");
    var tries = 0;
    var iv = setInterval(function () {
      tries++;
      var p = pid ? productOf(pid) : null;
      if (p) {
        clearInterval(iv);
        track("ViewContent", contentParams(pid, 1, null));
      } else if (tries > 40) clearInterval(iv);
    }, 250);
  }

  /* InitiateCheckout + Purchase on checkout page */
  if (page === "checkout.html") {
    var checkoutSent = false;
    var tries2 = 0;
    var iv2 = setInterval(function () {
      tries2++;
      var total = 0, ids = [];
      try {
        if (typeof window.cartTotal === "function") total = Number(window.cartTotal()) || 0;
        if (typeof window.cartList === "function")
          ids = window.cartList().map(function (i) { return String(i.id); });
      } catch (e) {}
      if (total > 0 && ids.length && !checkoutSent) {
        checkoutSent = true;
        clearInterval(iv2);
        track("InitiateCheckout", {
          content_ids: ids, content_type: "product",
          value: total, currency: "EGP"
        });
      } else if (tries2 > 40) clearInterval(iv2);
    }, 250);

    var success = document.getElementById("orderSuccess");
    if (success && window.MutationObserver) {
      var purchaseSent = false;
      var obs = new MutationObserver(function () {
        if (purchaseSent || !success.classList.contains("show")) return;
        var orderNo = (document.getElementById("osNo") || {}).textContent || "";
        orderNo = orderNo.trim();
        var detail = (document.getElementById("osDetail") || {}).textContent || "";
        var m = detail.match(/الإجمالي\s*([\d,٠-٩]+)/);
        var value = m ? Number(m[1].replace(/,/g, "").replace(/[٠-٩]/g, function (d) {
          return "٠١٢٣٤٥٦٧٨٩".indexOf(d);
        })) : 0;
        var key = "legend_pixel_purchase_" + (orderNo || "unknown");
        try {
          if (localStorage.getItem(key)) { purchaseSent = true; obs.disconnect(); return; }
          localStorage.setItem(key, "1");
        } catch (e) {}
        purchaseSent = true;
        obs.disconnect();
        track("Purchase", {
          value: value, currency: "EGP",
          content_type: "product",
          order_id: orderNo
        });
      });
      obs.observe(success, { attributes: true, attributeFilter: ["class"] });
    }
  }
})();
