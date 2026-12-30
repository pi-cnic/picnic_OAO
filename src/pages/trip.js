(function () {
  'use strict';
  var SEASONS = {
    summer: { label: '夏', decor: ['☀️', '🍉', '🌻'] },
    autumn: { label: '秋', decor: ['🍂', '🍁', '🌰'] },
    winter: { label: '冬', decor: ['❄️', '☃️', '🎄'] }
  };

  function findBySlug(slug) {
    var trips = window.TRIPS || [];
    for (var i = 0; i < trips.length; i++) {
      if (trips[i].slug === slug) return trips[i];
    }
    return null;
  }

  function renderDecor(season) {
    var list = (SEASONS[season] && SEASONS[season].decor) || ['✨'];
    var html = '';
    list.forEach(function (emoji, i) {
      html += '<span class="trip-decor trip-decor--' + i + '">' + emoji + '</span>';
    });
    return '<div class="trip-decor-layer" aria-hidden="true">' + html + '</div>';
  }

  function renderLandmarks(trip) {
    var items = (trip.landmarks || []).map(function (name) {
      return '<li class="trip-landmark"><span class="trip-landmark__pin">📍</span><span>' + LoveUI.esc(name) + '</span></li>';
    }).join('');
    return items ? '<ul class="trip-landmark-list">' + items + '</ul>' : '';
  }

  function render(params, view) {
    var trip = findBySlug(params.slug);
    if (!trip) {
      view.innerHTML =
        '<div class="lp-card">'
        + '<h1>未找到该旅行</h1>'
        + '<a class="lp-link" href="#/map">← 返回总览</a>'
        + '</div>';
      LoveUI.setTitle('旅行详情');
      return;
    }

    var season = SEASONS[trip.season] || { label: '', decor: ['✨'] };

    view.innerHTML =
      '<div class="trip-page trip--' + (trip.season || 'summer') + '">'
      + renderDecor(trip.season)
      + '<div class="trip-hero">'
      + '<div class="trip-hero__emoji">' + (trip.emoji || '📍') + '</div>'
      + '<p class="trip-hero__city">' + LoveUI.esc(trip.city) + '</p>'
      + '<h1 class="trip-hero__title">' + LoveUI.esc(trip.title) + '</h1>'
      + '<p class="trip-hero__date">' + trip.date + ' · ' + season.label + '</p>'
      + '</div>'

      + '<section class="trip-section">'
      + '<h2 class="trip-section__title">这里的风景</h2>'
      + renderLandmarks(trip)
      + '</section>'

      + '<section class="trip-section trip-photos"></section>'
      + '<section class="trip-section trip-notes"></section>'
      + '</div>';

    LoveUI.setTitle(trip.title);

    var photoSec = view.querySelector('.trip-photos');
    var notesSec = view.querySelector('.trip-notes');
    if (photoSec && window.Photos) window.Photos.render(photoSec, trip.slug);
    if (notesSec && window.Notes) window.Notes.render(notesSec, trip.slug);
  }

  LoveRouter.register('trip', render);
})();
