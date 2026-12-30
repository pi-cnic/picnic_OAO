(function () {
  'use strict';
  var STATUS = ['想去', '计划中', '已定'];

  function render(container) {
    container.innerHTML =
      '<div class="plan-wall">'
      + '<h2>将来旅游计划</h2>'
      + '<div class="plan-form">'
      + '<input class="plan-title" placeholder="计划名（如：去大理）">'
      + '<input class="plan-dest" placeholder="目的地">'
      + '<textarea class="plan-note" placeholder="备注（可选）" rows="2"></textarea>'
      + '<select class="plan-status">' + STATUS.map(function (s) { return '<option>' + s + '</option>'; }).join('') + '</select>'
      + '<button class="plan-save" data-save type="button">添加计划</button>'
      + '</div>'
      + '<ul class="plan-list" data-list></ul>'
      + '</div>';

    var list = container.querySelector('[data-list]');
    var titleEl = container.querySelector('.plan-title');
    var destEl = container.querySelector('.plan-dest');
    var noteEl = container.querySelector('.plan-note');
    var statusEl = container.querySelector('.plan-status');
    var saveBtn = container.querySelector('[data-save]');
    var editingId = null;

    function refresh() {
      Store.futurePlans.list().then(function (all) {
        list.innerHTML = all.map(function (p) {
          return '<li class="plan-item" data-id="' + p.id + '">'
            + '<div class="plan-item__head">'
            + '<strong class="plan-item__title">' + LoveUI.esc(p.title) + '</strong>'
            + '<span class="plan-item__status">' + LoveUI.esc(p.status || '') + '</span>'
            + '</div>'
            + (p.destination ? '<p class="plan-item__dest">📍 ' + LoveUI.esc(p.destination) + '</p>' : '')
            + (p.note ? '<p class="plan-item__note">' + LoveUI.esc(p.note) + '</p>' : '')
            + '<div class="plan-actions">'
            + '<button data-act="edit" type="button">编辑</button>'
            + '<button data-act="del" type="button">删除</button>'
            + '</div></li>';
        }).join('');
      });
    }

    function resetForm() {
      editingId = null;
      titleEl.value = ''; destEl.value = ''; noteEl.value = '';
      statusEl.value = STATUS[0];
      saveBtn.textContent = '添加计划';
    }

    function save() {
      var title = titleEl.value.trim();
      if (!title) return;
      var data = { title: title, destination: destEl.value.trim(), note: noteEl.value.trim(), status: statusEl.value };
      var op = editingId ? Store.futurePlans.update(editingId, data) : Store.futurePlans.add(data);
      op.then(function () { resetForm(); refresh(); }).catch(function (e) { alert('保存失败：' + e.message); });
    }

    saveBtn.addEventListener('click', save);

    list.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('button[data-act]') : null;
      if (!btn) return;
      var item = btn.closest('.plan-item');
      var id = item && item.getAttribute('data-id');
      var act = btn.getAttribute('data-act');
      if (act === 'del') {
        if (confirm('删除该计划？')) Store.futurePlans.remove(id).then(refresh);
      } else if (act === 'edit') {
        Store.futurePlans.list().then(function (all) {
          var p = null;
          for (var i = 0; i < all.length; i++) if (all[i].id === id) p = all[i];
          if (!p) return;
          editingId = id;
          titleEl.value = p.title; destEl.value = p.destination || '';
          noteEl.value = p.note || ''; statusEl.value = p.status || STATUS[0];
          saveBtn.textContent = '保存修改';
        });
      }
    });

    refresh();
  }

  window.FuturePlans = { render: render };
})();
