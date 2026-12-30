(function () {
  'use strict';
  var channels = [];

  function init() {
    var c = window.SupabaseClient && window.SupabaseClient.client;
    if (!c) return;
    ['photos', 'notes', 'wishes', 'future_plans', 'drawings'].forEach(function (t) {
      var ch = c.channel('loveapp:' + t)
        .on('postgres_changes', { event: '*', schema: 'public', table: t }, function () {
          if (window.LoveRouter) LoveRouter.refresh();
        })
        .subscribe();
      channels.push(ch);
    });
  }

  window.Realtime = { init: init };
})();
