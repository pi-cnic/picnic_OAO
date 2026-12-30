(function () {
  'use strict';
  var TZ_OFFSET = 8 * 3600 * 1000; // Asia/Shanghai
  var ANCHOR = Date.UTC(2024, 11, 25, 0, 0, 0) - TZ_OFFSET; // 2024-12-25 00:00 +08

  function daysTogether(now) {
    var d = new Date((now || Date.now()) + TZ_OFFSET);
    var todayStart = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - TZ_OFFSET;
    return Math.floor((todayStart - ANCHOR) / 86400000) + 1;
  }

  function update() {
    var el = document.getElementById('daysTogether');
    if (el) el.textContent = String(daysTogether());
  }

  update();
  setInterval(update, 60000);
  window.addEventListener('focus', update);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) update();
  });

  var btn = document.getElementById('toMapBtn');
  if (btn) btn.addEventListener('click', function () {
    if (window.LoveRouter) LoveRouter.navigate('#/map');
  });
})();
