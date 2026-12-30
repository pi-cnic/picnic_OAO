(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };

  var BIRTH_YEAR = 2006;
  var BIRTH_MONTH = 10; // November, zero-based
  var BIRTH_DAY = 5;
  var TZ_OFFSET = 8 * 60 * 60 * 1000; // Asia/Shanghai

  var intro = $('intro');
  var wish = $('wish');
  var startBtn = $('startBtn');
  var revealBtn = $('revealBtn');
  var finalScreen = $('final');
  var finalBack = $('finalBack');
  var canvas = $('fx');
  var ctx = canvas.getContext('2d');

  var ageNow = $('ageNow');
  var ageNext = $('ageNext');
  var ageElapsed = $('ageElapsed');
  var ageLeft = $('ageLeft');
  var wishMedal = $('wishMedal');
  var wishAgeText = $('wishAgeText');
  var wishAgeInline = $('wishAgeInline');
  var finalAge = $('finalAge');
  var finalYear = $('finalYear');

  var started = false;
  var partyOn = false;
  var width = 0;
  var height = 0;
  var dpr = 1;
  var pieces = [];
  var raf = 0;
  var lastFrame = 0;
  var rainTimer = 0;
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var palette = ['#ff78a9', '#ffd35f', '#8edbc8', '#82cdec', '#cf9bea', '#ff9f8d', '#fff2a6', '#ffb6d2'];

  function birthdayTime(year) {
    return Date.UTC(year, BIRTH_MONTH, BIRTH_DAY, 0, 0, 0) - TZ_OFFSET;
  }

  // Use Shanghai calendar days regardless of where the page is opened.
  function shanghaiYear(now) {
    return new Date(now + TZ_OFFSET).getUTCFullYear();
  }

  function getAgeState(now) {
    var year = shanghaiYear(now);
    var age = year - BIRTH_YEAR;
    if (now < birthdayTime(year)) age -= 1;
    var last = birthdayTime(BIRTH_YEAR + age);
    var next = birthdayTime(BIRTH_YEAR + age + 1);
    return { age: age, last: last, next: next, elapsed: now - last, remaining: next - now };
  }

  function formatTime(ms) {
    var total = Math.max(0, Math.floor(ms / 1000));
    var days = Math.floor(total / 86400);
    total %= 86400;
    var hours = Math.floor(total / 3600);
    total %= 3600;
    var minutes = Math.floor(total / 60);
    var seconds = total % 60;
    if (days > 0) return days + '天' + hours + '小时' + minutes + '分' + seconds + '秒';
    if (hours > 0) return hours + '小时' + minutes + '分' + seconds + '秒';
    if (minutes > 0) return minutes + '分' + seconds + '秒';
    return seconds + '秒';
  }

  function updateAge() {
    var now = Date.now();
    var state = getAgeState(now);
    var nextAge = state.age + 1;

    ageNow.textContent = state.age;
    ageNext.textContent = nextAge;
    ageElapsed.textContent = formatTime(state.elapsed);
    ageLeft.textContent = formatTime(state.remaining);

    wishMedal.textContent = state.age;
    wishAgeText.textContent = state.age;
    wishAgeInline.textContent = state.age;
    finalAge.textContent = state.age;
    finalYear.textContent = shanghaiYear(now);
  }

  function makeParticles() {
    var frag = document.createDocumentFragment();
    var symbols = ['♥', '✦', '❀', '✿', '·', '♡'];
    var colors = ['#f17ea9', '#f6bc4d', '#83cfe3', '#cf9be8', '#ff9f9f', '#f7a7c8'];
    for (var i = 0; i < 28; i++) {
      var s = document.createElement('span');
      s.className = 'floaty';
      s.textContent = symbols[i % symbols.length];
      s.style.left = ((i * 37 + 11) % 100) + '%';
      s.style.setProperty('--size', (9 + ((i * 17) % 16)) + 'px');
      s.style.setProperty('--color', colors[i % colors.length]);
      s.style.setProperty('--dur', (17 + ((i * 13) % 18)) + 's');
      s.style.setProperty('--delay', (-((i * 7) % 29)) + 's');
      s.style.setProperty('--sway', (((i % 2 ? -1 : 1) * (18 + ((i * 11) % 55)))) + 'px');
      s.style.setProperty('--rot', (((i % 2 ? -1 : 1) * (12 + ((i * 9) % 34)))) + 'deg');
      frag.appendChild(s);
    }
    $('floaties').appendChild(frag);

    var tw = document.createDocumentFragment();
    for (var j = 0; j < 18; j++) {
      var t = document.createElement('span');
      t.className = 'twinkle';
      t.style.left = ((j * 43 + 6) % 100) + '%';
      t.style.top = ((j * 29 + 7) % 72) + '%';
      var size = 2 + (j % 4);
      t.style.width = size + 'px';
      t.style.height = size + 'px';
      t.style.setProperty('--dur', (2.4 + ((j * 7) % 25) / 10) + 's');
      t.style.setProperty('--delay', (-((j * 11) % 40) / 10) + 's');
      tw.appendChild(t);
    }
    $('twinkles').appendChild(tw);
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function piece(x, y, vx, vy, fromRain) {
    var typeRoll = Math.random();
    return {
      x: x, y: y, vx: vx, vy: vy,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - .5) * .32,
      w: 5 + Math.random() * 7,
      h: 4 + Math.random() * 6,
      color: palette[(Math.random() * palette.length) | 0],
      type: typeRoll < .15 ? 'heart' : (typeRoll < .53 ? 'round' : 'rect'),
      life: 1,
      decay: fromRain ? .0006 : (.0025 + Math.random() * .002),
      gravity: fromRain ? .006 : (.075 + Math.random() * .04),
      drag: .992
    };
  }

  function burst(x, y, count, minA, maxA, speedMax) {
    var start = minA == null ? 0 : minA;
    var end = maxA == null ? Math.PI * 2 : maxA;
    for (var i = 0; i < count; i++) {
      var a = start + Math.random() * (end - start);
      var speed = 3.5 + Math.random() * (speedMax || 10);
      pieces.push(piece(x, y, Math.cos(a) * speed, Math.sin(a) * speed, false));
    }
    capPieces();
  }

  function rain(count) {
    for (var i = 0; i < count; i++) {
      pieces.push(piece(Math.random() * width, -18, (Math.random() - .5) * 1.5, 1.2 + Math.random() * 2, true));
    }
    capPieces();
  }

  function capPieces() {
    if (pieces.length > 190) pieces.splice(0, pieces.length - 190);
  }

  function heart(size) {
    ctx.beginPath();
    ctx.moveTo(0, size * .28);
    ctx.bezierCurveTo(-size * .62, -size * .2, -size * .42, -size * .92, 0, -size * .44);
    ctx.bezierCurveTo(size * .42, -size * .92, size * .62, -size * .2, 0, size * .28);
    ctx.fill();
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    var dt = Math.min(34, now - lastFrame || 16);
    lastFrame = now;
    var scale = dt / 16.67;
    ctx.clearRect(0, 0, width, height);
    for (var i = pieces.length - 1; i >= 0; i--) {
      var p = pieces[i];
      p.vy += p.gravity * scale;
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.x += p.vx * scale;
      p.y += p.vy * scale;
      p.rot += p.vr * scale;
      p.life -= p.decay * scale;
      if (p.y > height + 40 || p.x < -55 || p.x > width + 55 || p.life <= 0) {
        pieces.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.type === 'heart') {
        heart(p.w * .9);
      } else if (p.type === 'round') {
        ctx.beginPath();
        ctx.arc(0, 0, p.w * .3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        var squeeze = .38 + Math.abs(Math.sin(p.rot * 1.6)) * .62;
        ctx.fillRect(-p.w / 2, (-p.h / 2) * squeeze, p.w, p.h * squeeze);
      }
      ctx.restore();
    }
  }

  function startFrames() {
    if (raf) return;
    resize();
    lastFrame = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function celebrate() {
    if (partyOn) return;
    partyOn = true;
    resize();
    startFrames();
    burst(width * .5, height * .4, reducedMotion ? 45 : 105);
    burst(0, height * .94, reducedMotion ? 22 : 52, -1.26, -.16, 11);
    burst(width, height * .94, reducedMotion ? 22 : 52, -2.98, -1.88, 11);
    setTimeout(function () { burst(width * .5, height * .32, reducedMotion ? 18 : 46); }, 430);
    setTimeout(function () { rain(reducedMotion ? 6 : 18); }, 1200);
    setTimeout(function () { burst(0, height * .9, 28, -1.2, -.25, 9); }, 2000);
    setTimeout(function () { burst(width, height * .9, 28, -2.9, -1.95, 9); }, 2350);
    if (!reducedMotion) {
      rainTimer = setInterval(function () {
        if (!document.hidden && pieces.length < 135) rain(2 + (Math.random() < .3 ? 1 : 0));
      }, 1500);
    }
  }

  function startParty() {
    if (started) return;
    started = true;
    intro.classList.remove('show');
    intro.setAttribute('aria-hidden', 'true');
    wish.classList.add('show');
    wish.setAttribute('aria-hidden', 'false');
    celebrate();
    setTimeout(function () {
      revealBtn.focus({ preventScroll: true });
    }, 600);
  }

  function openFinal() {
    finalScreen.classList.add('open');
    finalScreen.setAttribute('aria-hidden', 'false');
    burst(width * .5, height * .4, reducedMotion ? 28 : 65);
    setTimeout(function () { burst(0, height * .92, 26, -1.2, -.2, 8); }, 150);
    setTimeout(function () { burst(width, height * .92, 26, -2.95, -1.9, 8); }, 300);
    setTimeout(function () { finalBack.focus({ preventScroll: true }); }, 120);
  }

  function closeFinal() {
    finalScreen.classList.remove('open');
    finalScreen.setAttribute('aria-hidden', 'true');
    revealBtn.focus({ preventScroll: true });
  }

  startBtn.addEventListener('click', startParty);
  revealBtn.addEventListener('click', openFinal);
  finalBack.addEventListener('click', closeFinal);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && finalScreen.classList.contains('open')) closeFinal();
  });

  makeParticles();
  resize();
  updateAge();
  setInterval(updateAge, 1000);
  window.addEventListener('resize', resize);
})();
