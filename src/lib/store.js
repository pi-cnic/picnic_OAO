(function () {
  'use strict';
  var PREFIX = 'loveapp:';

  function uid() {
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }
  function readAll(name) {
    try { return JSON.parse(localStorage.getItem(PREFIX + name) || '[]'); } catch (e) { return []; }
  }
  function writeAll(name, rows) {
    localStorage.setItem(PREFIX + name, JSON.stringify(rows));
  }
  function who() {
    var s = window.Auth && window.Auth.current();
    return (s && s.nickname) || '我们';
  }

  // 本地 mock 后端：所有集合统一 CRUD + 排序，存 localStorage。
  function mockCollection(name) {
    return {
      list: function () { return Promise.resolve(readAll(name)); },
      add: function (item) {
        try {
          var rows = readAll(name);
          var now = new Date().toISOString();
          var row = Object.assign({ id: uid(), created_at: now, updated_at: now, created_by: who() }, item || {});
          rows.push(row);
          writeAll(name, rows);
          return Promise.resolve(row);
        } catch (e) { return Promise.reject(e); }
      },
      update: function (id, patch) {
        try {
          var rows = readAll(name);
          var found = null;
          rows = rows.map(function (r) {
            if (r.id === id) {
              found = Object.assign({}, r, patch || {}, { updated_at: new Date().toISOString() });
              return found;
            }
            return r;
          });
          writeAll(name, rows);
          return Promise.resolve(found);
        } catch (e) { return Promise.reject(e); }
      },
      remove: function (id) {
        try {
          writeAll(name, readAll(name).filter(function (r) { return r.id !== id; }));
          return Promise.resolve(true);
        } catch (e) { return Promise.reject(e); }
      },
      reorder: function (orderedIds) {
        try {
          var rows = readAll(name);
          rows.sort(function (a, b) {
            return (orderedIds.indexOf(a.id) - orderedIds.indexOf(b.id));
          });
          writeAll(name, rows);
          return Promise.resolve(rows);
        } catch (e) { return Promise.reject(e); }
      }
    };
  }

  // Supabase 后端：真实读写。表名映射（前端 key -> 表名）。
  var TABLE = { photos: 'photos', notes: 'notes', wishes: 'wishes', futurePlans: 'future_plans', drawings: 'drawings' };
  var HAS_SORT = { photos: true, futurePlans: true, drawings: true };

  function sb() {
    return window.SupabaseClient && window.SupabaseClient.client;
  }

  function supabaseCollection(name) {
    var table = TABLE[name];
    return {
      list: function () {
        var c = sb();
        if (!c) return Promise.reject(new Error('Supabase 未连接'));
        var q = c.from(table).select('*');
        q = HAS_SORT[name]
          ? q.order('sort_order', { ascending: true }).order('created_at', { ascending: true })
          : q.order('created_at', { ascending: true });
        return q.then(function (r) { if (r.error) throw r.error; return r.data || []; });
      },
      add: function (item) {
        var c = sb();
        if (!c) return Promise.reject(new Error('Supabase 未连接'));
        return c.from(table).insert(Object.assign({}, item, { created_by: who() })).select().single()
          .then(function (r) { if (r.error) throw r.error; return r.data; });
      },
      update: function (id, patch) {
        var c = sb();
        if (!c) return Promise.reject(new Error('Supabase 未连接'));
        return c.from(table).update(Object.assign({}, patch, { updated_at: new Date().toISOString() })).eq('id', id).select().single()
          .then(function (r) { if (r.error) throw r.error; return r.data; });
      },
      remove: function (id) {
        var c = sb();
        if (!c) return Promise.reject(new Error('Supabase 未连接'));
        return c.from(table).delete().eq('id', id)
          .then(function (r) { if (r.error) throw r.error; return true; });
      },
      reorder: function (orderedIds) {
        var c = sb();
        if (!c) return Promise.reject(new Error('Supabase 未连接'));
        return Promise.all(orderedIds.map(function (id, i) {
          return c.from(table).update({ sort_order: i }).eq('id', id)
            .then(function (r) { if (r.error) throw r.error; return r; });
        })).then(function () { return orderedIds; });
      }
    };
  }

  function useMock() {
    return !(window.SupabaseClient && window.SupabaseClient.configured);
  }

  var NAMES = ['photos', 'notes', 'wishes', 'futurePlans', 'drawings'];
  var api = {};

  NAMES.forEach(function (n) {
    Object.defineProperty(api, n, {
      enumerable: true,
      get: function () { return useMock() ? mockCollection(n) : supabaseCollection(n); }
    });
  });
  Object.defineProperty(api, 'isMock', { enumerable: true, get: useMock });

  window.Store = api;
})();
