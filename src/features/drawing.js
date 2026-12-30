(function () {
  'use strict';
  var COLORS = ['#633a51', '#e94b84', '#ff9d6b', '#5aa7c9', '#7abf8e', '#222222'];
  var WIDTH = 600, HEIGHT = 420;

  function render(container) {
    container.innerHTML =
      '<div class="drawing-wall">'
      + '<h2>手绘</h2>'
      + '<canvas class="draw-canvas" width="' + WIDTH + '" height="' + HEIGHT + '"></canvas>'
      + '<div class="draw-tools" data-tools>'
      + COLORS.map(function (c) { return '<button class="draw-color" data-color="' + c + '" style="background:' + c + '"></button>'; }).join('')
      + '<button class="draw-btn" data-act="undo" type="button">撤销</button>'
      + '<button class="draw-btn" data-act="clear" type="button">清空</button>'
      + '</div>'
      + '<div class="draw-save-row">'
      + '<input class="draw-title" placeholder="手绘标题">'
      + '<button class="draw-btn draw-btn--save" data-act="save" type="button">保存</button>'
      + '</div>'
      + '<ul class="drawing-list" data-list></ul>'
      + '</div>';

    var canvas = container.querySelector('.draw-canvas');
    var ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
    var titleEl = container.querySelector('.draw-title');
    var listEl = container.querySelector('[data-list]');
    var tools = container.querySelector('[data-tools]');

    var strokes = [];
    var current = null;
    var drawing = false;
    var color = COLORS[0];
    var editingId = null;

    function redraw() {
      if (!ctx) return;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      strokes.forEach(function (s) {
        ctx.strokeStyle = s.color;
        ctx.beginPath();
        s.points.forEach(function (p, i) {
          if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
        });
        ctx.stroke();
      });
    }

    function getPos(e) {
      var rect = canvas.getBoundingClientRect();
      return {
        x: (e.clientX - rect.left) * (WIDTH / (rect.width || 1)),
        y: (e.clientY - rect.top) * (HEIGHT / (rect.height || 1))
      };
    }

    if (ctx) {
      canvas.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        var p = getPos(e);
        current = { color: color, points: [[p.x, p.y]] };
        strokes.push(current);
        drawing = true;
        if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
        redraw();
      });
      canvas.addEventListener('pointermove', function (e) {
        if (!drawing) return;
        var p = getPos(e);
        current.points.push([p.x, p.y]);
        redraw();
      });
      canvas.addEventListener('pointerup', function () { drawing = false; current = null; });
      canvas.addEventListener('pointercancel', function () { drawing = false; current = null; });
    }

    tools.addEventListener('click', function (e) {
      var colorBtn = e.target.closest ? e.target.closest('[data-color]') : null;
      var actBtn = e.target.closest ? e.target.closest('[data-act]') : null;
      if (colorBtn) {
        color = colorBtn.getAttribute('data-color');
        tools.querySelectorAll('[data-color]').forEach(function (b) { b.classList.remove('active'); });
        colorBtn.classList.add('active');
        return;
      }
      if (actBtn) {
        var act = actBtn.getAttribute('data-act');
        if (act === 'undo') { strokes.pop(); redraw(); }
        else if (act === 'clear') { strokes = []; redraw(); }
        else if (act === 'save') { save(); }
      }
    });

    function save() {
      if (!ctx) return;
      if (!strokes.length) { alert('先画点什么再保存'); return; }
      var title = titleEl.value.trim() || ('手绘 ' + new Date().toISOString().slice(0, 10));
      var record = { title: title, stroke_json: JSON.stringify(strokes) };

      function persist(pngPath) {
        record.png_path = pngPath;
        var op = editingId ? Store.drawings.update(editingId, record) : Store.drawings.add(record);
        op.then(function () {
          editingId = null; titleEl.value = ''; strokes = []; redraw(); refresh();
        }).catch(function (err) { alert('保存失败：' + err.message); });
      }

      if (LoveStorage.useSupabase()) {
        canvas.toBlob(function (blob) {
          var path = 'drawings/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.png';
          LoveStorage.upload('drawings', path, blob).then(persist, function (e) { alert('上传失败：' + e.message); });
        }, 'image/png');
      } else {
        persist(canvas.toDataURL('image/png'));
      }
    }

    function drawingUrl(d) {
      if (LoveStorage.useSupabase() && d.png_path && d.png_path.indexOf('data:') !== 0) {
        return LoveStorage.getUrl('drawings', d.png_path);
      }
      return Promise.resolve(d.png_path || '');
    }

    function refresh() {
      Store.drawings.list().then(function (all) {
        Promise.all(all.map(function (d) {
          return drawingUrl(d).then(function (u) { return { d: d, u: u }; });
        })).then(function (rows) {
          listEl.innerHTML = rows.map(function (r) {
            return '<li class="drawing-item" data-id="' + r.d.id + '">'
              + '<img class="drawing-thumb" src="' + r.u + '" alt="">'
              + '<span class="drawing-title">' + LoveUI.esc(r.d.title) + '</span>'
              + '<button data-act="edit" type="button">编辑</button>'
              + '<button data-act="del" type="button">删除</button>'
              + '</li>';
          }).join('');
        });
      });
    }

    function loadForEdit(id) {
      Store.drawings.list().then(function (all) {
        var d = null;
        for (var i = 0; i < all.length; i++) if (all[i].id === id) d = all[i];
        if (!d) return;
        try { strokes = JSON.parse(d.stroke_json || '[]'); } catch (err) { strokes = []; }
        editingId = id;
        titleEl.value = d.title || '';
        redraw();
      });
    }

    listEl.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('button[data-act]') : null;
      if (!btn) return;
      var item = btn.closest('.drawing-item');
      var id = item && item.getAttribute('data-id');
      var act = btn.getAttribute('data-act');
      if (act === 'del') {
        if (confirm('删除这幅手绘？')) Store.drawings.remove(id).then(refresh);
      } else if (act === 'edit') {
        loadForEdit(id);
      }
    });

    redraw();
    refresh();
  }

  window.Drawing = { render: render };
})();
