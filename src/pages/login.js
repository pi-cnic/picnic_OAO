(function () {
  'use strict';

  function render(params, view) {
    var mock = !(window.SupabaseClient && window.SupabaseClient.configured);
    var cur = window.Auth.current();

    if (cur) {
      view.innerHTML =
        '<div class="lp-card">'
        + '<h1>只属于我们</h1>'
        + '<p>已登录：' + LoveUI.esc(cur.nickname) + '</p>'
        + '<button data-act="enter">进入地图</button>'
        + '<button data-act="logout" class="ghost">退出登录</button>'
        + '</div>';
    } else if (mock) {
      view.innerHTML =
        '<div class="lp-card">'
        + '<h1>只属于我们</h1>'
        + '<p class="lp-muted">Supabase 未接入，当前为本地演示模式</p>'
        + '<button data-user="picnic">以 picnic 进入</button>'
        + '<button data-user="OAO">以 OAO 进入</button>'
        + '</div>';
    } else {
      view.innerHTML =
        '<div class="lp-card">'
        + '<h1>只属于我们</h1>'
        + '<p class="lp-muted">输入邮箱，发送登录链接</p>'
        + '<form id="lpForm">'
        + '<input type="email" name="email" placeholder="你的邮箱" required>'
        + '<button type="submit">发送登录链接</button>'
        + '</form>'
        + '</div>';
    }

    LoveUI.setTitle('登录');

    var enter = view.querySelector('[data-act="enter"]');
    if (enter) enter.addEventListener('click', function () { LoveRouter.navigate('#/map'); });

    var logout = view.querySelector('[data-act="logout"]');
    if (logout) logout.addEventListener('click', function () { Auth.logout(); render(params, view); });

    view.querySelectorAll('[data-user]').forEach(function (b) {
      b.addEventListener('click', function () {
        Auth.demoLogin(b.getAttribute('data-user')).then(function () {
          LoveRouter.navigate('#/map');
        });
      });
    });

    var form = view.querySelector('#lpForm');
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = form.email.value.trim();
      var hint = view.querySelector('.lp-muted');
      Auth.loginWithEmail(email).then(function () {
        if (hint) hint.textContent = '登录链接已发送，请查收邮箱。';
      }).catch(function (err) {
        if (hint) hint.textContent = '登录失败：' + err.message;
      });
    });
  }

  LoveRouter.register('login', render);
})();
