(function () {
  'use strict';
  var client = null;
  var configured = false;

  function init() {
    var c = window.__SUPABASE_CONFIG__ || {};
    configured = !!(c.url && c.anonKey);
    client = null;
    if (configured && window.supabase && typeof window.supabase.createClient === 'function') {
      client = window.supabase.createClient(c.url, c.anonKey);
    }
  }

  window.SupabaseClient = {
    init: init,
    get configured() { return configured; },
    get client() { return client; }
  };

  init();
})();
