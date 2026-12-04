/* Noor Namaz - prayer time, Hijri and Qibla calculations (offline, no libraries).
   Astronomical method follows the well-known PrayTimes.org algorithm. */
(function (root) {
  var R = Math.PI / 180;
  var sin = function (d) { return Math.sin(d * R); };
  var cos = function (d) { return Math.cos(d * R); };
  var tan = function (d) { return Math.tan(d * R); };
  var asin = function (x) { return Math.asin(x) / R; };
  var acos = function (x) { return Math.acos(x) / R; };
  var atan2 = function (y, x) { return Math.atan2(y, x) / R; };
  var acot = function (x) { return Math.atan(1 / x) / R; };
  var fix = function (a, b) { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; };

  var METHODS = {
    karachi: { fajr: 18, isha: 18 },
    mwl: { fajr: 18, isha: 17 },
    isna: { fajr: 15, isha: 15 },
    egypt: { fajr: 19.5, isha: 17.5 },
    makkah: { fajr: 18.5, ishaMin: 90 }
  };

  function julian(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    var A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }

  function sunPos(jd) {
    var D = jd - 2451545.0;
    var g = fix(357.529 + 0.98560028 * D, 360);
    var q = fix(280.459 + 0.98564736 * D, 360);
    var L = fix(q + 1.915 * sin(g) + 0.020 * sin(2 * g), 360);
    var e = 23.439 - 0.00000036 * D;
    var RA = fix(atan2(cos(e) * sin(L), cos(L)) / 15, 24);
    return { decl: asin(sin(e) * sin(L)), eqt: q / 15 - RA };
  }

  /* Returns prayer times as local-clock hours (float) for one calendar day. */
  function hours(y, m, d, lat, lng, tz, method, asrFactor) {
    var M = METHODS[method] || METHODS.karachi;
    var jd = julian(y, m, d) - lng / (15 * 24);
    function mid(t) { return fix(12 - sunPos(jd + t).eqt, 24); }
    function angleTime(angle, t, ccw) {
      var decl = sunPos(jd + t).decl, noon = mid(t);
      var v = (-sin(angle) - sin(decl) * sin(lat)) / (cos(decl) * cos(lat));
      if (v < -1 || v > 1) return NaN;
      var h = acos(v) / 15;
      return noon + (ccw ? -h : h);
    }
    function asrTime(factor, t) {
      var decl = sunPos(jd + t).decl;
      var angle = -acot(factor + tan(Math.abs(lat - decl)));
      return angleTime(angle, t, false);
    }
    var t = { fajr: 5 / 24, sunrise: 6 / 24, dhuhr: 12 / 24, asr: 13 / 24, sunset: 18 / 24, isha: 18 / 24 };
    var r = {
      fajr: angleTime(M.fajr, t.fajr, true),
      sunrise: angleTime(0.833, t.sunrise, true),
      dhuhr: mid(t.dhuhr),
      asr: asrTime(asrFactor || 2, t.asr),
      maghrib: angleTime(0.833, t.sunset, false)
    };
    r.isha = M.ishaMin ? r.maghrib + M.ishaMin / 60 : angleTime(M.isha, t.isha, false);
    var shift = tz - lng / 15;
    for (var k in r) r[k] += shift;
    return r;
  }

  /* Epoch-ms times for a day (adjustments are in minutes). */
  function dayTimes(y, m, d, loc, s) {
    var h = hours(y, m, d, loc.lat, loc.lng, loc.tz, s.method, s.asr === 'shafi' ? 1 : 2);
    var base = Date.UTC(y, m - 1, d), out = {}, adj = s.adj || {};
    for (var k in h) {
      var v = h[k] + (adj[k] || 0) / 60;
      out[k] = isNaN(v) ? null : Math.round(base + (v - loc.tz) * 3600000);
    }
    return out;
  }

  /* Hijri date. offset = days to add (moon sighting differences). */
  var hijriFmt = null;
  function hijri(y, m, d, offset) {
    var dt = new Date(Date.UTC(y, m - 1, d + (offset || 0), 12));
    try {
      if (!hijriFmt) hijriFmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' });
      var p = {};
      hijriFmt.formatToParts(dt).forEach(function (x) { p[x.type] = parseInt(x.value, 10); });
      if (p.day && p.month && p.year) return { y: p.year, m: p.month, d: p.day };
    } catch (e) { }
    // fallback: tabular civil calendar
    var jd = Math.floor(dt.getTime() / 86400000 + 2440587.5) + 0.5;
    var l = Math.floor(jd - 1948439.5 + 10632);
    var n = Math.floor((l - 1) / 10631); l = l - 10631 * n + 354;
    var j = Math.floor((10985 - l) / 5316) * Math.floor(50 * l / 17719) + Math.floor(l / 5670) * Math.floor(43 * l / 15238);
    l = l - Math.floor((30 - j) / 15) * Math.floor(17719 * j / 50) - Math.floor(j / 16) * Math.floor(15238 * j / 43) + 29;
    var mo = Math.floor(24 * l / 709);
    return { y: 30 * n + j - 30, m: mo, d: l - Math.floor(709 * mo / 24) };
  }

  /* Days until the next 1 Ramadan (0 = today). Returns {days, inRamadan, day} */
  function ramadan(y, m, d, offset) {
    var h0 = hijri(y, m, d, offset);
    if (h0.m === 9) return { inRamadan: true, day: h0.d, days: 0 };
    for (var i = 1; i <= 400; i++) {
      var dt = new Date(Date.UTC(y, m - 1, d + i));
      var h = hijri(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate(), offset);
      if (h.m === 9 && h.d === 1) return { inRamadan: false, days: i, date: dt };
    }
    return { inRamadan: false, days: -1 };
  }

  function qibla(lat, lng) {
    var kl = 21.4225, kg = 39.8262, dl = (kg - lng) * R;
    var y = Math.sin(dl), x = Math.cos(lat * R) * Math.tan(kl * R) - Math.sin(lat * R) * Math.cos(dl);
    return fix(atan2(y, x), 360);
  }

  root.NC = { METHODS: METHODS, dayTimes: dayTimes, hijri: hijri, ramadan: ramadan, qibla: qibla };
})(typeof window !== 'undefined' ? window : globalThis);
