// TVCN interactive entry: paint the shell first, then load the core logic and
// catalog data as deferred chunks so the initial script stays tiny.
(function () {
  var VERSION = "20261218a";
  function showLoading() {
    var main = document.getElementById("main");
    if (!main || main.children.length) return;
    var zh = document.documentElement.lang !== "en";
    main.innerHTML = '<div class="wrap" style="padding:48px 0"><p class="eyebrow">TVCN</p><h1>' + (zh ? "正在加载交互版" : "Loading the interactive edition") + '</h1><p class="hero-lead">' + (zh ? "页面外壳已先显示，核心逻辑与目录数据在后台按需加载；静态页面可随时直接阅读。" : "The shell is already visible; core logic and catalog data load in the background. Static pages remain readable immediately.") + '</p></div>';
  }
  function load(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = resolve;
      s.onerror = function () { reject(new Error("load failed: " + src)); };
      document.head.appendChild(s);
    });
  }
  function start() {
    showLoading();
    requestAnimationFrame(function () {
      setTimeout(function () {
        var r = "";
        try { r = new URLSearchParams(location.search).get("r") || ""; } catch (e) {}
        var needsCatalog = /^(search|articles|paths|site\/|article\/|path\/)/.test(r);
        var liteOnly = !r || r === "home" || r === "match";
        var jobs = [
          load("/app/tvcn-ui-v2-core.js?v=" + VERSION),
          load("/app/tvcn-ui-v2-data" + (liteOnly ? "-lite" : "") + ".js?v=" + VERSION)
        ];
        if (needsCatalog) {
          jobs.push(fetch("/app/tvcn-catalog.json", { cache: "force-cache" }).then(function (res) {
            if (!res.ok) throw new Error("catalog " + res.status);
            return res.json();
          }).then(function (data) { window.__TVCN_CATALOG__ = data; }));
        }
        Promise.all(jobs).then(function () {
          if (typeof window.__TVCN_BOOT__ === "function") window.__TVCN_BOOT__();
        }).catch(function (err) {
          var main = document.getElementById("main");
          if (main) main.innerHTML = '<div class="wrap"><h1>加载失败 / Load failed</h1><p><a href="/">返回首页 / Home</a></p></div>';
          if (window.console) console.error(err);
        });
      }, 0);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();