/* Legend Shop — تحميل بيانات المنتجات والعروض
   الترتيب: كاش جلسة قصير (٥ دقايق) ← products.json الثابت اللي مع الموقع ← شيت جوجل (احتياطي).
   تحديث products.json يدوي بمراجعة أمجد فقط — مفيش مزامنة تلقائية. */
(function () {
  "use strict";
  var SHEET_ID = "1yNg9n0snW4FYZBNtPRzGmB2o9SWc-RO0Jg2fEF4HlDk";
  var CACHE_KEY = "legend_data_v1";
  var CACHE_MS = 5 * 60 * 1000;

  function cellText(c) {
    return c && (c.f != null ? c.f : c.v) != null ? String(c.f != null ? c.f : c.v) : "";
  }
  function gvizRows(t) {
    var json = JSON.parse(t.substring(t.indexOf("{"), t.lastIndexOf("}") + 1));
    return (json.table && json.table.rows) || [];
  }
  function fetchSheet(sheet) {
    /* من غير cache-buster ومن غير no-store: المتصفح يعيد التحقق بس */
    return fetch(
      "https://docs.google.com/spreadsheets/d/" + SHEET_ID +
        "/gviz/tq?tqx=out:json&sheet=" + sheet,
      { cache: "no-cache" }
    ).then(function (r) {
      if (!r.ok) throw new Error("sheet " + sheet + " " + r.status);
      return r.text();
    });
  }

  function parseProducts(rows) {
    var out = [];
    for (var i = 0; i < rows.length; i++) {
      var c = rows[i].c || [];
      var id = cellText(c[0]).trim();
      if (!id || id === "id") continue;
      var status = cellText(c[12]).trim().toLowerCase();
      if (status === "hidden") continue;
      var cat = cellText(c[2]).trim().toLowerCase();
      if (cat.indexOf("card") !== -1 || cat.indexOf("كارد") !== -1) cat = "card";
      else if (cat.indexOf("bag") !== -1 || cat.indexOf("هاند") !== -1 || cat.indexOf("شنط") !== -1) cat = "bag";
      else if (cat.indexOf("wallet") !== -1 || cat.indexOf("محفظ") !== -1) cat = "wallet";
      var img = cellText(c[8]).trim() || "img/soon.jpg";
      var gal = cellText(c[13]).trim();
      if (status === "soon") {
        out.push({ id: id, en: "Soon", ar: "", cat: cat || "wallet", price: 0, old: null,
          badge: null, color: "", colorHex: "#2e3320", img: "img/soon.jpg",
          gallery: ["img/soon.jpg"], galAlt: ["قريبًا"],
          desc: cellText(c[9]).trim() || "قريبًا — موديل جديد في الطريق.",
          slots: "", size: "", short: "", tags: cellText(c[15]).trim(), filt: "", soon: true });
      } else {
        out.push({ id: id, en: cellText(c[1]).trim() || id, ar: "", cat: cat || "wallet",
          price: parseFloat(cellText(c[3])) || 0, old: parseFloat(cellText(c[4])) || null,
          badge: cellText(c[5]).trim() || null, color: cellText(c[6]).trim(),
          colorHex: cellText(c[7]).trim() || "#333333", img: img,
          gallery: gal ? gal.split(",").map(function (s) { return s.trim(); }) : [img],
          galAlt: [], desc: cellText(c[9]).trim(), short: cellText(c[14]).trim(),
          slots: cellText(c[10]).trim(), size: cellText(c[11]).trim(),
          tags: cellText(c[15]).trim(), filt: "", oos: status === "oos" });
      }
    }
    return out;
  }

  function parseVariants(rows) {
    var map = {};
    for (var i = 0; i < rows.length; i++) {
      var c = rows[i].c || [];
      var mid = cellText(c[0]).trim();
      if (!mid || mid === "model_id") continue;
      var st = cellText(c[5]).trim().toLowerCase();
      if (st === "hidden") continue;
      var vimg = cellText(c[6]).trim();
      if (!vimg) continue;
      var vgal = cellText(c[7]).trim();
      (map[mid] = map[mid] || []).push({
        color: cellText(c[1]).trim(), hex: cellText(c[2]).trim() || "#333333",
        price: parseFloat(cellText(c[3])) || 0, old: parseFloat(cellText(c[4])) || null,
        oos: st === "oos", img: vimg,
        gallery: vgal ? vgal.split(",").map(function (x) { return x.trim(); }) : [vimg]
      });
    }
    return map;
  }

  function attachVariants(list, map) {
    for (var i = 0; i < list.length; i++) {
      var p = list[i], vs = map[p.id];
      if (!vs || !vs.length) continue;
      p.variants = vs;
      var d = null;
      for (var j = 0; j < vs.length; j++) if (!vs[j].oos) { d = vs[j]; break; }
      if (!d) d = vs[0];
      p.color = d.color; p.colorHex = d.hex; p.price = d.price; p.old = d.old;
      p.img = d.img; p.gallery = d.gallery;
      p.oos = vs.every(function (v) { return v.oos; });
    }
  }

  function parsePromos(rows) {
    var out = [];
    for (var i = 0; i < rows.length; i++) {
      var c = rows[i].c || [];
      var code = cellText(c[0]).trim().toUpperCase();
      if (!code || code === "CODE") continue;
      out.push({
        code: code,
        type: cellText(c[1]).trim().toLowerCase(),
        value: parseFloat(cellText(c[2])) || 0,
        active: cellText(c[3]).trim().toLowerCase(),
        cap: parseFloat(cellText(c[4])) || null,
        govs: cellText(c[5]).split(",").map(function (x) { return x.trim(); }).filter(Boolean)
      });
    }
    return out;
  }

  function readCache() {
    try {
      var cj = JSON.parse(sessionStorage.getItem(CACHE_KEY) || "null");
      if (cj && cj.ts && cj.data && cj.data.products && cj.data.products.length) return cj;
    } catch (e) {}
    return null;
  }
  function writeCache(data) {
    try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data: data })); } catch (e) {}
  }

  function fromStatic() {
    /* كاش HTTP عادي — GitHub Pages بيبعت max-age قصير، فالزائر ما يعيدش التحميل كل صفحة */
    return fetch("products.json", { cache: "default" })
      .then(function (r) {
        if (!r.ok) throw new Error("products.json " + r.status);
        return r.json();
      })
      .then(function (d) {
        if (!d || !d.products || !d.products.length) throw new Error("products.json empty");
        return { products: d.products, promos: d.promos || [], source: "static" };
      });
  }

  function fromSheet() {
    return Promise.all([
      fetchSheet("products"),
      fetchSheet("variants").catch(function () { return null; }),
      fetchSheet("promos").catch(function () { return null; })
    ]).then(function (res) {
      var products = parseProducts(gvizRows(res[0]));
      if (!products.length) throw new Error("sheet products empty");
      if (res[1]) { try { attachVariants(products, parseVariants(gvizRows(res[1]))); } catch (e) {} }
      var promos = [];
      if (res[2]) { try { promos = parsePromos(gvizRows(res[2])); } catch (e) {} }
      return { products: products, promos: promos, source: "sheet" };
    });
  }

  function load() {
    var cached = readCache();
    if (cached && Date.now() - cached.ts < CACHE_MS) {
      return Promise.resolve(cached.data);
    }
    return fromStatic()
      .catch(function () { return fromSheet(); })
      .then(function (data) { writeCache(data); return data; })
      .catch(function (err) {
        if (cached) return cached.data; /* كاش قديم أحسن من صفحة فاضية */
        throw err;
      });
  }

  /* البروموكود: نتحقق من الشيت الحي الأول عشان سقف FREESHIPPING يفضل شغال،
     ولو الشيت وقع نرجع لنسخة products.json */
  function loadPromos() {
    return fetchSheet("promos")
      .then(function (t) { return parsePromos(gvizRows(t)); })
      .catch(function () {
        return load().then(function (d) { return d.promos || []; });
      });
  }

  window.LegendData = { load: load, loadPromos: loadPromos };
})();
