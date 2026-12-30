(function () {
  'use strict';

  LoveUI.setTitle = function (t) {
    var el = document.getElementById('loveTitle');
    if (el) el.textContent = t || '我们的奇妙冒险';
  };

  LoveUI.back = function () {
    var r = LoveRouter.current();
    if (r.name === 'map') LoveRouter.goHome();
    else LoveRouter.navigate('#/map');
  };

  var backBtn = document.getElementById('loveBack');
  if (backBtn) backBtn.addEventListener('click', LoveUI.back);

  LoveRouter.register('notfound', function (params, view) {
    view.innerHTML =
      '<div class="lp-card">'
      + '<h1>页面不存在</h1>'
      + '<a class="lp-link" href="#/">返回生日页</a>'
      + '</div>';
    LoveUI.setTitle('404');
  });

  LoveRouter.start();
  if (window.Auth) window.Auth.init();
  if (window.Realtime) window.Realtime.init();
})();
