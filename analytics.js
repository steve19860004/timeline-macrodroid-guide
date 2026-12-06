/* 教學站流量統計（Google Analytics 4）
 * 啟用方式：把下面 GA_ID 改成 GA4 的「評估 ID」（G- 開頭），存檔推上去即可。
 * 留空就完全不載入、不追蹤。
 * 另外會記錄「APK 下載按鈕」被點了幾次（事件名稱 apk_download），GA4 預設不會算 .apk 下載。
 */
(function () {
  var GA_ID = "";
  if (!GA_ID) return;
  var s = document.createElement("script");
  s.async = true;
  s.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_ID;
  document.head.appendChild(s);
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag("js", new Date());
  gtag("config", GA_ID);
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || !/\.apk(\?|#|$)/i.test(a.getAttribute("href"))) return;
    var file = a.getAttribute("href").split("/").pop().split(/[?#]/)[0];
    gtag("event", "apk_download", { file_name: file, page: location.pathname });
  }, true);
})();
