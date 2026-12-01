// Content comes from data/maket.json. Strings that start with "[вставить" are rendered as highlighted marks.
(function () {
  var DATA_URL = 'data/maket.json';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var SPECIALTY = {
    'квартиры': { lines: ['Ремонт', '<span class="accent">квартир</span>', 'под ключ'], short: 'ремонт квартир', options: ['Ремонт квартиры', 'Другое'] },
    'бытовая техника': { lines: ['Ремонт', '<span class="accent">бытовой</span>', 'техники'], short: 'ремонт бытовой техники', options: ['Ремонт техники', 'Другое'] },
    'авто': { lines: ['Ремонт', '<span class="accent">авто</span>', 'без суеты'], short: 'ремонт авто', options: ['Ремонт авто', 'Другое'] },
    '': { lines: ['Ремонт', '<span class="accent">квартир</span>', 'и техники'], short: 'ремонт квартир и бытовой техники', options: ['Ремонт квартиры', 'Ремонт техники', 'Другое'] }
  };

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }
  function val(s) {
    s = s == null ? '' : String(s);
    if (/^\[вставить/.test(s)) return '<mark class="ph">' + esc(s) + '</mark>';
    return esc(s);
  }
  function profile(d) {
    var key = (d.specialty || '').trim().toLowerCase();
    if (SPECIALTY[key]) return SPECIALTY[key];
    if (!key) return SPECIALTY[''];
    var s = esc(d.specialty);
    return { lines: ['Ремонт', '<span class="accent">' + s + '</span>', ''], short: 'ремонт: ' + s, options: ['Ремонт: ' + s, 'Другое'] };
  }

  function fill(d) {
    document.querySelectorAll('[data-f]').forEach(function (el) { el.innerHTML = val(d[el.getAttribute('data-f')]); });
    document.querySelectorAll('[data-tel]').forEach(function (el) {
      var digits = String(d.phone || '').replace(/\D/g, '');
      if (digits.length >= 10) el.setAttribute('href', 'tel:+' + digits);
      else el.removeAttribute('href');
    });
    var ratingEl = document.querySelector('[data-rating]');
    if (ratingEl) ratingEl.innerHTML = val(d.rating) + ' · ' + val(d.ratingCount);

    var p = profile(d);
    document.querySelectorAll('[data-short]').forEach(function (el) { el.textContent = p.short.charAt(0).toUpperCase() + p.short.slice(1); });

    var h1 = document.querySelector('[data-hero-lines]');
    if (h1) {
      h1.innerHTML = p.lines.filter(Boolean).map(function (l) {
        return '<span class="reveal-line"><span>' + l + '</span></span>';
      }).join('');
    }

    var list = document.querySelector('[data-services]');
    if (list) {
      var limit = parseInt(list.getAttribute('data-limit') || '0', 10);
      var items = Array.isArray(d.services) ? d.services : [];
      var prices = Array.isArray(d.prices) ? d.prices : [];
      if (!items.length) {
        list.innerHTML = '<li class="empty"><strong>' + val('[вставить услуги]') + '</strong><span class="price">' + val('[вставить цену]') + '</span></li>';
      } else {
        list.innerHTML = items.slice(0, limit || items.length).map(function (s, i) {
          var name = typeof s === 'string' ? s : s.name;
          var price = (typeof s === 'object' && s.price) || prices[i] || '[вставить цену]';
          return '<li><strong>' + val(name) + '</strong><span class="price">' + val(price) + '</span></li>';
        }).join('');
      }
    }

    var rev = document.querySelector('[data-reviews]');
    if (rev) {
      var rs = Array.isArray(d.reviews) ? d.reviews : [];
      if (!rs.length) rev.closest('section').remove();
      else rev.innerHTML = rs.map(function (r) {
        return '<blockquote>' + esc(r.text) + '<cite>' + esc(r.author || '') + (r.date ? ', ' + esc(r.date) : '') + '</cite></blockquote>';
      }).join('');
    }

    var chips = document.querySelector('[data-need]');
    if (chips) {
      chips.innerHTML = p.options.map(function (o, i) {
        return '<label><input type="radio" name="need" value="' + esc(o) + '"' + (i === 0 ? '' : '') + '><span>' + esc(o) + '</span></label>';
      }).join('');
    }

    if (d.name && !/^\[/.test(d.name)) document.title = document.title.replace('Ремонт', d.name);
  }

  // 1. Hero entrance
  function entrance() {
    var hero = document.querySelector('[data-entrance]');
    if (!hero) return;
    requestAnimationFrame(function () { requestAnimationFrame(function () { hero.classList.add('is-in'); }); });
  }

  // 2. Wrench rotation bound to scroll progress toward the Services block
  function wrench() {
    var w = document.querySelector('[data-wrench]');
    var target = document.getElementById('uslugi');
    if (!w || !target) return;
    var START = -40, END = 140;
    if (reduced) { w.style.transform = 'rotate(' + START + 'deg)'; return; }
    var ticking = false;
    function update() {
      ticking = false;
      var end = target.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.35;
      var p = end > 0 ? Math.min(1, Math.max(0, window.scrollY / end)) : 1;
      w.style.transform = 'rotate(' + (START + (END - START) * p).toFixed(2) + 'deg)';
    }
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  }

  // 3. Stage timeline
  function stages() {
    var s = document.querySelector('[data-stages]');
    if (!s) return;
    if (reduced || !('IntersectionObserver' in window)) { s.classList.add('go'); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { s.classList.add('go'); io.disconnect(); }
      });
    }, { threshold: 0.45 });
    io.observe(s);
  }

  // Request form: validated locally, nothing is sent, no data goes into the URL
  function form() {
    var f = document.querySelector('[data-request]');
    if (!f) return;
    function setErr(name, msg) {
      var box = f.querySelector('[data-field="' + name + '"]');
      box.classList.toggle('bad', !!msg);
      box.querySelector('.err').textContent = msg || '';
    }
    function check() {
      var ok = true;
      var need = f.querySelector('input[name="need"]:checked');
      setErr('need', need ? '' : 'Выберите, что нужно'); ok = ok && !!need;
      var area = f.elements.area.value.trim();
      setErr('area', area ? '' : 'Укажите район'); ok = ok && !!area;
      var time = f.elements.time.value;
      setErr('time', time ? '' : 'Выберите удобное время'); ok = ok && !!time;
      var name = f.elements.name.value.trim();
      setErr('name', name ? '' : 'Как к вам обращаться'); ok = ok && !!name;
      var digits = f.elements.phone.value.replace(/\D/g, '');
      var phoneMsg = !digits.length ? 'Укажите телефон' : (digits.length < 10 ? 'В номере должно быть не меньше 10 цифр' : '');
      setErr('phone', phoneMsg); ok = ok && !phoneMsg;
      return ok;
    }
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!check()) {
        var first = f.querySelector('.bad input, .bad select');
        if (first) first.focus();
        return;
      }
      f.reset();
      window.location.href = 'prinyato.html';
    });
    f.addEventListener('change', function () { if (f.querySelector('.bad')) check(); });
  }

  function start(d) { fill(d); entrance(); wrench(); stages(); form(); }

  fetch(DATA_URL, { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(start)
    .catch(function (err) {
      console.error('Не удалось загрузить ' + DATA_URL, err);
      start({});
    });
})();
