(function () {
  'use strict';

  function dataUrlToBlob(dataUrl) {
    var m = dataUrl.match(/^data:(.*?);base64,(.*)$/);
    if (!m) return null;
    var bytes = atob(m[2]);
    var arr = new Uint8Array(bytes.length);
    for (var i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i);
    return new Blob([arr], { type: m[1] });
  }

  function compressImage(file) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      var url = URL.createObjectURL(file);
      img.onload = function () {
        var max = 1600;
        var scale = Math.min(1, max / Math.max(img.width || 1, img.height || 1));
        var w = Math.max(1, Math.round(img.width * scale));
        var h = Math.max(1, Math.round(img.height * scale));
        var canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);

        var dataUrl = canvas.toDataURL('image/webp', 0.82);
        var mime = dataUrl.indexOf('data:image/webp') === 0 ? 'image/webp' : 'image/jpeg';
        if (mime === 'image/jpeg') dataUrl = canvas.toDataURL('image/jpeg', 0.85);

        function done(blob) {
          if (!blob) { reject(new Error('图片压缩失败')); return; }
          resolve({ dataUrl: dataUrl, blob: blob, mime: mime });
        }
        if (canvas.toBlob) {
          canvas.toBlob(done, mime, 0.82);
        } else {
          done(dataUrlToBlob(dataUrl));
        }
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('图片读取失败')); };
      img.src = url;
    });
  }

  function render(container, slug) {
    container.innerHTML =
      '<div class="photo-wall">'
      + '<div class="photo-wall__head"><h2 class="trip-section__title">照片墙</h2>'
      + '<button class="photo-add" data-add type="button">＋ 添加照片</button></div>'
      + '<input type="file" accept="image/*" hidden class="photo-file">'
      + '<div class="photo-grid" data-grid></div>'
      + '<p class="lp-muted photo-empty" hidden>还没有照片</p>'
      + '</div>';

    var fileInput = container.querySelector('.photo-file');
    var grid = container.querySelector('[data-grid]');
    var empty = container.querySelector('.photo-empty');

    container.querySelector('[data-add]').addEventListener('click', function () { fileInput.click(); });

    fileInput.addEventListener('change', function () {
      var file = fileInput.files && fileInput.files[0];
      if (!file) return;
      compressImage(file).then(function (img) {
        function addPhoto(extra) {
          return Store.photos.list().then(function (all) {
            var mine = all.filter(function (p) { return p.trip_slug === slug; });
            return Store.photos.add(Object.assign({ trip_slug: slug, caption: '', is_cover: mine.length === 0 }, extra));
          });
        }
        if (LoveStorage.useSupabase()) {
          var ext = img.mime === 'image/webp' ? '.webp' : '.jpg';
          var path = 'trip-' + slug + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + ext;
          return LoveStorage.upload('photos', path, img.blob).then(function () {
            return addPhoto({ storage_path: path });
          });
        }
        return addPhoto({ url: img.dataUrl });
      }).then(refresh).catch(function (e) { alert('添加失败：' + e.message); });
      fileInput.value = '';
    });

    function photoUrl(p) {
      if (LoveStorage.useSupabase() && p.storage_path) {
        return LoveStorage.getUrl('photos', p.storage_path);
      }
      return Promise.resolve(p.url || p.storage_path || '');
    }

    function renderCard(p, url) {
      return '<figure class="photo-card" data-id="' + p.id + '">'
        + '<img class="photo-img" src="' + url + '" alt="' + LoveUI.esc(p.caption || '') + '">'
        + (p.is_cover ? '<span class="photo-cover">封面</span>' : '')
        + '<figcaption class="photo-cap" data-cap>' + LoveUI.esc(p.caption || '无说明') + '</figcaption>'
        + '<div class="photo-actions">'
        + '<button data-act="cover" type="button">' + (p.is_cover ? '已设封面' : '设为封面') + '</button>'
        + '<button data-act="caption" type="button">改说明</button>'
        + '<button data-act="up" type="button">↑</button>'
        + '<button data-act="down" type="button">↓</button>'
        + '<button data-act="del" type="button">删除</button>'
        + '</div></figure>';
    }

    function refresh() {
      Store.photos.list().then(function (all) {
        var mine = all.filter(function (p) { return p.trip_slug === slug; });
        Promise.all(mine.map(function (p) {
          return photoUrl(p).then(function (u) { return { p: p, u: u }; });
        })).then(function (rows) {
          grid.innerHTML = rows.map(function (r) { return renderCard(r.p, r.u); }).join('');
          empty.hidden = rows.length > 0;
        });
      });
    }

    function cardById(id) {
      return grid.querySelector('.photo-card[data-id="' + id + '"]');
    }

    function editCaption(card, id) {
      var cap = card.querySelector('[data-cap]');
      var input = document.createElement('input');
      input.type = 'text'; input.value = cap ? cap.textContent : ''; input.className = 'photo-cap-input';
      if (input.value === '无说明') input.value = '';
      cap.replaceWith(input); input.focus();
      function save() { Store.photos.update(id, { caption: input.value.trim() }).then(refresh); }
      input.addEventListener('blur', save);
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') input.blur();
        else if (e.key === 'Escape') refresh();
      });
    }

    grid.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('button[data-act]') : null;
      if (!btn) return;
      var card = btn.closest('.photo-card');
      var id = card && card.getAttribute('data-id');
      var act = btn.getAttribute('data-act');
      Store.photos.list().then(function (all) {
        var mine = all.filter(function (p) { return p.trip_slug === slug; });
        handle(act, id, mine, card);
      });
    });

    function handle(act, id, mine, card) {
      if (act === 'del') {
        if (confirm('删除这张照片？')) Store.photos.remove(id).then(refresh);
        return;
      }
      if (act === 'cover') {
        Promise.all(mine.map(function (p) { return Store.photos.update(p.id, { is_cover: p.id === id }); })).then(refresh);
        return;
      }
      if (act === 'up' || act === 'down') {
        var idx = -1;
        for (var i = 0; i < mine.length; i++) if (mine[i].id === id) idx = i;
        var target = act === 'up' ? idx - 1 : idx + 1;
        if (idx < 0 || target < 0 || target >= mine.length) return;
        var tmp = mine[idx]; mine[idx] = mine[target]; mine[target] = tmp;
        Store.photos.reorder(mine.map(function (p) { return p.id; })).then(refresh);
        return;
      }
      if (act === 'caption') {
        editCaption(card, id);
      }
    }

    refresh();
  }

  window.Photos = { render: render };
})();
