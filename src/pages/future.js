(function () {
  'use strict';
  LoveRouter.register('future', function (params, view) {
    view.innerHTML =
      '<div class="future-page">'
      + '<h1 class="future-title">将来计划 / 许愿墙</h1>'
      + '<section class="future-section" id="future-plans"></section>'
      + '<section class="future-section" id="future-wishes"></section>'
      + '<section class="future-section" id="future-drawings"></section>'
      + '</div>';
    LoveUI.setTitle('将来计划 / 许愿墙');
    if (window.FuturePlans) FuturePlans.render(view.querySelector('#future-plans'));
    if (window.Wishes) Wishes.render(view.querySelector('#future-wishes'));
    if (window.Drawing) Drawing.render(view.querySelector('#future-drawings'));
  });
})();
