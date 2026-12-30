(function () {
  'use strict';

  function useSupabase() {
    return !!(window.SupabaseClient && window.SupabaseClient.configured);
  }
  function client() {
    return window.SupabaseClient && window.SupabaseClient.client;
  }

  // 上传到 Supabase Storage 私有桶，返回存储路径。
  function upload(bucket, path, blob) {
    var c = client();
    if (!c) return Promise.reject(new Error('Supabase 未连接'));
    return c.storage.from(bucket).upload(path, blob, { upsert: true }).then(function (r) {
      if (r.error) throw r.error;
      return path;
    });
  }

  // 私有桶用签名 URL 读取；mock 模式下 path 本身是 data URL，原样返回。
  function getUrl(bucket, path, seconds) {
    var c = client();
    if (!c) return Promise.resolve(path);
    return c.storage.from(bucket).createSignedUrl(path, seconds || 3600).then(function (r) {
      if (r.error) throw r.error;
      return r.data.signedUrl;
    });
  }

  window.LoveStorage = {
    useSupabase: useSupabase,
    upload: upload,
    getUrl: getUrl
  };
})();
