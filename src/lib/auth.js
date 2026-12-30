(function () {
  'use strict';
  var KEY = 'loveapp:session';

  function read() {
    try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; }
  }
  function write(s) {
    if (s) localStorage.setItem(KEY, JSON.stringify(s));
    else localStorage.removeItem(KEY);
  }

  // Supabase 会话 -> 应用内会话（nickname 未接 profiles 前为 null，显示走 '我们'）
  function mapSession(sb) {
    if (!sb || !sb.user) return null;
    return { email: sb.user.email, nickname: null, isSupabase: true };
  }

  function syncFromSupabase() {
    var c = window.SupabaseClient && window.SupabaseClient.client;
    if (!c) return Promise.resolve(read());
    return c.auth.getSession().then(function (r) {
      var s = mapSession(r.data && r.data.session);
      write(s);
      return s;
    });
  }

  window.Auth = {
    current: function () { return read(); },
    isLoggedIn: function () { return !!read(); },

    // 本地演示登录：仅当 Supabase 未接入时可用，不涉及真实邮箱。
    demoLogin: function (nickname) {
      if (window.SupabaseClient && window.SupabaseClient.configured) {
        return Promise.reject(new Error('已接入 Supabase，请使用真实登录'));
      }
      var s = { nickname: nickname, isDemo: true, login_at: new Date().toISOString() };
      write(s);
      return Promise.resolve(s);
    },

    logout: function () {
      var c = window.SupabaseClient && window.SupabaseClient.client;
      write(null);
      if (c) { c.auth.signOut().catch(function () {}); }
    },

    // 真实 magic link 登录；真实邮箱只在 Supabase allowlist 校验。
    loginWithEmail: function (email) {
      var c = window.SupabaseClient && window.SupabaseClient.client;
      if (!c) return Promise.reject(new Error('Supabase 未接入'));
      var redirect = location.origin + location.pathname;
      return c.auth.signInWithOtp({ email: email, options: { emailRedirectTo: redirect } });
    },

    // 初始化：恢复 Supabase 会话并监听登录/登出变化。
    init: function () {
      var c = window.SupabaseClient && window.SupabaseClient.client;
      if (!c) return;
      syncFromSupabase().then(function () {
        if (window.LoveRouter) LoveRouter.refresh();
      });
      c.auth.onAuthStateChange(function (event, session) {
        write(mapSession(session));
        if (window.LoveRouter) LoveRouter.refresh();
      });
    }
  };
})();
