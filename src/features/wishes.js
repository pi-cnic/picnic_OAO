(function () {
  'use strict';

  function render(container) {
    container.innerHTML =
      '<div class="wish-wall">'
      + '<h2>许愿墙</h2>'
      + '<ul class="wish-list" data-list></ul>'
      + '<div class="wish-add">'
      + '<textarea class="wish-input" data-input placeholder="许个愿吧…"></textarea>'
      + '<button class="wish-add-btn" data-addbtn type="button">许愿</button>'
      + '</div>'
      + '</div>';

    var list = container.querySelector('[data-list]');
    var input = container.querySelector('[data-input]');
    var addBtn = container.querySelector('[data-addbtn]');

    function refresh() {
      Store.wishes.list().then(function (all) {
        all.sort(function (a, b) { return a.created_at > b.created_at ? -1 : 1; });
        list.innerHTML = all.map(function (w) {
          return '<li class="wish-item" data-id="' + w.id + '">'
            + '<p class="wish-content" data-content>' + LoveUI.esc(w.content) + '</p>'
            + '<span class="wish-author">— ' + LoveUI.esc(w.author_nickname || w.created_by || '') + '</span>'
            + '<div class="wish-actions">'
            + '<button data-act="edit" type="button">编辑</button>'
            + '<button data-act="del" type="button">删除</button>'
            + '</div></li>';
        }).join('');
      });
    }

    function add() {
      var content = input.value.trim();
      if (!content) return;
      var author = (Auth.current() && Auth.current().nickname) || '我们';
      Store.wishes.add({ content: content, author_nickname: author }).then(function () {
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
      var item = btn.closest('.wish-item');
      var id = item && item.getAttribute('data-id');
      var act = btn.getAttribute('data-act');
      if (act === 'del') {
        if (confirm('删除这条愿望？')) Store.wishes.remove(id).then(refresh);
      } else if (act === 'edit') {
        Store.wishes.list().then(function (all) {
          var w = null;
          for (var i = 0; i < all.length; i++) if (all[i].id === id) w = all[i];
          if (!w) return;
          var content = item.querySelector('[data-content]');
          var ta = document.createElement('textarea');
          ta.value = w.content; ta.className = 'wish-edit';
          content.replaceWith(ta); ta.focus();
          function save() { Store.wishes.update(id, { content: ta.value.trim() }).then(refresh); }
          ta.addEventListener('blur', save);
          ta.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ta.blur(); }
            else if (e.key === 'Escape') { refresh(); }
          });
        });
      }
    });

    refresh();
  }

  window.Wishes = { render: render };
})();
