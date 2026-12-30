(function () {
  'use strict';

  function render(container, slug) {
    container.innerHTML =
      '<div class="notes-wall">'
      + '<h2 class="trip-section__title">镜头下的你我</h2>'
      + '<ul class="notes-list" data-list></ul>'
      + '<div class="notes-add">'
      + '<textarea class="notes-input" data-input placeholder="写下这一刻…"></textarea>'
      + '<button class="notes-add-btn" data-addbtn type="button">添加</button>'
      + '</div>'
      + '</div>';

    var list = container.querySelector('[data-list]');
    var input = container.querySelector('[data-input]');
    var addBtn = container.querySelector('[data-addbtn]');

    function refresh() {
      Store.notes.list().then(function (all) {
        var mine = all.filter(function (n) { return n.trip_slug === slug; });
        mine.sort(function (a, b) { return (a.created_at > b.created_at) ? 1 : -1; });
        list.innerHTML = mine.map(function (n) {
          return '<li class="note-item" data-id="' + n.id + '">'
            + '<p class="note-content" data-content>' + LoveUI.esc(n.content) + '</p>'
            + '<div class="note-actions">'
            + '<button data-act="edit" type="button">编辑</button>'
            + '<button data-act="del" type="button">删除</button>'
            + '</div></li>';
        }).join('');
      });
    }

    function add() {
      var content = input.value.trim();
      if (!content) return;
      Store.notes.add({ trip_slug: slug, content: content }).then(function () {
        input.value = '';
        refresh();
      });
    }

    addBtn.addEventListener('click', add);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); add(); }
    });

    list.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('button[data-act]') : null;
      if (!btn) return;
      var item = btn.closest('.note-item');
      var id = item && item.getAttribute('data-id');
      var act = btn.getAttribute('data-act');
      if (act === 'del') {
        if (confirm('删除这条？')) Store.notes.remove(id).then(refresh);
      } else if (act === 'edit') {
        editNote(item, id);
      }
    });

    function editNote(item, id) {
      Store.notes.list().then(function (all) {
        var n = null;
        for (var i = 0; i < all.length; i++) if (all[i].id === id) n = all[i];
        if (!n) return;
        var content = item.querySelector('[data-content]');
        var ta = document.createElement('textarea');
        ta.value = n.content; ta.className = 'note-edit';
        content.replaceWith(ta); ta.focus();
        function save() {
          Store.notes.update(id, { content: ta.value.trim() }).then(refresh);
        }
        ta.addEventListener('blur', save);
        ta.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ta.blur(); }
          else if (e.key === 'Escape') { refresh(); }
        });
      });
    }

    refresh();
  }

  window.Notes = { render: render };
})();
