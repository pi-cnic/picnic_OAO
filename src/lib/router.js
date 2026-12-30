(function () {
  'use strict';
  var routes = {};
  var DEFAULT = 'home';

  function register(name, handler) { routes[name] = handler; }

  function parse() {
    var raw = location.hash.replace(/^#\/?/, '');
    if (!raw) return { name: DEFAULT, params: {} };
    var parts = raw.split('/').filter(Boolean);
    var name = parts[0];
    var params = {};
    if (name === 'trip' && parts[1]) params.slug = decodeURIComponent(parts[1]);
    return { name: name, params: params };
  }

  function navigate(hash) { location.hash = hash; }
  function goHome() { location.hash = ''; }

  function dispatch() {
    var r = parse();
    var view = document.getElementById('loveview');
    var isHome = r.name === DEFAULT;
    document.body.classList.toggle('mode-love', !isHome);

    // 登录门：非首页、非登录页都必须已登录。
    if (!isHome && r.name !== 'login' && !(window.Auth && window.Auth.isLoggedIn())) {
      navigate('#/login');
      return;
    }

    if (isHome) return;
    if (view) view.innerHTML = '';
    var handler = routes[r.name] || routes.notfound;
    if (handler) handler(r.params, view);
  }

  function start() {
    window.addEventListener('hashchange', dispatch);
    dispatch();
  }

  window.LoveRouter = {
    register: register,
    navigate: navigate,
    goHome: goHome,
    current: parse,
    start: start,
    refresh: dispatch
  };
})();
