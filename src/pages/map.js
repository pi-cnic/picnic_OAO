(function () {
  'use strict';
  var SEASON_LABEL = { summer: '夏', autumn: '秋', winter: '冬' };
  var SEASON_COLOR = { summer: '#ffb054', autumn: '#e8823a', winter: '#5aa7c9' };

  function pathThrough(pts) {
    if (!pts.length) return '';
    var d = 'M ' + pts[0].x + ' ' + pts[0].y;
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i];
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 - 16;
      d += ' Q ' + mx + ' ' + my + ' ' + b.x + ' ' + b.y;
    }
    return d;
  }

  function renderMap(trips) {
    var pts = trips.map(function (t) { return { x: t.mapX, y: t.mapY }; });
    var html = '<svg class="map-route" viewBox="0 0 360 210" role="img" aria-label="恋爱地图路线">';
    html += '<path class="map-route__line" d="' + pathThrough(pts) + '"/>';

    trips.forEach(function (t, i) {
      var color = SEASON_COLOR[t.season] || '#ff82b1';
      html += '<g class="map-pin" transform="translate(' + t.mapX + ' ' + t.mapY + ')">'
        + '<text class="map-pin__emoji" x="0" y="-18" text-anchor="middle" font-size="17">' + t.emoji + '</text>'
        + '<circle class="map-pin__dot" r="11" fill="' + color + '"/>'
        + '<text class="map-pin__num" x="0" y="4" text-anchor="middle" font-size="11" fill="#fff" font-weight="bold">' + (i + 1) + '</text>'
        + '<text class="map-pin__city" x="0" y="26" text-anchor="middle" font-size="10">' + t.city + '</text>'
        + '</g>';
    });

    html += '<text class="map-route__mark" x="' + (pts[0].x - 30) + '" y="' + (pts[0].y - 4) + '" font-size="13">🏡</text>';
    html += '<text class="map-route__mark" x="' + (pts[pts.length - 1].x + 6) + '" y="' + (pts[pts.length - 1].y - 4) + '" font-size="13">💗</text>';
    html += '</svg>';
    return html;
  }

  function renderTimeline(trips) {
    var items = trips.map(function (t, i) {
      var color = SEASON_COLOR[t.season] || '#ff82b1';
      return '<li class="map-stop">'
        + '<a class="map-stop__link" href="#/trip/' + t.slug + '">'
        + '<span class="map-stop__dot" style="background:' + color + '">' + (i + 1) + '</span>'
        + '<span class="map-stop__body">'
        + '<span class="map-stop__date">' + t.date + '</span>'
        + '<strong class="map-stop__title">' + LoveUI.esc(t.title) + '</strong>'
        + '<span class="map-stop__meta">' + t.city + ' · ' + (SEASON_LABEL[t.season] || '') + '</span>'
        + '</span>'
        + '<span class="map-stop__arrow">→</span>'
        + '</a></li>';
    }).join('');
    return '<ol class="map-timeline">' + items + '</ol>';
  }

  function render(params, view) {
    var trips = window.TRIPS || [];
    view.innerHTML =
      '<div class="map-page">'
      + renderMap(trips)
      + '<h1 class="map-title">picnic和OAO的奇妙冒险</h1>'
      + '<p class="map-sub">一起走过的 ' + trips.length + ' 段旅程</p>'
      + renderTimeline(trips)
      + '<a class="map-future" href="#/future">→ 将来计划 / 许愿墙</a>'
      + '</div>';
    LoveUI.setTitle('恋爱地图');
  }

  LoveRouter.register('map', render);
})();
