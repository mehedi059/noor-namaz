/* Noor Namaz - UI and logic. Works offline. Author: Md. Mehedi Hasan */
(function () {
'use strict';
var NC = window.NC;
var AP = (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdhanPlugin) || null;
var VERSION = '1.2.0';

/* ---------- storage ---------- */
var store = {
  get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
};
var DEF = {
  lang: 'bn', theme: 'auto', loc: { mode: 'city', idx: 0 }, method: 'karachi', asr: 'hanafi',
  adj: { fajr: 0, sunrise: 0, dhuhr: 1, asr: 0, maghrib: 1, isha: 0 },
  modes: { fajr: 'adhan', sunrise: 'off', dhuhr: 'adhan', asr: 'adhan', maghrib: 'adhan', isha: 'adhan' },
  pre: 0, hijriOffset: -1,
  ad: {}, startNotify: false, forb: { sr: 15, zw: 6, ss: 15 },
  updCheck: true, skipVer: 0
};
var S = store.get('nn_s', null) || {};
(function () { for (var k in DEF) if (S[k] === undefined) S[k] = DEF[k];
  ['adj', 'modes', 'forb'].forEach(function (g) { for (var k in DEF[g]) if (S[g][k] === undefined) S[g][k] = DEF[g][k]; }); })();
var PRAYED = store.get('nn_prayed', {});
var FAST = store.get('nn_fast', {});
var QAZA = store.get('nn_qaza', { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0, witr: 0 });
var TAS = store.get('nn_tas', { count: 0, target: 33, rounds: 0 });
function saveS() { store.set('nn_s', S); }

/* ---------- places: [bn, en, lat, lng, tz] ---------- */
var CITIES = [
['ঢাকা','Dhaka',23.8103,90.4125,6],['গাজীপুর','Gazipur',24.0023,90.4264,6],['নারায়ণগঞ্জ','Narayanganj',23.6238,90.5,6],['নরসিংদী','Narsingdi',23.9322,90.7151,6],
['মুন্সিগঞ্জ','Munshiganj',23.5422,90.5305,6],['মানিকগঞ্জ','Manikganj',23.8644,90.0047,6],['টাঙ্গাইল','Tangail',24.2513,89.9167,6],['কিশোরগঞ্জ','Kishoreganj',24.4449,90.7766,6],
['ফরিদপুর','Faridpur',23.607,89.8429,6],['গোপালগঞ্জ','Gopalganj',23.005,89.8266,6],['মাদারীপুর','Madaripur',23.1641,90.1897,6],['রাজবাড়ী','Rajbari',23.7574,89.6444,6],['শরীয়তপুর','Shariatpur',23.2423,90.4348,6],
['চট্টগ্রাম','Chattogram',22.3569,91.7832,6],['কক্সবাজার',"Cox's Bazar",21.4272,92.0058,6],['কুমিল্লা','Cumilla',23.4607,91.1809,6],['ব্রাহ্মণবাড়িয়া','Brahmanbaria',23.9608,91.1115,6],
['চাঁদপুর','Chandpur',23.2333,90.6713,6],['লক্ষ্মীপুর','Lakshmipur',22.9425,90.8412,6],['নোয়াখালী','Noakhali',22.8696,91.0995,6],['ফেনী','Feni',23.0159,91.3976,6],
['খাগড়াছড়ি','Khagrachhari',23.1193,91.9847,6],['রাঙ্গামাটি','Rangamati',22.7324,92.2985,6],['বান্দরবান','Bandarban',22.1953,92.2184,6],
['রাজশাহী','Rajshahi',24.3745,88.6042,6],['নাটোর','Natore',24.4206,89,6],['নওগাঁ','Naogaon',24.7936,88.9318,6],['চাঁপাইনবাবগঞ্জ','Chapainawabganj',24.5965,88.2775,6],
['পাবনা','Pabna',24.0064,89.2372,6],['সিরাজগঞ্জ','Sirajganj',24.4534,89.7007,6],['বগুড়া','Bogura',24.8465,89.3773,6],['জয়পুরহাট','Joypurhat',25.0968,89.0227,6],
['খুলনা','Khulna',22.8456,89.5403,6],['বাগেরহাট','Bagerhat',22.6602,89.7895,6],['সাতক্ষীরা','Satkhira',22.7185,89.0705,6],['যশোর','Jashore',23.1667,89.2083,6],
['ঝিনাইদহ','Jhenaidah',23.5448,89.1539,6],['মাগুরা','Magura',23.4855,89.4198,6],['নড়াইল','Narail',23.1163,89.584,6],['কুষ্টিয়া','Kushtia',23.9013,89.1205,6],
['চুয়াডাঙ্গা','Chuadanga',23.6401,88.8418,6],['মেহেরপুর','Meherpur',23.7622,88.6318,6],
['বরিশাল','Barishal',22.701,90.3535,6],['ভোলা','Bhola',22.6859,90.6482,6],['ঝালকাঠি','Jhalokathi',22.6406,90.1987,6],['পটুয়াখালী','Patuakhali',22.3596,90.3299,6],
['পিরোজপুর','Pirojpur',22.5841,89.972,6],['বরগুনা','Barguna',22.1591,90.1126,6],
['সিলেট','Sylhet',24.8949,91.8687,6],['মৌলভীবাজার','Moulvibazar',24.4829,91.7774,6],['হবিগঞ্জ','Habiganj',24.3745,91.4155,6],['সুনামগঞ্জ','Sunamganj',25.0715,91.395,6],
['রংপুর','Rangpur',25.7439,89.2752,6],['দিনাজপুর','Dinajpur',25.6217,88.6354,6],['ঠাকুরগাঁও','Thakurgaon',26.0337,88.4616,6],['পঞ্চগড়','Panchagarh',26.3411,88.5542,6],
['নীলফামারী','Nilphamari',25.9318,88.856,6],['লালমনিরহাট','Lalmonirhat',25.9923,89.2847,6],['কুড়িগ্রাম','Kurigram',25.8054,89.6361,6],['গাইবান্ধা','Gaibandha',25.3288,89.528,6],
['ময়মনসিংহ','Mymensingh',24.7471,90.4203,6],['জামালপুর','Jamalpur',24.9375,89.9372,6],['নেত্রকোণা','Netrokona',24.8703,90.7279,6],['শেরপুর','Sherpur',25.0204,90.0153,6],
['মক্কা','Makkah',21.3891,39.8579,3],['মদিনা','Madinah',24.5247,39.5692,3],['রিয়াদ','Riyadh',24.7136,46.6753,3],['দুবাই','Dubai',25.2048,55.2708,4],['দোহা','Doha',25.2854,51.531,3],
['করাচি','Karachi',24.8607,67.0011,5],['দিল্লি','Delhi',28.6139,77.209,5.5],['কলকাতা','Kolkata',22.5726,88.3639,5.5],['কুয়ালালামপুর','Kuala Lumpur',3.139,101.6869,8],['সিঙ্গাপুর','Singapore',1.3521,103.8198,8]
];
var BD_COUNT = 64;

/* ---------- language helpers ---------- */
function tr(bn, en) { return S.lang === 'bn' ? bn : en; }
var BDIG = '০১২৩৪৫৬৭৮৯';
function n(x) { x = String(x); return S.lang === 'bn' ? x.replace(/\d/g, function (d) { return BDIG[d]; }) : x; }
function pad(x) { return (x < 10 ? '0' : '') + x; }
var PN = { fajr: ['ফজর', 'Fajr'], sunrise: ['সূর্যোদয়', 'Sunrise'], dhuhr: ['যোহর', 'Dhuhr'], asr: ['আসর', 'Asr'], maghrib: ['মাগরিব', 'Maghrib'], isha: ['এশা', 'Isha'] };
var PN_OF = { fajr: 'ফজরের', dhuhr: 'যোহরের', asr: 'আসরের', maghrib: 'মাগরিবের', isha: 'এশার' };
var ORDER = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
var FIVE = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
var GM = [['জানুয়ারি','January'],['ফেব্রুয়ারি','February'],['মার্চ','March'],['এপ্রিল','April'],['মে','May'],['জুন','June'],['জুলাই','July'],['আগস্ট','August'],['সেপ্টেম্বর','September'],['অক্টোবর','October'],['নভেম্বর','November'],['ডিসেম্বর','December']];
var HM = [['মুহাররম','Muharram'],['সফর','Safar'],['রবিউল আউয়াল',"Rabi' al-awwal"],['রবিউস সানি',"Rabi' al-thani"],['জমাদিউল আউয়াল','Jumada al-ula'],['জমাদিউস সানি','Jumada al-thani'],['রজব','Rajab'],['শাবান',"Sha'ban"],['রমজান','Ramadan'],['শাওয়াল','Shawwal'],['জিলকদ',"Dhu al-Qi'dah"],['জিলহজ','Dhu al-Hijjah']];
var WD = [['রবি','Sun'],['সোম','Mon'],['মঙ্গল','Tue'],['বুধ','Wed'],['বৃহ','Thu'],['শুক্র','Fri'],['শনি','Sat']];
var WDF = [['রবিবার','Sunday'],['সোমবার','Monday'],['মঙ্গলবার','Tuesday'],['বুধবার','Wednesday'],['বৃহস্পতিবার','Thursday'],['শুক্রবার','Friday'],['শনিবার','Saturday']];
var EV = { '1-1': ['ইসলামী নববর্ষ', 'Islamic New Year'], '1-10': ['আশুরা', 'Ashura'], '7-27': ['শবে মেরাজ', 'Shab-e-Meraj'], '8-15': ['শবে বরাত', 'Shab-e-Barat'], '9-1': ['রমজান শুরু', 'Ramadan begins'], '9-27': ['শবে কদর', 'Shab-e-Qadr'], '10-1': ['ঈদুল ফিতর', 'Eid al-Fitr'], '12-9': ['আরাফার দিন', 'Day of Arafah'], '12-10': ['ঈদুল আজহা', 'Eid al-Adha'] };
function L2(a) { return a[S.lang === 'bn' ? 0 : 1]; }
function pname(p, fri) { return (p === 'dhuhr' && fri) ? tr('জুমা', "Jumu'ah") : L2(PN[p]); }

/* ---------- location / time helpers ---------- */
function dist(a, b, c, d) { var x = (c - a) * Math.cos((a + c) * Math.PI / 360), y = d - b; return Math.sqrt(x * x + y * y) * 111; }
function loc() {
  var l = S.loc;
  if (l.mode === 'gps') {
    var best = 0, bd = 1e9;
    for (var i = 0; i < BD_COUNT; i++) { var dd = dist(l.lat, l.lng, CITIES[i][2], CITIES[i][3]); if (dd < bd) { bd = dd; best = i; } }
    var nm = bd < 120 ? tr(CITIES[best][0] + ' (কাছাকাছি)', 'Near ' + CITIES[best][1]) : tr('বর্তমান লোকেশন', 'Current location');
    return { name: nm, lat: l.lat, lng: l.lng, tz: -new Date().getTimezoneOffset() / 60 };
  }
  var c = CITIES[l.idx] || CITIES[0];
  return { name: L2([c[0], c[1]]), lat: c[2], lng: c[3], tz: c[4] };
}
function nowYMD() { var t = new Date(Date.now() + loc().tz * 3600000); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; }
function addDays(o, k) { var t = new Date(Date.UTC(o.y, o.m - 1, o.d + k)); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; }
function dow(o) { return new Date(Date.UTC(o.y, o.m - 1, o.d)).getUTCDay(); }
function key(o) { return o.y + '-' + pad(o.m) + '-' + pad(o.d); }
function timesOf(o) { return NC.dayTimes(o.y, o.m, o.d, loc(), S); }
function hij(o) { return NC.hijri(o.y, o.m, o.d, S.hijriOffset); }
function hjStr(h) { return n(h.d) + ' ' + L2(HM[h.m - 1]) + ' ' + n(h.y) + (S.lang === 'bn' ? ' হিজরি' : ' AH'); }
function period(h) { return h < 4 ? 'রাত' : h < 6 ? 'ভোর' : h < 12 ? 'সকাল' : h < 15 ? 'দুপুর' : h < 17 ? 'বিকাল' : h < 19 ? 'সন্ধ্যা' : 'রাত'; }
function fmtT(ms) {
  if (ms == null) return '--';
  var t = new Date(ms + loc().tz * 3600000), h = t.getUTCHours(), m = t.getUTCMinutes(), h12 = h % 12 || 12;
  return S.lang === 'bn' ? n(h12) + ':' + n(pad(m)) + ' ' + period(h) : h12 + ':' + pad(m) + ' ' + (h < 12 ? 'AM' : 'PM');
}
function clockStr() {
  var t = new Date(Date.now() + loc().tz * 3600000), h = t.getUTCHours(), h12 = h % 12 || 12;
  var hms = n(h12) + ':' + n(pad(t.getUTCMinutes())) + ':' + n(pad(t.getUTCSeconds()));
  return S.lang === 'bn' ? hms + ' ' + period(h) : hms + ' ' + (h < 12 ? 'AM' : 'PM');
}
function fmtCD(ms) {
  if (ms < 0) ms = 0; var s = Math.floor(ms / 1000);
  return n(pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s % 3600 / 60)) + ':' + pad(s % 60));
}
function fmtDur(ms) {
  var m = Math.round(ms / 60000), h = Math.floor(m / 60); m = m % 60;
  return S.lang === 'bn' ? (h ? n(h) + ' ঘণ্টা ' : '') + n(m) + ' মিনিট' : (h ? h + 'h ' : '') + m + 'm';
}
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

/* ---------- icons ---------- */
var IC = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/></svg>',
  cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 20V10M12 20V4M19 20v-7"/></svg>',
  more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  adhan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z" fill="currentColor"/><path d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11"/></svg>',
  notify: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15L6 16z"/><path d="M10 20.5a2 2 0 004 0"/></svg>',
  off: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16V11a6 6 0 019-5.2M18 11v5l1.5 2H8M10 20.5a2 2 0 004 0"/><path d="M4 4l16 16"/></svg>',
  left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
  qibla: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5 5-2z" fill="currentColor"/></svg>',
  tasbih: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2"/><circle cx="18" cy="9" r="2"/><circle cx="18" cy="16" r="2"/><circle cx="12" cy="20" r="2"/><circle cx="6" cy="16" r="2"/><circle cx="6" cy="9" r="2"/></svg>',
  dua: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5C4 5 4.5 4.5 5 4.5c2.5 0 5 .5 7 2 2-1.5 4.5-2 7-2 .5 0 1 .5 1 1V18c0 .5-.5 1-1 1-2.5 0-5 .5-7 2-2-1.5-4.5-2-7-2-.5 0-1-.5-1-1V5.5z"/><path d="M12 6.5V21"/></svg>',
  kaaba: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 8l8-3 8 3v10l-8 3-8-3V8z" opacity=".95"/><path d="M4 11l8-3 8 3v1.6l-8-3-8 3z" fill="#E9C46A"/></svg>',
  mosque: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3.2l.5 1.4h-1L12 3.2zM6.5 21V12a5.5 5.5 0 0111 0v9h-3.2v-4a2.3 2.3 0 00-4.6 0v4H6.5zM3 21v-9l1-2 1 2v9H3zm16 0v-9l1-2 1 2v9h-2z"/></svg>'
};

IC.play = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
IC.pause = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>';
IC.back10 = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5V2L7 6l5 4V7a6 6 0 11-6 6"/><text x="12" y="16.5" text-anchor="middle" font-size="7" fill="currentColor" stroke="none">10</text></svg>';
IC.fwd10 = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><g transform="translate(24 0) scale(-1 1)"><path d="M12 5V2L7 6l5 4V7a6 6 0 11-6 6"/></g><text x="12" y="16.5" text-anchor="middle" font-size="7" fill="currentColor" stroke="none">10</text></svg>';
IC.phones = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14v-2a8 8 0 0116 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/></svg>';

/* ---------- state ---------- */
var tab = 'home', ovName = null, ovParent = null, NS = null;
var today = nowYMD();
var calY = today.y, calM = today.m, sel = today;
var heading = null, qiblaOn = false;

function toast(msg) {
  var t = document.getElementById('toast'); t.textContent = msg; t.className = 'show';
  clearTimeout(toast.t); toast.t = setTimeout(function () { t.className = ''; }, 2400);
}
function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { } }

/* ---------- adhan time (usually some time after the waqt starts) ---------- */
var AUTO = { fajr: 15, dhuhr: 45, asr: 30, maghrib: 3, isha: 45 };      // typical minutes after waqt start
var AEND = { fajr: 'sunrise', dhuhr: 'asr', asr: 'maghrib', maghrib: 'isha' };
var AMARGIN = { fajr: 30, dhuhr: 60, asr: 45, maghrib: 20 };            // keep the adhan this far before the waqt ends
function adhanOf(p, tm, o) {
  var st = tm[p]; if (st == null) return null;
  var c = S.ad[p] || {}, t;
  if (c.m === 'mosque' || c.m === 'min') {
    // set once from the mosque's time: always "N minutes after the waqt starts", so it moves with the waqt every day
    t = st + clamp(+c.v || 0, 0, 180) * 60000;
  } else if (c.m === 'time' && /^\d{1,2}:\d{2}$/.test(c.v || '')) {
    var hh = c.v.split(':');
    t = Date.UTC(o.y, o.m - 1, o.d) + (+hh[0] * 60 + +hh[1]) * 60000 - loc().tz * 3600000;
  } else {
    t = st + AUTO[p] * 60000;
    var e = AEND[p] ? tm[AEND[p]] : null;
    if (e != null) { var lim = e - AMARGIN[p] * 60000; if (t > lim) t = Math.max(st, lim); }
  }
  return Math.round(Math.max(t, st));   // the adhan is never before the waqt starts
}
function forbidden(tm) {
  var f = S.forb, out = [];
  if (typeof tm.sunrise === 'number') out.push({ id: 'sr', name: tr('সূর্যোদয়ের সময়', 'At sunrise'), a: tm.sunrise, b: tm.sunrise + f.sr * 60000 });
  if (typeof tm.dhuhr === 'number') out.push({ id: 'zw', name: tr('ঠিক দুপুরে (যাওয়াল)', 'At midday (zawal)'), a: tm.dhuhr - f.zw * 60000, b: tm.dhuhr });
  if (typeof tm.maghrib === 'number') out.push({ id: 'ss', name: tr('সূর্যাস্তের আগে', 'Before sunset'), a: tm.maghrib - f.ss * 60000, b: tm.maghrib });
  return out;
}
function hhmm(ms) { var d = new Date(ms + loc().tz * 3600000); return pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()); }
function setAdMode(p, m) {
  var t0 = nowYMD(), tm = timesOf(t0), cur = adhanOf(p, tm, t0);
  if (cur == null) return;
  if (m === 'mosque') S.ad[p] = { m: 'mosque', v: Math.max(0, Math.round((cur - tm[p]) / 60000)) };
  else if (m === 'time') S.ad[p] = { m: 'time', v: hhmm(cur) };
  else S.ad[p] = { m: 'auto' };
}
/** The user typed today's mosque adhan time: remember how many minutes after the waqt start it is. */
function setMosqueTime(p, v) {
  var t0 = nowYMD(), tm = timesOf(t0);
  if (!/^\d{1,2}:\d{2}$/.test(v || '') || tm[p] == null) return;
  var hh = v.split(':'), ms = Date.UTC(t0.y, t0.m - 1, t0.d) + (+hh[0] * 60 + +hh[1]) * 60000 - loc().tz * 3600000;
  var off = Math.round((ms - tm[p]) / 60000);
  if (off < 0) { off = 0; toast(tr('আজান ওয়াক্ত শুরুর আগে হতে পারে না, তাই ওয়াক্ত শুরুর সময় বসানো হলো', 'The adhan cannot be before the waqt starts, so the waqt start time was used')); }
  S.ad[p] = { m: 'mosque', v: Math.min(off, 180) };
}

/* ---------- prayer logic ---------- */
function nextInfo() {
  var now = Date.now(), t0 = nowYMD(), cur = timesOf(t0), i, p;
  var seq = [];
  [addDays(t0, -1), t0, addDays(t0, 1)].forEach(function (o) {
    var tm = o === t0 ? cur : timesOf(o);
    FIVE.forEach(function (q) { var ad = adhanOf(q, tm, o); if (ad) seq.push({ p: q, t: ad, s: tm[q] }); });
  });
  seq.sort(function (x, y) { return x.t - y.t; });
  for (i = 0; i < seq.length; i++) if (seq[i].t > now) break;
  var nx = seq[i] || seq[seq.length - 1], pv = seq[i - 1] || nx;
  return { next: nx, prev: pv, today: cur, t0: t0 };
}
function currentRow(tm) {
  var now = Date.now(), cur = null;
  ORDER.forEach(function (p) { if (tm[p] && tm[p] <= now) cur = p; });
  return cur;
}

/* ---------- native alarms ---------- */
var schedT = null;
function reschedule() { clearTimeout(schedT); schedT = setTimeout(doSchedule, 600); }
function alarmTitle(p, fri, pre, kind) {
  if (S.lang === 'bn') {
    if (p === 'sunrise') return pre ? 'সূর্যোদয় হতে ' + n(pre) + ' মিনিট বাকি' : 'সূর্যোদয় হয়েছে';
    var nm = (p === 'dhuhr' && fri) ? 'জুমার' : PN_OF[p];
    if (kind === 'start') return nm + ' ওয়াক্ত শুরু হয়েছে';
    return pre ? nm + ' আজান হতে ' + n(pre) + ' মিনিট বাকি' : nm + ' আজান';
  }
  var e = pname(p, fri);
  if (p === 'sunrise') return pre ? 'Sunrise in ' + pre + ' minutes' : 'Sunrise';
  if (kind === 'start') return e + ' time has started';
  return pre ? e + ' adhan in ' + pre + ' minutes' : 'Adhan: ' + e;
}
function doSchedule() {
  if (!AP) return;
  var L = loc(), now = Date.now(), t0 = nowYMD(), alarms = [], i;
  for (i = 0; i < 21; i++) {
    var o = addDays(t0, i), tm = timesOf(o), fri = dow(o) === 5, k = o.y * 10000 + o.m * 100 + o.d;
    ORDER.forEach(function (p) {
      var mode = S.modes[p];
      if (mode === 'off' || !tm[p]) return;
      var five = p !== 'sunrise';
      var at = five ? adhanOf(p, tm, o) : tm[p];
      if (!at) return;
      if (!five) mode = 'notify';
      var txt = fmtT(at) + ' - ' + L.name;
      if (at > now) alarms.push({ id: p + '-' + k, t: at, prayer: p, mode: mode, title: alarmTitle(p, fri, 0, 'adhan'), text: txt });
      if (S.pre > 0 && five && at - S.pre * 60000 > now)
        alarms.push({ id: 'pre-' + p + '-' + k, t: at - S.pre * 60000, prayer: p, mode: 'notify', title: alarmTitle(p, fri, S.pre, 'adhan'), text: txt });
      if (S.startNotify && five && tm[p] > now && tm[p] < at - 60000)
        alarms.push({ id: 'st-' + p + '-' + k, t: tm[p], prayer: p, mode: 'notify', title: alarmTitle(p, fri, 0, 'start'), text: fmtT(tm[p]) + ' - ' + L.name });
    });
  }
  try { AP.schedule({ alarms: alarms }).catch(function () { }); } catch (e) { }
}
function refreshStatus() {
  if (!AP) return;
  try { AP.status().then(function (r) { NS = r; if (!ovName) render(); }).catch(function () { }); } catch (e) { }
}

/* ---------- fasting / helpers for days ---------- */
function fastInfo(o, h) {
  var wd = dow(o);
  if ((h.m === 10 && h.d === 1) || (h.m === 12 && h.d >= 10 && h.d <= 13)) return 'no';
  if (h.m === 9) return 'ramadan';
  if (wd === 1 || wd === 4 || (h.d >= 13 && h.d <= 15) || (h.m === 1 && (h.d === 9 || h.d === 10)) || (h.m === 12 && h.d === 9)) return 'sunnah';
  return '';
}
function dayTags(o) {
  var h = hij(o), out = '', ev = EV[h.m + '-' + h.d], f = fastInfo(o, h);
  if (ev) out += '<span class="tag ev">' + L2(ev) + '</span>';
  if (dow(o) === 5) out += '<span class="tag">' + tr('জুমার দিন', "Jumu'ah day") + '</span>';
  if (f === 'ramadan') out += '<span class="tag">' + tr('রমজানের রোজা (ফরজ)', 'Ramadan fast (obligatory)') + '</span>';
  if (f === 'sunnah') out += '<span class="tag">' + tr('নফল রোজা রাখা উত্তম', 'Recommended to fast') + '</span>';
  if (f === 'no') out += '<span class="tag no">' + tr('রোজা রাখা নিষেধ', 'Fasting not allowed') + '</span>';
  return out;
}

/* ---------- HOME ---------- */
function permBanner() {
  if (!AP || !NS || (NS.notif && NS.exact && NS.battery)) return '';
  function line(ok, bn, en, act) {
    return '<div class="pm"><span>' + (ok ? '<span class="ok">✓</span> ' : '') + tr(bn, en) + '</span>' +
      (ok ? '' : '<button class="btn sm" data-act="' + act + '">' + tr('দিন', 'Allow') + '</button>') + '</div>';
  }
  return '<div class="banner"><b>' + tr('সময়মতো আজান বাজতে এই অনুমতিগুলো দিন', 'Allow these so the adhan plays on time') + '</b>' +
    line(NS.notif, 'নোটিফিকেশন', 'Notifications', 'p-notif') +
    line(NS.exact, 'সঠিক সময়ের অ্যালার্ম', 'Exact alarms', 'p-exact') +
    line(NS.battery, 'ব্যাটারি সীমাবদ্ধতা বন্ধ', 'Unrestricted battery', 'p-batt') + '</div>';
}
function modeIcon(m) { return IC[m]; }
function locBanner() {
  if (store.get('nn_locasked', false) || S.loc.mode === 'gps') return '';
  return '<div class="banner" style="border-color:var(--gold);background:rgba(233,196,106,.10)"><b>' + tr('সঠিক সময়ের জন্য লোকেশন ঠিক করুন', 'Set your location for accurate times') + '</b>' +
    '<div class="muted sm" style="margin-bottom:8px">' + tr('এখন ' + loc().name + ' ধরে সময় দেখানো হচ্ছে।', 'Showing times for ' + loc().name + '.') + '</div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" data-act="gps">GPS</button><button class="btn sm alt" data-act="tabmore">' + tr('জেলা বাছুন', 'Choose district') + '</button><button class="btn sm alt" data-act="locskip">' + tr('এটাই থাক', 'Keep this') + '</button></div></div>';
}
function fmtTP(ms) {
  if (ms == null) return '--';
  var t = new Date(ms + loc().tz * 3600000), h = t.getUTCHours(), m = t.getUTCMinutes(), h12 = h % 12 || 12;
  return S.lang === 'bn' ? n(h12) + ':' + n(pad(m)) + '<small>' + period(h) + '</small>' : h12 + ':' + pad(m) + '<small>' + (h < 12 ? 'AM' : 'PM') + '</small>';
}
function renderHome() {
  var info = nextInfo(), tm = info.today, t0 = info.t0, fri = dow(t0) === 5, L = loc();
  var h = hij(t0), cur = currentRow(tm), key0 = key(t0), done = PRAYED[key0] || [];
  var nx = info.next, pct = Math.max(0, Math.min(100, (Date.now() - info.prev.t) / Math.max(1, nx.t - info.prev.t) * 100));
  var hdr = '<div class="row hdr"><span class="chk none"></span><div class="nm"></div><div class="tm">' + tr('ওয়াক্ত শুরু', 'Starts') + '</div><div class="tm">' + tr('আজান', 'Adhan') + '</div><span class="bell"></span></div>';
  var rows = ORDER.map(function (p) {
    var five = FIVE.indexOf(p), t = tm[p], ad = five < 0 ? null : adhanOf(p, tm, t0);
    var past = (ad || t) && (ad || t) < Date.now() && p !== cur;
    var m = S.modes[p];
    return '<div class="row' + (p === cur ? ' now' : '') + (past ? ' past' : '') + '">' +
      '<button class="chk' + (five < 0 ? ' none' : '') + (done[five] ? ' on' : '') + '" data-act="tick" data-p="' + p + '" aria-label="done">' + IC.check + '</button>' +
      '<div class="nm">' + pname(p, fri) + '</div><div class="tm">' + fmtTP(t) + '</div><div class="tm">' + (ad ? fmtTP(ad) : '<span class="muted">-</span>') + '</div>' +
      '<button class="bell ' + m + '" data-act="mode" data-p="' + p + '" aria-label="alert">' + modeIcon(m) + '</button></div>';
  }).join('');
  var fb = forbidden(tm), nowMs = Date.now(), act = null;
  fb.forEach(function (f) { if (nowMs >= f.a && nowMs < f.b) act = f; });
  var fchip = act ? '<div class="forb">' + tr('এখন নিষিদ্ধ সময়, শেষ হবে ', 'Prohibited time now, ends ') + fmtT(act.b) + '</div>' : '';
  var fcard = '<div class="card"><b>' + tr('নিষিদ্ধ সময়', 'Prohibited prayer times') + '</b>' + fb.map(function (f) {
    return '<div class="qz"><span>' + f.name + '</span><span class="num">' + fmtT(f.a) + ' - ' + fmtT(f.b) + '</span></div>';
  }).join('') + '<div class="muted sm" style="margin-top:6px">' + tr('প্রচলিত হানাফি হিসাব। মিনিট বদলাতে ‘আরও’ পেজে যান, বিস্তারিত আলেমের কাছে জেনে নিন।', 'Common Hanafi calculation. Adjust the minutes in More and ask a scholar for details.') + '</div></div>';
  // tahajjud = start of last third of the night
  var nxt = timesOf(addDays(t0, 1)), tj = (tm.maghrib && nxt.fajr) ? tm.maghrib + (nxt.fajr - tm.maghrib) * 2 / 3 : null;
  var r = NC.ramadan(t0.y, t0.m, t0.d, S.hijriOffset), rc;
  if (r.inRamadan) rc = '<div class="big">' + n(r.day) + '</div><div><b>' + tr('রমজানের রোজা চলছে', 'Ramadan is on') + '</b><div class="muted sm">' + tr('সেহরির শেষ ' + fmtT(tm.fajr) + ', ইফতার ' + fmtT(tm.maghrib), 'Sehri ends ' + fmtT(tm.fajr) + ', Iftar ' + fmtT(tm.maghrib)) + '</div></div>';
  else if (r.days > 0) {
    var rd = r.date, rg = rd.getUTCDate() + ' ' + GM[rd.getUTCMonth()][S.lang === 'bn' ? 0 : 1] + ' ' + rd.getUTCFullYear();
    rc = '<div class="big">' + n(r.days) + '</div><div><b>' + tr('দিন পর রমজান শুরু', 'days until Ramadan') + '</b><div class="muted sm">' + tr('আনুমানিক ', 'About ') + n(rg) + '</div></div>';
  } else rc = '';
  return '<div class="top"><div><div class="loc">' + IC.pin + L.name + '</div>' +
    '<div class="dt">' + n(t0.d) + ' ' + L2(GM[t0.m - 1]) + ' ' + n(t0.y) + '</div><div class="hj">' + hjStr(h) + '</div></div>' +
    '<div class="muted sm" style="text-align:right">' + L2(WDF[dow(t0)]) + '</div></div>' +
    '<div class="card clockrow"><span class="muted">' + tr('এখন সময়', 'Current time') + '</span><b class="num" id="clk">' + clockStr() + '</b></div>' +
    '<div class="hero"><div class="lb">' + tr('পরবর্তী আজান', 'Next adhan') + '</div>' +
    '<div class="pn">' + pname(nx.p, new Date(nx.t + L.tz * 3600000).getUTCDay() === 5) + '</div>' +
    '<div class="pt">' + tr('আজান ', 'Adhan ') + fmtT(nx.t) + '</div>' +
    '<div class="hs">' + tr('ওয়াক্ত শুরু ', 'Waqt starts ') + fmtT(nx.s) + '</div>' +
    '<div class="cd" id="cd">' + fmtCD(nx.t - Date.now()) + '</div>' +
    '<div class="cl">' + tr('আজান হতে বাকি', 'until the adhan') + '</div><div class="bar"><i id="pg" style="width:' + pct + '%"></i></div></div>' +
    fchip + locBanner() + permBanner() + '<div class="card rows">' + hdr + rows + '</div>' + fcard +
    '<div class="card two"><div class="kv"><div class="k">' + tr('সেহরি শেষ', 'Sehri ends') + '</div><div class="v">' + fmtT(tm.fajr) + '</div></div>' +
    '<div class="kv"><div class="k">' + tr('ইফতার', 'Iftar') + '</div><div class="v">' + fmtT(tm.maghrib) + '</div></div>' +
    '<div class="kv"><div class="k">' + tr('তাহাজ্জুদ শুরু', 'Tahajjud starts') + '</div><div class="v">' + fmtT(tj) + '</div></div>' +
    '<div class="kv"><div class="k">' + tr('ফজর শেষ', 'Fajr ends') + '</div><div class="v">' + fmtT(tm.sunrise) + '</div></div></div>' +
    (rc ? '<div class="card ram">' + rc + '</div>' : '') +
    '<div class="muted sm" style="text-align:center;margin-top:4px">' + tr('আইকনে চাপ দিয়ে আজান / নোটিফিকেশন / বন্ধ বদলান', 'Tap the bell to switch adhan / notification / off') + '</div>';
}

/* ---------- CALENDAR ---------- */
function renderCal() {
  var first = new Date(Date.UTC(calY, calM - 1, 1)), lead = first.getUTCDay(), dim = new Date(Date.UTC(calY, calM, 0)).getUTCDate();
  var t0 = nowYMD(), cells = '', i;
  var h1 = hij({ y: calY, m: calM, d: 1 }), h2 = hij({ y: calY, m: calM, d: dim });
  var hr = h1.m === h2.m ? L2(HM[h1.m - 1]) + ' ' + n(h1.y) : L2(HM[h1.m - 1]) + ' - ' + L2(HM[h2.m - 1]) + ' ' + n(h2.y);
  for (i = 0; i < 7; i++) cells += '<div class="wd' + (i === 5 ? ' fr' : '') + '">' + L2(WD[i]) + '</div>';
  for (i = 0; i < lead; i++) cells += '<div class="cell empty"></div>';
  for (i = 1; i <= dim; i++) {
    var o = { y: calY, m: calM, d: i }, h = hij(o), cls = 'cell';
    if (o.y === t0.y && o.m === t0.m && o.d === t0.d) cls += ' today';
    if (o.y === sel.y && o.m === sel.m && o.d === sel.d) cls += ' sel';
    if (dow(o) === 5) cls += ' fr';
    if (EV[h.m + '-' + h.d]) cls += ' ev';
    cells += '<button class="' + cls + '" data-act="day" data-d="' + i + '"><span class="g">' + n(i) + '</span><span class="h">' + n(h.d) + '</span></button>';
  }
  var hs = hij(sel), tm = timesOf(sel), fri = dow(sel) === 5;
  var rowsT = '<tr class="muted sm"><td></td><td>' + tr('ওয়াক্ত শুরু', 'Starts') + '</td><td>' + tr('আজান', 'Adhan') + '</td></tr>' + ORDER.map(function (p) {
    var ad = FIVE.indexOf(p) < 0 ? null : adhanOf(p, tm, sel);
    return '<tr><td>' + pname(p, fri) + '</td><td>' + fmtT(tm[p]) + '</td><td>' + (ad ? fmtT(ad) : '-') + '</td></tr>';
  }).join('');
  var r = NC.ramadan(t0.y, t0.m, t0.d, S.hijriOffset);
  var rtxt = r.inRamadan ? tr('রমজানের ' + n(r.day) + ' তম দিন', 'Ramadan day ' + r.day) : (r.days > 0 ? tr(n(r.days) + ' দিন পর রমজান', r.days + ' days to Ramadan') : '');
  return '<div class="cal-h"><button data-act="cprev">' + IC.left + '</button><div class="t"><b>' + L2(GM[calM - 1]) + ' ' + n(calY) + '</b><div class="muted sm">' + hr + '</div></div><button data-act="cnext">' + IC.right + '</button></div>' +
    '<div class="grid">' + cells + '</div>' +
    '<div class="card" style="margin-top:12px"><b>' + n(sel.d) + ' ' + L2(GM[sel.m - 1]) + ' ' + n(sel.y) + ', ' + L2(WDF[dow(sel)]) + '</b>' +
    '<div style="color:var(--gold)">' + hjStr(hs) + '</div><div>' + dayTags(sel) + '</div>' +
    '<table class="tbl">' + rowsT + '</table></div>' +
    (rtxt ? '<div class="card" style="text-align:center"><b>' + rtxt + '</b></div>' : '') +
    '<div class="muted sm" style="text-align:center">' + tr('হিজরি তারিখ চাঁদ দেখার ওপর নির্ভর করে। দরকারে ‘আরও’ থেকে ১ দিন কমবেশি করুন।', 'Hijri dates depend on moon sighting. Adjust by a day in More if needed.') + '</div>' +
    '<div style="text-align:center;margin-top:8px"><button class="btn alt sm" data-act="ctoday">' + tr('আজকে যান', 'Go to today') + '</button></div>';
}

/* ---------- TRACKER ---------- */
function streak() {
  var o = nowYMD(), c = 0, i;
  for (i = 0; i < 400; i++) {
    var a = PRAYED[key(addDays(o, -i))] || [], k = a.filter(Boolean).length;
    if (k >= 5) c++; else if (i === 0) continue; else break;
  }
  return c;
}
/* ---------- FASTING: farz / nafl / qaza, Ramadan range, optional period tracking ---------- */
var FS = store.get('nn_fs', null);
if (!FS) {
  FS = { days: {}, ram: {}, qazaPrev: 0, period: [], periodOn: false };
  for (var ofk in FAST) if (FAST[ofk]) FS.days[ofk] = 'nafl';     // older single ticks become nafl
  store.set('nn_fs', FS);
}
FS.days = FS.days || {}; FS.ram = FS.ram || {}; FS.period = FS.period || [];
var fm = { y: today.y, m: today.m };
function saveFS() { store.set('nn_fs', FS); }
function pk(k) { var p = k.split('-'); return { y: +p[0], m: +p[1], d: +p[2] }; }
function dayDiff(a, b) { return Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 86400000); }
function fastForbidden(o) { var h = hij(o); return (h.m === 10 && h.d === 1) || (h.m === 12 && h.d >= 10 && h.d <= 13); }
function ramList() {
  var out = [], hy;
  for (hy in FS.ram) out.push({ hy: hy, s: FS.ram[hy].start, e: FS.ram[hy].end || '' });
  out.sort(function (a, b) { return a.s < b.s ? -1 : 1; });
  return out;
}
function ramEnd(r) {
  if (r.e) return r.e;
  var s = pk(r.s), lim = 29, i;
  for (i = 20; i <= 30; i++) { var h = hij(addDays(s, i)); if (h.m === 10 && h.d === 1) { lim = i - 1; break; } }
  return key(addDays(s, Math.min(lim, 29)));
}
function ramOf(k) { var L = ramList(), i; for (i = 0; i < L.length; i++) if (k >= L[i].s && k <= ramEnd(L[i])) return L[i]; return null; }
function inPeriod(k) {
  if (!FS.periodOn) return false;
  var i, t = key(nowYMD());
  for (i = 0; i < FS.period.length; i++) { var p = FS.period[i], e = p.e || t; if (k >= p.s && k <= e) return true; }
  return false;
}
function fastKind(k) {
  var r = ramOf(k), t = key(nowYMD()), v = FS.days[k];
  if (r) { if (k > t) return 'farzf'; if (inPeriod(k)) return 'period'; if (v === 'miss') return 'miss'; return 'farz'; }
  if (inPeriod(k)) return 'period';
  return v === 'nafl' || v === 'qaza' ? v : '';
}
function ramStats(r) {
  var t = key(nowYMD()), end = ramEnd(r), last = end < t ? end : t, s = pk(r.s), cnt = Math.max(0, dayDiff(s, pk(last)) + 1), fasted = 0, missed = 0, broken = [], i;
  for (i = 0; i < cnt; i++) {
    var k = key(addDays(s, i));
    if (inPeriod(k)) { missed++; broken.push(i + 1); }
    else if (FS.days[k] === 'miss') missed++;
    else fasted++;
  }
  return { fasted: fasted, missed: missed, days: cnt, total: dayDiff(s, pk(end)) + 1, broken: broken, ended: end < t || (!!r.e && r.e <= t) };
}
function qazaOwed() { var t = FS.qazaPrev || 0; ramList().forEach(function (r) { t += ramStats(r).missed; }); return t; }
function qazaDone() { var c = 0, k; for (k in FS.days) if (FS.days[k] === 'qaza') c++; return c; }
function qazaLeft() { return Math.max(0, qazaOwed() - qazaDone()); }
function ord(x) {
  if (S.lang === 'bn') return n(x) + (x === 1 || x === 5 || (x >= 7 && x <= 10) ? 'ম' : (x === 2 || x === 3 ? 'য়' : (x === 4 ? 'র্থ' : (x === 6 ? 'ষ্ঠ' : 'তম'))));
  var sfx = ['th', 'st', 'nd', 'rd'], v = x % 100; return x + (sfx[(v - 20) % 10] || sfx[v] || sfx[0]);
}
function groups(a) {
  var out = [], i, s = null, p = null;
  for (i = 0; i < a.length; i++) { if (s === null) { s = p = a[i]; } else if (a[i] === p + 1) { p = a[i]; } else { out.push([s, p]); s = p = a[i]; } }
  if (s !== null) out.push([s, p]);
  return out;
}
function brokenText(g) {
  var c = g[1] - g[0] + 1;
  return g[0] === g[1] ? tr('রমজানের ' + ord(g[0]) + ' রোজা ভাঙা (১টি)', 'Fast ' + ord(g[0]) + ' broken (1)')
    : tr('রমজানের ' + ord(g[0]) + ' থেকে ' + ord(g[1]) + ' রোজা ভাঙা (' + n(c) + 'টি)', 'Fasts ' + ord(g[0]) + ' to ' + ord(g[1]) + ' broken (' + c + ')');
}
function fastCal() {
  var t0 = nowYMD(), first = new Date(Date.UTC(fm.y, fm.m - 1, 1)), lead = first.getUTCDay(), dim = new Date(Date.UTC(fm.y, fm.m, 0)).getUTCDate(), cells = '', i;
  for (i = 0; i < 7; i++) cells += '<div class="wd' + (i === 5 ? ' fr' : '') + '">' + L2(WD[i]) + '</div>';
  for (i = 0; i < lead; i++) cells += '<div class="fc empty"></div>';
  for (i = 1; i <= dim; i++) {
    var o = { y: fm.y, m: fm.m, d: i }, k = key(o), st = fastKind(k), cls = 'fc' + (st ? ' st-' + st : '');
    if (k === key(t0)) cls += ' today';
    if (fastForbidden(o)) cls += ' no';
    cells += '<button class="' + cls + '" data-act="fday" data-k="' + k + '"><span class="g">' + n(i) + '</span><span class="h">' + n(hij(o).d) + '</span></button>';
  }
  var legend = '<div class="leg"><span><i style="background:var(--ok)"></i>' + tr('ফরজ', 'Farz') + '</span><span><i style="background:var(--gold)"></i>' + tr('নফল', 'Nafl') + '</span><span><i style="background:#5BB6E8"></i>' + tr('কাজা', 'Qaza') + '</span><span><i style="border:2px solid var(--warn)"></i>' + tr('বাদ', 'Missed') + '</span>' + (FS.periodOn ? '<span><i style="background:#E58AA8"></i>' + tr('মাসিক', 'Period') + '</span>' : '') + '</div>';
  return '<div class="cal-h"><button data-act="fprev">' + IC.left + '</button><div class="t"><b>' + L2(GM[fm.m - 1]) + ' ' + n(fm.y) + '</b></div><button data-act="fnext">' + IC.right + '</button></div><div class="grid">' + cells + '</div>' + legend +
    '<div class="muted sm" style="margin-top:6px">' + tr('কোনো দিনে চাপ দিয়ে ফরজ, নফল বা কাজা বেছে নিন।', 'Tap a day to choose farz, nafl or qaza.') + '</div>';
}
function periodCard() {
  if (!FS.periodOn) return '<div class="card"><div class="qz"><span>' + tr('মাসিক ট্র্যাকিং (ঐচ্ছিক, মেয়েদের জন্য)', 'Period tracking (optional)') + '</span><button class="sw" data-act="ptoggle"></button></div><div class="muted sm">' + tr('চালু করলে মাসিকের দিনগুলো চিহ্নিত করা যাবে এবং রমজানের কোন রোজা থেকে কোন রোজা পর্যন্ত ভাঙা পড়েছে বোঝা যাবে। তথ্য শুধু এই ফোনেই থাকে।', 'Turn on to mark period days and see exactly which Ramadan fasts were broken. The data stays on this phone only.') + '</div></div>';
  var open = FS.period.filter(function (p) { return !p.e; })[0];
  var rows = FS.period.slice().reverse().slice(0, 6).map(function (p) {
    var s = pk(p.s), e = p.e ? pk(p.e) : null;
    return '<div class="qz"><span>' + n(s.d) + ' ' + L2(GM[s.m - 1]) + tr(' থেকে ', ' to ') + (e ? n(e.d) + ' ' + L2(GM[e.m - 1]) : tr('চলছে', 'ongoing')) + '</span></div>';
  }).join('');
  return '<div class="card"><div class="qz"><b>' + tr('মাসিক ট্র্যাকিং', 'Period tracking') + '</b><button class="sw on" data-act="ptoggle"></button></div>' + rows +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">' + (open ? '<button class="btn sm" data-act="pnowend">' + tr('মাসিক শেষ (আজ)', 'Period ended (today)') + '</button>' : '<button class="btn sm" data-act="pnowstart">' + tr('মাসিক শুরু (আজ)', 'Period started (today)') + '</button>') +
    '<button class="btn sm alt" data-act="pclear">' + tr('মাসিকের তথ্য মুছুন', 'Delete period data') + '</button></div>' +
    '<div class="muted sm" style="margin-top:6px">' + tr('অন্য দিনের জন্য ক্যালেন্ডারে সেই দিনে চাপ দিন।', 'For other dates, tap the day on the calendar.') + '</div></div>';
}
function fastSummary() {
  var out = '', L = ramList(), cur = L.length ? L[L.length - 1] : null, t0 = nowYMD();
  if (cur) {
    var st = ramStats(cur), sd = pk(cur.s);
    out += '<div class="card"><b>' + tr('রমজান ', 'Ramadan ') + n(cur.hy) + '</b>' +
      '<div class="stat"><div><b>' + n(st.fasted) + '</b><small>' + tr('রোজা রাখা', 'Fasted') + '</small></div><div><b>' + n(st.missed) + '</b><small>' + tr('বাদ / ভাঙা', 'Missed / broken') + '</small></div><div><b>' + n(st.days) + '/' + n(st.total) + '</b><small>' + tr('আজ পর্যন্ত দিন', 'Days so far') + '</small></div></div>' +
      '<div class="muted sm" style="margin:8px 0 4px">' + tr('শুরু: ', 'Started: ') + n(sd.d) + ' ' + L2(GM[sd.m - 1]) + ' ' + n(sd.y) + tr('। যেদিন রাখেননি সেদিন ক্যালেন্ডারে চাপ দিয়ে ‘রাখিনি’ বেছে নিন।', '. On a day you did not fast, tap it and choose Did not fast.') + '</div>';
    groups(st.broken).forEach(function (g) { out += '<span class="tag no">' + brokenText(g) + '</span>'; });
    if (!st.ended) out += '<div style="margin-top:10px"><button class="btn alt sm" data-act="ramend">' + tr('আজ রমজানের শেষ দিন', 'Today is the last day of Ramadan') + '</button></div>';
    out += '</div>';
  } else {
    out += '<div class="card muted">' + tr('রমজানের প্রথম রোজার দিনে ক্যালেন্ডারে চাপ দিয়ে ‘ফরজ রোজা’ বেছে নিন। এরপর প্রতিদিন নিজে গোনা হবে, রোজ টিক দিতে হবে না।', 'On the first day of Ramadan tap it on the calendar and choose Farz fast. After that the days are counted automatically.') + '</div>';
  }
  var owed = qazaOwed(), done = qazaDone(), nm = 0, nt = 0, kk;
  out += '<div class="card"><div class="qz"><b>' + tr('কাজা রোজা বাকি', 'Qaza fasts left') + '</b><b style="font-size:24px;color:var(--gold)">' + n(qazaLeft()) + '</b></div>' +
    '<div class="muted sm">' + tr('মোট ' + n(owed) + 'টি, আদায় ' + n(done) + 'টি', 'Owed ' + owed + ', made up ' + done) + '</div>' +
    '<div class="qz"><span>' + tr('আগের কাজা বাকি (হাতে যোগ)', 'Earlier qaza owed (add by hand)') + '</span>' + stepper('qprev', 'x', FS.qazaPrev || 0, '', true) + '</div></div>';
  for (kk in FS.days) if (FS.days[kk] === 'nafl') { nt++; var o2 = pk(kk); if (o2.y === t0.y && o2.m === t0.m) nm++; }
  out += '<div class="card"><div class="stat"><div><b>' + n(nm) + '</b><small>' + tr('নফল রোজা, এই মাসে', 'Nafl this month') + '</small></div><div><b>' + n(nt) + '</b><small>' + tr('নফল রোজা, মোট', 'Nafl in total') + '</small></div></div></div>';
  return out + periodCard();
}
function fastSheet(k) {
  var o = pk(k), t = key(nowYMD()), v = FS.days[k] || '', r = ramOf(k), kind = fastKind(k);
  var head = '<div class="sh"><b class="sht">' + n(o.d) + ' ' + L2(GM[o.m - 1]) + ' ' + n(o.y) + '</b><div style="color:var(--gold);margin-bottom:10px">' + hjStr(hij(o)) + '</div>';
  var close = '<button class="btn alt wide" data-act="shclose">' + tr('বন্ধ করুন', 'Close') + '</button></div>';
  if (k > t) return head + '<div class="muted" style="margin-bottom:10px">' + tr('ভবিষ্যতের দিনে চিহ্ন দেওয়া যায় না।', 'You cannot mark a future day.') + '</div>' + close;
  if (fastForbidden(o)) return head + '<div class="muted" style="margin-bottom:10px">' + tr('এই দিন রোজা রাখা নিষেধ।', 'Fasting is not allowed on this day.') + '</div>' + close;
  function b(val, label, on) { return '<button class="opt' + (on ? ' on' : '') + '" data-act="fset" data-k="' + k + '" data-v="' + val + '">' + label + '</button>'; }
  var s = head + b('farz', tr('ফরজ রোজা (রমজান)', 'Farz fast (Ramadan)'), kind === 'farz') + b('nafl', tr('নফল রোজা', 'Nafl fast'), kind === 'nafl') + b('qaza', tr('কাজা রোজা', 'Qaza fast'), kind === 'qaza');
  if (r) {
    s += b('miss', tr('রাখিনি (কাজা বাকি থাকবে)', 'Did not fast (qaza owed)'), kind === 'miss');
    s += b('ramend', tr('এই দিন রমজানের শেষ দিন', 'This is the last day of Ramadan'), false);
    if (k === r.s) s += b('ramdel', tr('রমজানের শুরু মুছুন', 'Remove the Ramadan start'), false);
  }
  if (v === 'nafl' || v === 'qaza' || v === 'miss') s += b('clear', tr('চিহ্ন মুছুন', 'Clear mark'), false);
  if (FS.periodOn) {
    var open = FS.period.filter(function (p) { return !p.e; })[0];
    s += b('pstart', tr('মাসিক শুরু এই দিন', 'Period starts this day'), false);
    if (open) s += b('pend', tr('মাসিক শেষ এই দিন', 'Period ends this day'), false);
    if (inPeriod(k)) s += b('pdel', tr('এই মাসিক মুছুন', 'Delete this period'), false);
  }
  return s + close;
}
function askQaza(k) {
  showSheet('<div class="sh"><b class="sht">' + tr('কাজা রোজা', 'Qaza fast') + '</b><p>' + tr('এই বছরের আপনার কাজা রোজা সম্পূর্ণ হয়েছে। আপনি কি আবার কাজা করতে চান?', 'Your qaza fasts for this year are complete. Do you want to record another qaza fast?') + '</p><div class="shb"><button class="btn" data-act="qyes" data-k="' + k + '">' + tr('হ্যাঁ', 'Yes') + '</button><button class="btn alt" data-act="qno" data-k="' + k + '">' + tr('না', 'No') + '</button></div></div>');
}
function applyFast(k, v) {
  var o = pk(k), r = ramOf(k), t = key(nowYMD());
  if (k > t || fastForbidden(o)) { hideSheet(); return; }
  if (v === 'farz') {
    if (r) { delete FS.days[k]; }
    else {
      var hy = hij(o).y, ex = FS.ram[hy];
      if (!ex) FS.ram[hy] = { start: k, end: '' };
      else if (k < ex.start) ex.start = k;
      else { toast(tr('রমজানের সময় শেষ হয়ে গেছে।', 'Ramadan has already ended.')); return; }
      delete FS.days[k];
    }
  } else if (v === 'nafl' || v === 'qaza') {
    if (r) { toast(tr('রমজানের দিনে নফল বা কাজা হয় না।', 'Nafl or qaza cannot be on a Ramadan day.')); return; }
    if (v === 'qaza' && FS.days[k] !== 'qaza' && qazaLeft() <= 0) { askQaza(k); return; }
    FS.days[k] = v;
  } else if (v === 'miss') { if (!r) return; FS.days[k] = 'miss'; }
  else if (v === 'clear') { delete FS.days[k]; }
  else if (v === 'ramend') { if (r) FS.ram[r.hy].end = k; }
  else if (v === 'ramdel') { if (r) delete FS.ram[r.hy]; }
  else if (v === 'pstart') {
    if (FS.period.some(function (p) { return !p.e; })) { toast(tr('আগের মাসিক এখনো শেষ করা হয়নি।', 'The previous period is not ended yet.')); return; }
    FS.period.push({ s: k, e: '' });
  } else if (v === 'pend') {
    var open = FS.period.filter(function (p) { return !p.e; })[0];
    if (!open || k < open.s) { toast(tr('শেষের দিন শুরুর পরে হতে হবে।', 'The end must be after the start.')); return; }
    open.e = k;
  } else if (v === 'pdel') {
    FS.period = FS.period.filter(function (p) { return !(k >= p.s && k <= (p.e || t)); });
  }
  saveFS(); hideSheet(); render();
}

function renderTrack() {
  var t0 = nowYMD(), bars = '', total = 0, i, a;
  for (i = 6; i >= 0; i--) {
    var o = addDays(t0, -i); a = (PRAYED[key(o)] || []).filter(Boolean).length; total += a;
    bars += '<div><i class="' + (a >= 5 ? 'f' : (a > 0 ? 'p' : '')) + '" style="height:' + Math.max(5, a * 20) + '%"></i><span>' + L2(WD[dow(o)]) + '</span></div>';
  }
  var tk = (PRAYED[key(t0)] || []).filter(Boolean).length;
  var qz = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha', 'witr'], qt = 0;
  var qrows = qz.map(function (p) {
    qt += QAZA[p] || 0;
    return '<div class="qz"><span>' + (p === 'witr' ? tr('বিতর', 'Witr') : L2(PN[p])) + '</span><span class="step"><button data-act="qm" data-p="' + p + '">−</button><span>' + n(QAZA[p] || 0) + '</span><button data-act="qp" data-p="' + p + '">+</button></span></div>';
  }).join('');
  return '<h2 style="margin-top:4px">' + tr('নামাজ (গত ৭ দিন)', 'Prayers (last 7 days)') + '</h2><div class="card"><div class="week">' + bars + '</div>' +
    '<div class="stat"><div><b>' + n(tk) + '/' + n(5) + '</b><small>' + tr('আজ', 'Today') + '</small></div><div><b>' + n(Math.round(total / 35 * 100)) + '%</b><small>' + tr('এই সপ্তাহ', 'This week') + '</small></div><div><b>' + n(streak()) + '</b><small>' + tr('টানা দিন', 'Day streak') + '</small></div></div>' +
    '<div class="muted sm" style="margin-top:8px">' + tr('নামাজ পড়ে হোম পেজে টিক দিন।', 'Tick prayers on the Home screen.') + '</div></div>' +
    '<h2>' + tr('রোজা', 'Fasting') + '</h2><div class="card">' + fastCal() + '</div>' + fastSummary() +
    '<h2>' + tr('কাজা নামাজ', 'Qaza prayers') + '</h2><div class="card">' + qrows +
    '<div class="qz"><b>' + tr('মোট বাকি', 'Total remaining') + '</b><b>' + n(qt) + '</b></div></div>';
}

/* ---------- bottom sheet + in-app update ---------- */
function showSheet(html) { var s = document.getElementById('sheet'); s.innerHTML = html; s.hidden = false; }
function sheetOpen() { var s = document.getElementById('sheet'); return !!s && !s.hidden; }
var updTimer = null, upd = null, LOCAL = { vc: 0, vn: VERSION };
var REPO = 'mehedi059/noor-namaz', UPDATE_URL = 'https://github.com/' + REPO + '/releases/latest/download/version.json';
function stopUpdPoll() { if (updTimer) { clearInterval(updTimer); updTimer = null; } }
function hideSheet() { var s = document.getElementById('sheet'); s.hidden = true; s.innerHTML = ''; stopUpdPoll(); }
function loadAppInfo() {
  if (!AP || !AP.appInfo) return;
  AP.appInfo().then(function (a) { LOCAL = { vc: +a.versionCode || 0, vn: a.versionName || VERSION }; VERSION = LOCAL.vn; if (!ovName && !sheetOpen()) render(); }).catch(function () { });
}
function showUpdateSheet(jv) {
  upd = jv;
  var notes = jv.notes ? '<div class="muted sm" style="margin:6px 0">' + esc(jv.notes) + '</div>' : '';
  showSheet('<div class="sh"><b class="sht">' + tr('নতুন আপডেট এসেছে', 'A new update is available') + '</b><div class="muted">' + tr('নতুন ভার্সন ', 'New version ') + esc(jv.versionName || '') + tr(' (আপনার ভার্সন ', ' (yours ') + esc(LOCAL.vn) + ')</div>' + notes +
    '<div class="muted sm" style="margin:6px 0 12px">' + tr('আপডেট করলে আপনার সব তথ্য থেকে যাবে।', 'Your data is kept when you update.') + '</div>' +
    '<button class="opt gold" data-act="updgo">' + tr('আপডেট করুন', 'Update now') + '</button>' +
    '<div class="shb"><button class="btn alt" data-act="shclose">' + tr('পরে', 'Later') + '</button><button class="btn alt" data-act="updskip">' + tr('এই ভার্সন বাদ দিন', 'Skip this version') + '</button></div></div>');
}
function updSheet(r) {
  var pct = r.total > 0 ? Math.min(100, Math.round(r.done / r.total * 100)) : 0, mb = function (x) { return (x / 1048576).toFixed(1); }, body;
  if (r.state === 'downloading') body = '<div class="prog"><i style="width:' + pct + '%"></i></div><div class="muted sm num">' + n(mb(r.done)) + ' / ' + (r.total > 0 ? n(mb(r.total)) : '?') + ' MB (' + n(pct) + '%)</div>';
  else if (r.state === 'done') body = '<div style="margin:10px 0">' + tr('ডাউনলোড শেষ। এবার ইনস্টল করুন।', 'Download finished. Now install it.') + '</div><button class="opt gold" data-act="updinstall">' + tr('ইনস্টল করুন', 'Install') + '</button>';
  else if (r.state === 'error') body = '<div style="margin:10px 0;color:var(--warn)">' + tr('ডাউনলোড হয়নি: ', 'Download failed: ') + esc(r.error || '') + '</div><button class="opt" data-act="updgo">' + tr('আবার চেষ্টা করুন', 'Try again') + '</button>';
  else body = '<div class="muted" style="margin:10px 0">...</div>';
  showSheet('<div class="sh"><b class="sht">' + tr('আপডেট', 'Update') + '</b>' + body + '<div style="margin-top:8px"><button class="btn alt wide" data-act="shclose">' + tr('বন্ধ করুন', 'Close') + '</button></div></div>');
}
function startUpdDownload() {
  if (!AP || !upd) return;
  AP.downloadUpdate({ url: upd.apk, sha256: upd.sha256 || '' }).catch(function () { });
  updSheet({ state: 'downloading', done: 0, total: 0 });
  stopUpdPoll();
  updTimer = setInterval(function () {
    AP.updateState().then(function (r) { if (!sheetOpen()) { stopUpdPoll(); return; } updSheet(r); if (r.state !== 'downloading') stopUpdPoll(); }).catch(function () { });
  }, 400);
}
function checkUpdate(manual) {
  if (!AP || !AP.checkUpdate) { if (manual) toast(tr('এই সুবিধা শুধু অ্যাপে কাজ করে।', 'This works only inside the app.')); return; }
  AP.appInfo().then(function (a) {
    LOCAL = { vc: +a.versionCode || 0, vn: a.versionName || VERSION }; VERSION = LOCAL.vn;
    return AP.checkUpdate({ url: UPDATE_URL });
  }).then(function (r) {
    var jv = JSON.parse(r.text);
    if ((+jv.versionCode || 0) > LOCAL.vc) { if (manual || S.skipVer !== +jv.versionCode) showUpdateSheet(jv); }
    else if (manual) toast(tr('আপনি সর্বশেষ ভার্সনে আছেন।', 'You have the latest version.'));
  }).catch(function () { if (manual) toast(tr('আপডেটের খবর আনা যায়নি। ইন্টারনেট দেখুন।', 'Could not check for updates. Check your internet.')); });
}

/* ---------- BACKUP: Google Drive (automatic) + file ---------- */
var G_KEYS = ['gOn', 'gEmail', 'gLast', 'gTry', 'gHash', 'gReady', 'gErr', 'gPeriod'];   // this phone's own backup settings, never copied into a backup
var pendingRestore = null, pendingFile = null;
function stripG(sJson) { try { var o = JSON.parse(sJson); G_KEYS.forEach(function (k) { delete o[k]; }); return JSON.stringify(o); } catch (e) { return sJson; } }
function collectBackup() {
  var d = {}, i, k;
  try { for (i = 0; i < localStorage.length; i++) { k = localStorage.key(i); if (k && k.indexOf('nn_') === 0) d[k] = localStorage.getItem(k); } } catch (e) { }
  if (d.nn_s) d.nn_s = stripG(d.nn_s);
  var inc = !!S.gPeriod;
  if (d.nn_fs && !inc) { try { var f = JSON.parse(d.nn_fs); f.period = []; f.periodOn = false; d.nn_fs = JSON.stringify(f); } catch (e) { } }
  return { app: 'noor-namaz', format: 1, time: new Date().toISOString(), version: VERSION, periodIncluded: inc, data: d };
}
function bkHash(o) { var s = JSON.stringify(o.data), h = 5381, i; for (i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return String(h); }
function fmtDT(ms) { var d = new Date(ms); return n(d.getDate()) + ' ' + L2(GM[d.getMonth()]) + ' ' + n(d.getFullYear()) + ', ' + n(pad(d.getHours()) + ':' + pad(d.getMinutes())); }
function applyBackup(o) {
  if (!o || o.app !== 'noor-namaz' || !o.data) { toast(tr('এটা Noor Namaz-এর ব্যাকআপ ফাইল নয়।', 'This is not a Noor Namaz backup.')); return false; }
  var keep = {}, localFs = FS, k;
  G_KEYS.forEach(function (g) { keep[g] = S[g]; });
  try { for (k in o.data) if (k.indexOf('nn_') === 0 && typeof o.data[k] === 'string') localStorage.setItem(k, o.data[k]); } catch (e) { }
  try { var ns = JSON.parse(localStorage.getItem('nn_s') || '{}'); G_KEYS.forEach(function (g) { if (keep[g] !== undefined) ns[g] = keep[g]; }); localStorage.setItem('nn_s', JSON.stringify(ns)); } catch (e) { }
  if (!o.periodIncluded) { try { var nf = JSON.parse(localStorage.getItem('nn_fs') || '{}'); nf.period = localFs.period || []; nf.periodOn = !!localFs.periodOn; localStorage.setItem('nn_fs', JSON.stringify(nf)); } catch (e) { } }
  toast(tr('ব্যাকআপ ফিরিয়ে আনা হয়েছে', 'Backup restored'));
  setTimeout(function () { try { location.reload(); } catch (e) { } }, 400);
  return true;
}
function bkErr(e) {
  var m = String((e && (e.message || e.errorMessage)) || e || '');
  if (m.indexOf('cancel') >= 0) { toast(tr('সাইন ইন বাতিল হয়েছে।', 'Sign-in was cancelled.')); return; }
  if (m.indexOf('needs_consent') >= 0) { S.gReady = false; saveS(); toast(tr('আবার গুগল দিয়ে সাইন ইন করুন।', 'Please sign in with Google again.')); if (!ovName && !sheetOpen()) render(); return; }
  showSheet('<div class="sh"><b class="sht">' + tr('ব্যাকআপ হয়নি', 'Backup failed') + '</b><p class="sm" style="word-break:break-all;user-select:text;-webkit-user-select:text">' + esc(m) + '</p><p class="muted sm">' + tr('এই লেখার স্ক্রিনশট আমাকে দিন। সাধারণত Google Cloud-এ প্যাকেজ নাম বা SHA-1 না মিললে, অথবা নিজেকে টেস্ট ইউজার না দিলে এমন হয়।', 'Send me a screenshot of this text. It usually means the package name or SHA-1 in Google Cloud does not match, or you were not added as a test user.') + '</p><button class="btn alt wide" data-act="shclose">' + tr('বন্ধ করুন', 'Close') + '</button></div>');
}
function backupNow(manual) {
  if (!AP || !AP.driveBackup || !S.gOn) return;
  var bk = collectBackup(), h = bkHash(bk);
  S.gTry = Date.now(); saveS();
  AP.driveBackup({ email: S.gEmail || '', data: JSON.stringify(bk) }).then(function (r) {
    S.gLast = (r && r.time && Date.parse(r.time)) || Date.now(); S.gHash = h; S.gErr = ''; saveS();
    if (manual) toast(tr('ব্যাকআপ নেওয়া হয়েছে', 'Backup done'));
    if (!ovName && !sheetOpen() && tab === 'more') render();
  }).catch(function (e) { S.gErr = String((e && e.message) || e); saveS(); if (manual) bkErr(e); });
}
function autoBackup() {
  if (!AP || !S.gOn || !S.gReady) return;
  var h = bkHash(collectBackup()), now = Date.now();
  if (now - (S.gTry || 0) < 6 * 3600000) return;                               // at most every 6 hours
  if (h === S.gHash && now - (S.gLast || 0) < 7 * 86400000) return;           // unchanged: refresh once a week
  backupNow(false);
}
function askRestore(r, fromSignIn) {
  pendingRestore = r;
  showSheet('<div class="sh"><b class="sht">' + tr('ব্যাকআপ পাওয়া গেছে', 'A backup was found') + '</b><p>' + tr('শেষ ব্যাকআপ: ', 'Last backup: ') + fmtDT(Date.parse(r.modified) || Date.now()) + '</p><p class="muted sm">' + tr('ফিরিয়ে আনলে এই ফোনের এখনকার তথ্য বদলে যাবে।', 'Restoring replaces the data on this phone.') + '</p>' +
    '<button class="opt gold" data-act="grestoreyes">' + tr('ফিরিয়ে আনুন', 'Restore') + '</button>' +
    (fromSignIn ? '<button class="opt" data-act="gkeep">' + tr('এই ফোনের তথ্য রাখুন, নতুন ব্যাকআপ নিন', 'Keep this phone’s data and back it up') + '</button>' : '') +
    '<button class="btn alt wide" data-act="shclose">' + tr('পরে', 'Later') + '</button></div>');
}
function gSignIn() {
  if (!AP || !AP.googleSignIn) { toast(tr('এই সুবিধা শুধু অ্যাপে কাজ করে।', 'This works only inside the app.')); return; }
  AP.googleSignIn({ email: '' }).then(function (r) {
    S.gOn = true; S.gEmail = (r && r.email) || ''; S.gReady = false; saveS();
    return AP.driveRestore({ email: S.gEmail });
  }).then(function (r) {
    if (r && r.found) askRestore(r, true);
    else { S.gReady = true; saveS(); render(); backupNow(true); }
  }).catch(bkErr);
}
function gRestore() {
  if (!AP || !AP.driveRestore) return;
  AP.driveRestore({ email: S.gEmail || '' }).then(function (r) {
    if (r && r.found) askRestore(r, !S.gReady); else toast(tr('কোনো ব্যাকআপ পাওয়া যায়নি।', 'No backup was found.'));
  }).catch(bkErr);
}
function readBackupFile(el) {
  var f = el.files && el.files[0]; if (!f) return;
  var rd = new FileReader();
  rd.onload = function () {
    try { pendingFile = JSON.parse(rd.result); } catch (e) { toast(tr('ফাইলটা পড়া যায়নি।', 'Could not read the file.')); return; }
    if (!pendingFile || pendingFile.app !== 'noor-namaz') { toast(tr('এটা Noor Namaz-এর ব্যাকআপ ফাইল নয়।', 'This is not a Noor Namaz backup.')); return; }
    showSheet('<div class="sh"><b class="sht">' + tr('ফাইল থেকে ফিরিয়ে আনবেন?', 'Restore from this file?') + '</b><p>' + (pendingFile.time ? tr('ফাইলের তারিখ: ', 'File date: ') + fmtDT(Date.parse(pendingFile.time) || Date.now()) : '') + '</p><p class="muted sm">' + tr('এই ফোনের এখনকার তথ্য বদলে যাবে।', 'This replaces the data on this phone.') + '</p><div class="shb"><button class="btn" data-act="frestoreyes">' + tr('হ্যাঁ, ফিরিয়ে আনুন', 'Yes, restore') + '</button><button class="btn alt" data-act="shclose">' + tr('না', 'No') + '</button></div></div>');
  };
  rd.readAsText(f); el.value = '';
}
function backupCard() {
  var on = !!S.gOn, g;
  if (!AP) g = '<div class="muted sm">' + tr('ব্যাকআপ শুধু অ্যাপের ভেতরে কাজ করে।', 'Backup works only inside the app.') + '</div>';
  else if (!on) g = '<div class="muted sm" style="margin-bottom:10px">' + tr('গুগল অ্যাকাউন্টে স্বয়ংক্রিয় ব্যাকআপ। ফোন রিসেট বা বদলালেও সাইন ইন করে সব ফিরিয়ে আনা যাবে।', 'Automatic backup to your Google account. After a reset or a new phone, sign in and restore everything.') + '</div><button class="btn wide" data-act="gsign">' + tr('গুগল দিয়ে সাইন ইন', 'Sign in with Google') + '</button>';
  else g = '<div class="fld"><span class="l">' + tr('সংযুক্ত অ্যাকাউন্ট', 'Connected account') + '<small>' + esc(S.gEmail || '-') + '</small></span><button class="btn sm alt" data-act="gout">' + tr('সাইন আউট', 'Sign out') + '</button></div>' +
    '<div class="fld"><span class="l">' + tr('শেষ ব্যাকআপ', 'Last backup') + '<small>' + (S.gLast ? fmtDT(S.gLast) : tr('এখনো নেওয়া হয়নি', 'not yet')) + (S.gErr ? tr(' (শেষ চেষ্টায় ত্রুটি হয়েছিল)', ' (the last try failed)') : '') + (S.gReady ? '' : '<br>' + tr('সাইন ইন শেষ করতে "ফিরিয়ে আনুন" চাপুন।', 'Tap Restore to finish signing in.')) + '</small></span></div>' +
    '<div class="fld"><span class="l">' + tr('মাসিকের তথ্যও ব্যাকআপে রাখুন', 'Include period data in the backup') + '<small>' + tr('বন্ধ থাকলে ওই তথ্য ব্যাকআপে যাবে না।', 'When off, that data is not backed up.') + '</small></span><button class="sw' + (S.gPeriod ? ' on' : '') + '" data-act="gperiod"></button></div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px"><button class="btn sm" data-act="gbackup">' + tr('এখনই ব্যাকআপ নিন', 'Back up now') + '</button><button class="btn sm alt" data-act="grestore">' + tr('ব্যাকআপ থেকে ফিরিয়ে আনুন', 'Restore from backup') + '</button></div>';
  var f = AP ? '<div class="fld" style="margin-top:6px"><span class="l">' + tr('ফাইলে ব্যাকআপ', 'Backup file') + '<small>' + tr('ফাইল বানিয়ে Drive, Telegram বা WhatsApp-এ রাখতে পারেন।', 'Save the file to Drive, Telegram or WhatsApp.') + '</small></span></div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm alt" data-act="fshare">' + tr('ফাইল বানান ও শেয়ার করুন', 'Create and share file') + '</button><button class="btn sm alt" data-act="frestore">' + tr('ফাইল থেকে ফিরিয়ে আনুন', 'Restore from file') + '</button></div><input type="file" id="bkfile" accept=".json,application/json" data-ch="bkfile" hidden>' : '';
  return '<h2>' + tr('ব্যাকআপ', 'Backup') + '</h2><div class="card">' + g + f + '</div>';
}

/* ---------- MORE (tools + settings + about) ---------- */
var DUAS = [
 ['অসুস্থতা ও কষ্ট থেকে আরোগ্য লাভের দোয়া', 'Dua for healing from illness and hardship', 'اللَّهُمَّ رَبَّ النَّاسِ أَذْهِبِ الْبَأْسَ<br>اشْفِ وَأَنْتَ الشَّافِي<br>لَا شَافِيَ إِلَّا أَنْتَ<br>شِفَاءً لَا يُغَادِرُ سَقَمًا', 'হে আল্লাহ, মানুষের প্রতিপালক! কষ্ট দূর করে দিন। আরোগ্য দান করুন, আপনিই আরোগ্যদানকারী। আপনি ছাড়া কোনো আরোগ্যদানকারী নেই। এমন আরোগ্য দিন, যা কোনো রোগ বাকি রাখে না।', 'O Allah, Lord of mankind, remove the harm. Heal, for You are the Healer. There is no healer but You, a healing that leaves no illness behind.', 1],
 ['বদ নজর থেকে বাঁচার দোয়া', 'Dua for protection from the evil eye', 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّةِ<br>مِنْ كُلِّ شَيْطَانٍ وَهَامَّةٍ<br>وَمِنْ كُلِّ عَيْنٍ لَامَّةٍ', 'আমি আল্লাহর পরিপূর্ণ বাণীসমূহের আশ্রয় চাই, প্রত্যেক শয়তান ও ক্ষতিকর প্রাণী থেকে এবং প্রত্যেক ক্ষতিকর বদ নজর থেকে।', 'I seek refuge in the perfect words of Allah from every devil and harmful creature, and from every harmful evil eye.', 2],
 ['আজানের পর দোয়া', 'Dua after the adhan', 'اللَّهُمَّ رَبَّ هَذِهِ الدَّعْوَةِ التَّامَّةِ وَالصَّلَاةِ الْقَائِمَةِ آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ', 'হে আল্লাহ, এই পূর্ণাঙ্গ আহ্বান ও প্রতিষ্ঠিত নামাজের প্রভু! মুহাম্মদ ﷺ-কে ওসিলা ও মর্যাদা দান করুন এবং তাঁকে সেই প্রশংসিত স্থানে পৌঁছান, যার প্রতিশ্রুতি আপনি তাঁকে দিয়েছেন।', 'O Allah, Lord of this perfect call and established prayer, grant Muhammad the Wasilah and virtue, and raise him to the praised station You promised him.', 3],
 ['মসজিদে প্রবেশের দোয়া', 'Entering the mosque', 'اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ', 'হে আল্লাহ, আমার জন্য আপনার রহমতের দরজাগুলো খুলে দিন।', 'O Allah, open for me the doors of Your mercy.', 4],
 ['মসজিদ থেকে বের হওয়ার দোয়া', 'Leaving the mosque', 'اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ', 'হে আল্লাহ, আমি আপনার অনুগ্রহ প্রার্থনা করছি।', 'O Allah, I ask You for Your bounty.', 5],
 ['সেহরির নিয়ত', 'Intention for the fast', 'وَبِصَوْمِ غَدٍ نَّوَيْتُ مِنْ شَهْرِ رَمَضَانَ', 'আমি রমজান মাসের আগামীকালের রোজার নিয়ত করলাম।', 'I intend to fast tomorrow in the month of Ramadan.', 6],
 ['ইফতারের দোয়া', 'Dua at iftar', 'ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ', 'পিপাসা মিটেছে, শিরাগুলো সিক্ত হয়েছে এবং ইনশাআল্লাহ প্রতিদান নিশ্চিত হয়েছে।', 'The thirst is gone, the veins are moist, and the reward is confirmed, if Allah wills.', 7],
 ['খাবারের শুরুতে', 'Before eating', 'بِسْمِ اللَّهِ', 'আল্লাহর নামে শুরু করছি।', 'In the name of Allah.', 8],
 ['খাবারের শেষে', 'After eating', 'الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنَا وَسَقَانَا وَجَعَلَنَا مُسْلِمِينَ', 'সকল প্রশংসা আল্লাহর, যিনি আমাদের খাইয়েছেন, পান করিয়েছেন এবং মুসলিম বানিয়েছেন।', 'All praise is for Allah who fed us, gave us drink, and made us Muslims.', 9],
 ['বাড়ি থেকে বের হওয়ার দোয়া', 'Leaving home', 'بِسْمِ اللَّهِ تَوَكَّلْتُ عَلَى اللَّهِ وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', 'আল্লাহর নামে, আল্লাহর ওপর ভরসা করলাম। আল্লাহ ছাড়া কোনো উপায় ও শক্তি নেই।', 'In the name of Allah, I trust in Allah; there is no power or might except with Allah.', 10],
 ['ঘুমানোর দোয়া', 'Before sleeping', 'اللَّهُمَّ بِاسْمِكَ أَمُوتُ وَأَحْيَا', 'হে আল্লাহ, আপনার নামেই আমি মরি এবং বাঁচি।', 'O Allah, in Your name I die and I live.', 11],
 ['ঘুম থেকে ওঠার দোয়া', 'On waking up', 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ', 'সকল প্রশংসা আল্লাহর, যিনি মৃত্যুর (ঘুমের) পর আমাদের জীবিত করেছেন, আর তাঁর কাছেই ফিরে যেতে হবে।', 'All praise is for Allah who gave us life after causing us to die, and to Him is the resurrection.', 12],
 ['দুনিয়া ও আখিরাতের কল্যাণ (সূরা বাকারা ২:২০১)', 'Good in this life and the next (2:201)', 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ', 'হে আমাদের রব, আমাদের দুনিয়াতে কল্যাণ দিন, আখিরাতেও কল্যাণ দিন এবং আমাদের জাহান্নামের আজাব থেকে রক্ষা করুন।', 'Our Lord, give us good in this world and good in the Hereafter, and protect us from the punishment of the Fire.', 13],
 ['অসুস্থ ব্যক্তির জন্য রুকইয়াহর দোয়া', 'Ruqyah supplication for a sick person', 'بِاسْمِ اللَّهِ يُبْرِيكَ، وَمِنْ كُلِّ دَاءٍ يَشْفِيكَ، وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ، وَشَرِّ كُلِّ ذِي عَيْنٍ', 'আল্লাহর নামে—তিনি আপনাকে আরোগ্য দান করুন। প্রত্যেক রোগ থেকে আপনাকে সুস্থতা দান করুন। হিংসুক ব্যক্তি যখন হিংসা করে, তার অনিষ্ট থেকে এবং প্রত্যেক বদনজরকারীর অনিষ্ট থেকে আপনাকে রক্ষা করুন।', 'In the name of Allah, may He cure you from every illness, protect you from the harm of an envious person when they envy, and from the harm of every evil eye.', 'সূত্র: সহীহ মুসলিম, হাদিস ২১৮৫। বর্ণনাকারী: আয়েশা (রা.)।', 14]
];
var PRON = [
 'আল্লাহুম্মা রাব্বান নাসি,<br>আযহিবিল বা’সা,<br>ইশফি ওয়া আনতাশ শাফী,<br>লা শাফিয়া ইল্লা আনতা,<br>শিফাআন লা ইউগাদিরু সাক্বামা।',
 'আউযু বিকালিমাতিল্লাহিত তাম্মাতি<br>মিন কুল্লি শাইত্বানিন ওয়া হাম্মাহ,<br>ওয়া মিন কুল্লি ‘আইনিন লাম্মাহ।',
 'আল্লা-হুম্মা রব্বা হা-যিহিদ দা‘ওয়াতিত তা-ম্মাহ, ওয়াস সালা-তিল কা-য়িমাহ, আ-তি মুহাম্মাদানিল ওয়াসীলাতা ওয়াল ফাযীলাহ, ওয়াব‘আছহু মাকা-মাম মাহমূদানিল্লাযী ওয়া‘আদতাহ।',
 'আল্লা-হুম্মাফতাহ লী আবওয়া-বা রাহমাতিক।',
 'আল্লা-হুম্মা ইন্নী আস’আলুকা মিন ফাযলিক।',
 'ওয়া বিসাওমি গাদিন নাওয়াইতু মিন শাহরি রামাযা-ন।',
 'যাহাবায যামাউ ওয়াবতাল্লাতিল ‘উরূকু ওয়া ছাবাতাল আজরু ইনশা-আল্লা-হ।',
 'বিসমিল্লা-হ।',
 'আলহামদু লিল্লা-হিল্লাযী আত‘আমানা ওয়া সাক্বা-না ওয়া জা‘আলানা মুসলিমীন।',
 'বিসমিল্লা-হি তাওয়াক্কালতু ‘আলাল্লা-হ, ওয়া লা হাওলা ওয়া লা কুওয়াতা ইল্লা বিল্লা-হ।',
 'আল্লা-হুম্মা বিসমিকা আমূতু ওয়া আহইয়া।',
 'আলহামদু লিল্লা-হিল্লাযী আহইয়া-না বা‘দা মা আমা-তানা ওয়া ইলাইহিন নুশূর।',
 'রব্বানা আ-তিনা ফিদ দুনইয়া হাসানাতাও ওয়া ফিল আ-খিরাতি হাসানাতাও ওয়া ক্বিনা ‘আযাবান না-র।',
 'বিসমিল্লাহি ইউব্‌রীকা, ওয়া মিন কুল্লি দা-ইন ইয়াশফীকা, ওয়া মিন শাররি হাসিদিন ইযা হাসাদা, ওয়া শাররি কুল্লি যী ‘আইন।'
];

/* Dua serial/reference helpers: supports both existing data layouts. */
function duaNumber(d, index) {
  if (d && typeof d[6] === 'number') return d[6];
  if (d && typeof d[5] === 'number') return d[5];
  return index + 1;
}
function duaReference(d) {
  return d && typeof d[5] === 'string' ? d[5] : '';
}
function seg(k, v, opts) {
  return '<div class="seg">' + opts.map(function (o) { return '<button class="' + (v === o[0] ? 'on' : '') + '" data-act="set" data-k="' + k + '" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>';
}
function stepper(act, p, val, unit, nosign) {
  return '<span class="step"><button data-act="' + act + '" data-p="' + p + '" data-d="-1">−</button><span>' + (!nosign && val > 0 ? '+' : '') + n(val) + (unit || '') + '</span><button data-act="' + act + '" data-p="' + p + '" data-d="1">+</button></span>';
}
function adRow(p) {
  var c = S.ad[p] || { m: 'auto' }, m = c.m === 'min' ? 'mosque' : (c.m || 'auto');
  var t0 = nowYMD(), tm = timesOf(t0), cur = adhanOf(p, tm, t0), ctl = '', note = '';
  var sel = '<select data-ch="admode" data-p="' + p + '">' + [['auto', tr('অটো', 'Auto')], ['mosque', tr('মসজিদ অনুযায়ী', 'Match my mosque')], ['time', tr('রোজ একই সময়', 'Same time daily')]].map(function (o) {
    return '<option value="' + o[0] + '"' + (m === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>';
  if (m === 'mosque') {
    ctl = '<input type="time" data-ch="admtime" data-p="' + p + '" value="' + hhmm(cur) + '">';
    note = '<br>' + tr('আজকের মসজিদের সময় দিন। প্রতিদিন ওয়াক্ত শুরুর ' + n(c.v || 0) + ' মিনিট পরে ধরবে।', "Enter today's mosque time. Every day it follows the waqt: " + (c.v || 0) + ' min after it starts.');
  } else if (m === 'time') {
    ctl = '<input type="time" data-ch="adtime" data-p="' + p + '" value="' + esc(c.v || '') + '">';
    note = '<br>' + tr('প্রতিদিন এই একই সময়ে বাজবে।', 'Plays at this time every day.');
  }
  return '<div class="fld"><span class="l">' + L2(PN[p]) + '<small>' + tr('আজকের আজান ', "Today's adhan ") + fmtT(cur) + note + '</small></span><span class="adc">' + sel + ctl + '</span></div>';
}
function renderMore() {
  var i, cityOpts = '<optgroup label="' + tr('বাংলাদেশ', 'Bangladesh') + '">', gpsSel = S.loc.mode === 'gps';
  for (i = 0; i < CITIES.length; i++) {
    if (i === BD_COUNT) cityOpts += '</optgroup><optgroup label="' + tr('অন্যান্য', 'Other') + '">';
    cityOpts += '<option value="' + i + '"' + (!gpsSel && S.loc.idx === i ? ' selected' : '') + '>' + L2([CITIES[i][0], CITIES[i][1]]) + '</option>';
  }
  cityOpts += '</optgroup>';
  var methods = [['karachi', tr('করাচি (বাংলাদেশে প্রচলিত)', 'Karachi (common in Bangladesh)')], ['mwl', tr('মুসলিম ওয়ার্ল্ড লীগ', 'Muslim World League')], ['isna', 'ISNA'], ['egypt', tr('মিশর', 'Egypt')], ['makkah', tr('উম্মুল কুরা (মক্কা)', 'Umm al-Qura (Makkah)')]];
  var mOpts = methods.map(function (m) { return '<option value="' + m[0] + '"' + (S.method === m[0] ? ' selected' : '') + '>' + m[1] + '</option>'; }).join('');
  var preOpts = [0, 5, 10, 15, 30].map(function (v) { return '<option value="' + v + '"' + (S.pre === v ? ' selected' : '') + '>' + (v ? n(v) + tr(' মিনিট আগে', ' min before') : tr('বন্ধ', 'Off')) + '</option>'; }).join('');
  var adj = ORDER.map(function (p) { return '<div class="fld"><span class="l">' + L2(PN[p]) + '</span>' + stepper('adj', p, S.adj[p] || 0, '') + '</div>'; }).join('');
  var perms = '';
  if (AP) {
    var st = NS || {};
    perms = '<h2>' + tr('অনুমতি', 'Permissions') + '</h2><div class="card">' +
      [['notif', 'নোটিফিকেশন', 'Notifications', 'p-notif'], ['exact', 'সঠিক সময়ের অ্যালার্ম', 'Exact alarms', 'p-exact'], ['battery', 'ব্যাটারি সীমাবদ্ধতা বন্ধ', 'Unrestricted battery', 'p-batt']].map(function (x) {
        return '<div class="pm"><span>' + (st[x[0]] ? '<span style="color:var(--ok)">✓</span> ' : '') + tr(x[1], x[2]) + '</span>' + (st[x[0]] ? '' : '<button class="btn sm" data-act="' + x[3] + '">' + tr('দিন', 'Allow') + '</button>') + '</div>';
      }).join('') + '<div class="muted sm">' + tr('আজান বাজে ফোনের অ্যালার্ম ভলিউমে। সেটি কমিয়ে রাখলে আওয়াজ কম হবে।', 'The adhan plays at the phone alarm volume. Keep it up to hear it clearly.') + '</div>' +
      '<div class="muted sm" style="margin-top:8px">' + tr('স্ক্রিন বন্ধ থাকলে আজান না বাজলে অ্যাপ সেটিংসে গিয়ে ব্যাটারি ‘Unrestricted / No restrictions’ করুন এবং অটো-স্টার্ট চালু রাখুন।', 'If the adhan does not play with the screen off, open app settings, set battery to Unrestricted / No restrictions and allow auto-start.') + '</div>' +
      '<div style="margin-top:8px"><button class="btn sm alt" data-act="p-app">' + tr('অ্যাপ সেটিংস খুলুন', 'Open app settings') + '</button></div></div>';
  }
  var test = AP ? '<div class="fld"><span class="l">' + tr('আজান পরীক্ষা', 'Test adhan') + '</span><span style="display:flex;gap:6px"><button class="btn sm alt" data-act="test" data-p="fajr">' + tr('ফজর', 'Fajr') + '</button><button class="btn sm alt" data-act="test" data-p="dhuhr">' + tr('অন্যান্য', 'Other') + '</button><button class="btn sm" data-act="teststop">' + tr('থামান', 'Stop') + '</button></span></div>' +
    '<div class="fld"><span class="l">' + tr('স্ক্রিন বন্ধ করে পরীক্ষা', 'Test with the screen off') + '<small>' + tr('চাপ দিয়ে ফোন লক করে পকেটে রাখুন, ১ মিনিট পরে আজান বাজা উচিত।', 'Tap, lock the phone and put it away; the adhan should play in 1 minute.') + '</small></span><button class="btn sm" data-act="testin">' + tr('১ মিনিট পরে', 'In 1 minute') + '</button></div>' : '';
  return '<div class="tiles"><button class="tile" data-act="ov" data-o="qibla">' + IC.qibla + tr('কিবলা', 'Qibla') + '</button><button class="tile" data-act="ov" data-o="tasbih">' + IC.tasbih + tr('তসবিহ', 'Tasbih') + '</button><button class="tile" data-act="ov" data-o="duaHub">' + IC.dua + tr('দোয়া এবং হাদিস', 'Dua and Hadith') + '</button><button class="tile" data-act="ov" data-o="surah">' + IC.phones + tr('সূরা', 'Surah') + '</button><button class="tile" data-act="ov" data-o="kalima">' + IC.dua + tr('কালেমা', 'Kalima') + '</button><button class="tile" data-act="ov" data-o="namazEdu">' + IC.mosque + tr('নামাজ শিক্ষা', 'Learn Salah') + '</button></div>' +
    '<h2>' + tr('ভাষা ও থিম', 'Language and theme') + '</h2><div class="card"><div class="fld"><span class="l">' + tr('ভাষা', 'Language') + '</span>' + seg('lang', S.lang, [['bn', 'বাংলা'], ['en', 'English']]) + '</div>' +
    '<div class="fld"><span class="l">' + tr('থিম', 'Theme') + '</span>' + seg('theme', S.theme, [['auto', tr('অটো', 'Auto')], ['dark', tr('ডার্ক', 'Dark')], ['light', tr('লাইট', 'Light')]]) + '</div></div>' +
    '<h2>' + tr('লোকেশন', 'Location') + '</h2><div class="card"><div class="fld"><span class="l">' + tr('জেলা / শহর', 'District / city') + '</span><select data-ch="city">' + (gpsSel ? '<option selected>GPS</option>' : '') + cityOpts + '</select></div>' +
    '<button class="btn wide" data-act="gps">' + tr('GPS দিয়ে আমার লোকেশন ঠিক করুন', 'Use my GPS location') + '</button></div>' +
    '<h2>' + tr('হিসাব পদ্ধতি', 'Calculation') + '</h2><div class="card"><div class="fld"><span class="l">' + tr('পদ্ধতি', 'Method') + '</span><select data-ch="method">' + mOpts + '</select></div>' +
    '<div class="fld"><span class="l">' + tr('আসরের মাজহাব', 'Asr juristic') + '</span>' + seg('asr', S.asr, [['hanafi', tr('হানাফি', 'Hanafi')], ['shafi', tr('শাফেয়ী', "Shafi'i")]]) + '</div>' +
    '<div class="fld"><span class="l">' + tr('হিজরি তারিখ সমন্বয়', 'Hijri date adjustment') + '<small>' + tr('সৌদি (উম্মুল কুরা) হিসাব ধরে। বাংলাদেশে চাঁদ সাধারণত ১ দিন পরে দেখা যায়, তাই ডিফল্ট −১।', 'Based on Umm al-Qura. Bangladesh usually sights the moon a day later, so the default is −1.') + '</small></span>' + stepper('hoff', 'h', S.hijriOffset, tr(' দিন', ' d')) + '</div></div>' +
    '<h2>' + tr('আজান ও রিমাইন্ডার', 'Adhan and reminders') + '</h2><div class="card"><div class="fld"><span class="l">' + tr('ওয়াক্তের আগে রিমাইন্ডার', 'Reminder before prayer') + '</span><select data-ch="pre">' + preOpts + '</select></div>' + test +
    '<div class="muted sm" style="margin-top:6px">' + tr('প্রতিটি ওয়াক্তের আজান চালু বা বন্ধ করতে হোম পেজের ঘণ্টা আইকনে চাপ দিন।', 'Switch each prayer between adhan, notification and off using the bell on the Home screen.') + '</div></div>' + perms +
    '<h2>' + tr('আজানের সময়', 'Adhan time') + '</h2><div class="card"><div class="muted sm" style="margin-bottom:4px">' + tr('আজান ওয়াক্ত শুরুর কিছু পরে হয়। ‘অটো’ রাখলে অ্যাপ নিজেই ঠিক করে। মসজিদের সাথে মেলাতে ‘মসজিদ অনুযায়ী’ বেছে আজকের মসজিদের আজানের সময় দিন, এরপর ওয়াক্তের সাথে সাথে সময় নিজে সরবে। ‘রোজ একই সময়’ বেছে নিলে সব দিন একই সময় থাকবে।', 'The adhan is usually some time after the waqt starts. Keep Auto and the app decides. To match your mosque pick Match my mosque and enter its adhan time for today; after that it moves with the waqt by itself. Same time daily keeps one clock time every day.') + '</div>' +
    FIVE.map(adRow).join('') +
    '<div class="fld"><span class="l">' + tr('ওয়াক্ত শুরুতেও নোটিফিকেশন', 'Also notify when the waqt starts') + '</span><button class="sw' + (S.startNotify ? ' on' : '') + '" data-act="startn"></button></div></div>' +
    '<h2>' + tr('নিষিদ্ধ সময় (মিনিট)', 'Prohibited times (minutes)') + '</h2><div class="card">' +
    '<div class="fld"><span class="l">' + tr('সূর্যোদয়ের পর', 'After sunrise') + '</span>' + stepper('forb', 'sr', S.forb.sr, '', true) + '</div>' +
    '<div class="fld"><span class="l">' + tr('যোহরের আগে (যাওয়াল)', 'Before Dhuhr (zawal)') + '</span>' + stepper('forb', 'zw', S.forb.zw, '', true) + '</div>' +
    '<div class="fld"><span class="l">' + tr('মাগরিবের আগে (সূর্যাস্ত)', 'Before Maghrib (sunset)') + '</span>' + stepper('forb', 'ss', S.forb.ss, '', true) + '</div></div>' +
    '<h2>' + tr('সময় সমন্বয় (মিনিট)', 'Time adjustment (minutes)') + '</h2><div class="card">' + adj + '<div class="muted sm" style="margin-top:6px">' + tr('যোহর ও মাগরিবে নিরাপত্তার জন্য ডিফল্ট +১ মিনিট দেওয়া আছে। স্থানীয় মসজিদের সময়ের সাথে মেলাতে বদলাতে পারেন।', 'Dhuhr and Maghrib have a +1 minute safety margin by default. Change these to match your local mosque.') + '</div></div>' +
    backupCard() +
    '<h2>' + tr('আপডেট', 'Updates') + '</h2><div class="card"><div class="fld"><span class="l">' + tr('অ্যাপ খুললে আপডেটের খবর দেখুন', 'Check for updates when the app opens') + '<small>' + tr('ইন্টারনেট থাকলে শুধু ভার্সনের তথ্য আনে। বন্ধ রাখলে অ্যাপ পুরোপুরি অফলাইন থাকে।', 'Only fetches version info when online. Off keeps the app fully offline.') + '</small></span><button class="sw' + (S.updCheck !== false ? ' on' : '') + '" data-act="updtoggle"></button></div>' +
    '<button class="btn wide" data-act="updcheck">' + tr('এখনই আপডেট দেখুন', 'Check for updates now') + '</button></div>' +
    '<h2>' + tr('সম্পর্কে', 'About') + '</h2><div class="card about"><div class="lg">' + IC.mosque + '</div><b style="font-size:19px">Noor Namaz</b><p class="muted sm">' + tr('সংস্করণ ', 'Version ') + n(VERSION) + '</p>' +
    '<p>' + tr('তৈরি করেছেন', 'Developed by') + ' <b>Md. Mehedi Hasan</b></p>' +
    '<p class="sm"><a href="mailto:mehedisub59@gmail.com">mehedisub59@gmail.com</a></p>' +
    '<p class="sm"><a href="https://facebook.com/mehedi.am">facebook.com/mehedi.am</a></p>' +
    '<p class="sm"><a href="https://github.com/mehedi059">github.com/mehedi059</a></p>' +
    '<p class="muted sm" style="margin-top:8px">' + tr('সম্পূর্ণ ফ্রি, বিজ্ঞাপনমুক্ত ও অফলাইন। MIT লাইসেন্সে উন্মুক্ত।', 'Completely free, ad-free and offline. Open source under the MIT license.') + '</p></div>';
}

/* ---------- dua / surah search ---------- */
function searchText(value) {
  return String(value == null ? '' : value).toLowerCase().replace(/[০-৯]/g, function (d) { return String('০১২৩৪৫৬৭৮৯'.indexOf(d)); }).replace(/[\u200b-\u200f\uFEFF]/g, '').trim();
}
function hasSearch(haystack, query) {
  return !query || searchText(haystack).indexOf(searchText(query)) !== -1;
}
function duaSearchMarkup(query) {
  var found = DUAS.filter(function (d, i) {
    return hasSearch([duaNumber(d, i), d[0], d[1], d[2], d[3], d[4], duaReference(d), PRON[i]].join(' '), query);
  });
  if (!found.length) return '<div class="search-empty">Not Found</div>';
  return found.map(function (d) {
    var di = DUAS.indexOf(d);
    var ref = duaReference(d);
    return '<div class="card dua"><div class="dua-title-row"><span class="dua-number">' + n(duaNumber(d, di)) + '</span><div class="t">' + L2([d[0], d[1]]) + '</div></div><div class="ar">' + d[2] + '</div>' +
      '<div class="pr"><small>' + tr('বাংলা উচ্চারণ', 'Bangla pronunciation') + '</small>' + (PRON[di] || '') + '</div>' +
      '<div class="muted" style="margin-top:6px">' + (S.lang === 'bn' ? d[3] : d[4]) + '</div>' +
      (ref ? '<div class="muted sm dua-reference">' + ref + '</div>' : '') + '</div>';
  }).join('');
}
function surahSearchMarkup(query) {
  var found = SURAHS.filter(function (s) {
    return hasSearch([s.no || '', s.id, s.bn, s.en].join(' '), query);
  });
  if (!found.length) return '<div class="search-empty">Not Found</div>';
  return found.map(function (s) {
    return '<div class="card sur" data-id="' + s.id + '"><div class="sr"><div style="flex:1"><b>' +
      (s.no ? '<span class="surah-number">' + n(s.no) + '</span>' : '') + L2([s.bn, s.en]) +
      '</b><div class="muted sm">' + tr(s.min <= 2 ? 'প্রায় ২ মিনিটের কম' : 'প্রায় ' + n(s.min) + ' মিনিট', s.min <= 2 ? 'Under 2 minutes' : 'About ' + s.min + ' min') +
      '</div></div><button class="btn" data-act="surahplay" data-v="' + s.id + '">' + tr('শুনুন', 'Play') + '</button></div><div class="sp"></div></div>';
  }).join('');
}
/* ---------- Hadith and Kalima collections ---------- */
var HADITHS = [
 {t:'নিয়তের গুরুত্ব',a:'إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ',b:'নিশ্চয়ই কাজসমূহ নিয়তের ওপর নির্ভরশীল।',e:'Actions are judged by intentions.',r:'সহীহ বুখারি ১; সহীহ মুসলিম ১৯০৭'},
 {t:'ইসলামের পাঁচটি স্তম্ভ',a:'بُنِيَ الْإِسْلَامُ عَلَى خَمْسٍ',b:'ইসলাম পাঁচটি ভিত্তির ওপর প্রতিষ্ঠিত: শাহাদাত, সালাত, যাকাত, হজ এবং রমজানের রোজা।',e:'Islam is built upon five: testimony, prayer, zakah, pilgrimage and fasting Ramadan.',r:'সহীহ বুখারি ৮; সহীহ মুসলিম ১৬'},
 {t:'নিজের জন্য যা ভালোবাসে',a:'لَا يُؤْمِنُ أَحَدُكُمْ حَتَّى يُحِبَّ لِأَخِيهِ مَا يُحِبُّ لِنَفْسِهِ',b:'তোমাদের কেউ ততক্ষণ পূর্ণ মুমিন হতে পারবে না, যতক্ষণ না সে নিজের জন্য যা ভালোবাসে, তার ভাইয়ের জন্যও তা ভালোবাসে।',e:'None of you truly believes until he loves for his brother what he loves for himself.',r:'সহীহ বুখারি ১৩; সহীহ মুসলিম ৪৫'},
 {t:'ভালো কথা বলো',a:'فَلْيَقُلْ خَيْرًا أَوْ لِيَصْمُتْ',b:'যে আল্লাহ ও আখিরাতের প্রতি ঈমান রাখে, সে যেন ভালো কথা বলে অথবা চুপ থাকে।',e:'Whoever believes in Allah and the Last Day should speak good or remain silent.',r:'সহীহ বুখারি ৬০১৮; সহীহ মুসলিম ৪৭'},
 {t:'রাগ নিয়ন্ত্রণ',a:'لَا تَغْضَبْ',b:'এক ব্যক্তি উপদেশ চাইলে রাসূলুল্লাহ ﷺ বললেন: রাগ করো না।',e:'A man asked for advice; the Prophet ﷺ said: Do not become angry.',r:'সহীহ বুখারি ৬১১৬'},
 {t:'পবিত্রতা ঈমানের অর্ধেক',a:'الطُّهُورُ شَطْرُ الْإِيمَانِ',b:'পবিত্রতা ঈমানের অর্ধেক।',e:'Purification is half of faith.',r:'সহীহ মুসলিম ২২৩'},
 {t:'দয়া',a:'مَنْ لَا يَرْحَمُ لَا يُرْحَمُ',b:'যে দয়া করে না, তার প্রতি দয়া করা হয় না।',e:'Whoever does not show mercy will not be shown mercy.',r:'সহীহ বুখারি ৬০১৩; সহীহ মুসলিম ২৩১৯'},
 {t:'প্রকৃত মুসলিম',a:'الْمُسْلِمُ مَنْ سَلِمَ الْمُسْلِمُونَ مِنْ لِسَانِهِ وَيَدِهِ',b:'প্রকৃত মুসলিম সে, যার জিহ্বা ও হাত থেকে অন্য মুসলিমরা নিরাপদ থাকে।',e:'A Muslim is one from whose tongue and hand other Muslims are safe.',r:'সহীহ বুখারি ১০; সহীহ মুসলিম ৪০'},
 {t:'সহজ করো, কঠিন করো না',a:'يَسِّرُوا وَلَا تُعَسِّرُوا',b:'সহজ করো, কঠিন করো না; সুসংবাদ দাও, মানুষকে বিমুখ করো না।',e:'Make things easy, do not make them difficult; give glad tidings and do not repel people.',r:'সহীহ বুখারি ৬৯; সহীহ মুসলিম ১৭৩4'},
 {t:'প্রতিবেশীর অধিকার',a:'مَنْ كَانَ يُؤْمِنُ بِاللَّهِ وَالْيَوْمِ الْآخِرِ فَلَا يُؤْذِ جَارَهُ',b:'যে আল্লাহ ও আখিরাতে বিশ্বাস করে, সে যেন তার প্রতিবেশীকে কষ্ট না দেয়।',e:'Whoever believes in Allah and the Last Day should not harm his neighbor.',r:'সহীহ বুখারি ৬০১৮; সহীহ মুসলিম ৪৭'}
];
var KALIMAS = [
 {t:'প্রথম কালেমা: তাইয়্যেবা',a:'لَا إِلَٰهَ إِلَّا اللّٰهُ مُحَمَّدٌ رَّسُولُ اللّٰهِ',p:'লা ইলাহা ইল্লাল্লাহু মুহাম্মাদুর রাসূলুল্লাহ।',b:'আল্লাহ ছাড়া কোনো উপাস্য নেই; মুহাম্মদ ﷺ আল্লাহর রাসূল।'},
 {t:'দ্বিতীয় কালেমা: শাহাদাত',a:'أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللّٰهُ وَحْدَهُ لَا شَرِيكَ لَهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ',p:'আশহাদু আল্লা ইলাহা ইল্লাল্লাহু ওয়াহদাহু লা শারীকা লাহু, ওয়া আশহাদু আন্না মুহাম্মাদান আবদুহু ওয়া রাসূলুহু।',b:'আমি সাক্ষ্য দিচ্ছি, আল্লাহ ছাড়া কোনো উপাস্য নেই; তিনি এক, তাঁর কোনো শরিক নেই। এবং মুহাম্মদ ﷺ তাঁর বান্দা ও রাসূল।'},
 {t:'তৃতীয় কালেমা: তামজীদ',a:'سُبْحَانَ اللّٰهِ وَالْحَمْدُ لِلّٰهِ وَلَا إِلَٰهَ إِلَّا اللّٰهُ وَاللّٰهُ أَكْبَرُ وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللّٰهِ الْعَلِيِّ الْعَظِيمِ',p:'সুবহানাল্লাহি ওয়াল হামদু লিল্লাহি ওয়া লা ইলাহা ইল্লাল্লাহু ওয়াল্লাহু আকবার। ওয়া লা হাওলা ওয়া লা কুওয়াতা ইল্লা বিল্লাহিল আলিয়্যিল আযীম।',b:'আল্লাহ পবিত্র, সকল প্রশংসা আল্লাহর, আল্লাহ ছাড়া কোনো উপাস্য নেই, আল্লাহ মহান। মহান ও সর্বোচ্চ আল্লাহর সাহায্য ছাড়া কোনো শক্তি ও সামর্থ্য নেই।'},
 {t:'চতুর্থ কালেমা: তাওহীদ',a:'لَا إِلَٰهَ إِلَّا اللّٰهُ وَحْدَهُ لَا شَرِيكَ لَهُ لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ يُحْيِي وَيُمِيتُ وَهُوَ حَيٌّ لَا يَمُوتُ أَبَدًا أَبَدًا',p:'লা ইলাহা ইল্লাল্লাহু ওয়াহদাহু লা শারীকা লাহু, লাহুল মুলকু ওয়া লাহুল হামদু, ইউহয়ী ওয়া ইউমীতু, ওয়া হুয়া হাইয়্যুল্লা ইয়ামূতু আবাদান আবাদা।',b:'আল্লাহ ছাড়া কোনো উপাস্য নেই, তিনি এক, তাঁর কোনো শরিক নেই। রাজত্ব ও প্রশংসা তাঁরই। তিনিই জীবিত করেন ও মৃত্যু দেন; তিনি চিরঞ্জীব, কখনো মৃত্যুবরণ করবেন না।'},
 {t:'পঞ্চম কালেমা: ইস্তিগফার',a:'أَسْتَغْفِرُ اللّٰهَ رَبِّي مِنْ كُلِّ ذَنْبٍ أَذْنَبْتُهُ عَمَدًا أَوْ خَطَأً سِرًّا أَوْ عَلَانِيَةً وَأَتُوبُ إِلَيْهِ مِنَ الذَّنْبِ الَّذِي أَعْلَمُ وَمِنَ الذَّنْبِ الَّذِي لَا أَعْلَمُ',p:'আস্তাগফিরুল্লাহা রব্বী মিন কুল্লি জাম্বিন আযনাবতুহু আমাদান আও খাতাআন, সিররান আও আলানিয়াতান, ওয়া আতূবু ইলাইহি মিনায যাম্বিল্লাযী আ‘লামু ওয়া মিনায যাম্বিল্লাযী লা আ‘লামু।',b:'আমি আমার প্রতিপালক আল্লাহর কাছে ইচ্ছাকৃত, অনিচ্ছাকৃত, গোপন ও প্রকাশ্য সকল পাপের ক্ষমা চাই এবং যে পাপ জানি ও যে পাপ জানি না—সবকিছু থেকে তাঁর কাছে তওবা করি।'},
 {t:'ষষ্ঠ কালেমা: রদ্দে কুফর',a:'اللّٰهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ أَنْ أُشْرِكَ بِكَ شَيْئًا وَأَنَا أَعْلَمُ بِهِ وَأَسْتَغْفِرُكَ لِمَا لَا أَعْلَمُ بِهِ تُبْتُ عَنْهُ وَتَبَرَّأْتُ مِنَ الْكُفْرِ وَالشِّرْكِ وَالْكِذْبِ وَالْغِيبَةِ وَالْبِدْعَةِ وَالنَّمِيمَةِ وَالْفَوَاحِشِ وَالْبُهْتَانِ وَالْمَعَاصِي كُلِّهَا',p:'আল্লাহুম্মা ইন্নী আউযু বিকা মিন আন উশরিকা বিকা শাইআঁ ওয়া আনা আ‘লামু বিহী, ওয়া আস্তাগফিরুকা লিমা লা আ‘লামু বিহী, তুবতু আনহু ওয়া তাবাররা’তু মিনাল কুফরি ওয়াশ শিরকি ওয়াল কিযবি ওয়াল গীবাতি ওয়াল বিদ‘আতি ওয়ান নামীমাতি ওয়াল ফাওয়াহিশি ওয়াল বুহতানি ওয়াল মা‘আসী কুল্লিহা।',b:'হে আল্লাহ, জেনে-শুনে আপনার সঙ্গে কোনো কিছুকে শরিক করা থেকে আপনার আশ্রয় চাই। অজানা ভুলের জন্য ক্ষমা চাই। কুফর, শিরক, মিথ্যা, গিবত, বিদআত, চোগলখুরি, অশ্লীলতা, অপবাদ ও সব পাপ থেকে তওবা করে বিরত থাকার ঘোষণা দিচ্ছি।'}
];
function collectionMarkup(items, kind, query) {
 var html='', found = items;
 if (query) found = items.filter(function (x) { return hasSearch([x.t, x.a, x.p || '', x.b, x.e || '', x.r || ''].join(' '), query); });
 if (!found.length) return '<div class="search-empty">Not Found</div>';
 found.forEach(function(x){ var i = items.indexOf(x); html += '<div class="card reading-card"><b><span class="dua-number">' + n(i+1) + '</span> ' + x.t + '</b><div class="ar">' + x.a + '</div>' + (x.p ? '<div class="pr"><small>' + tr('বাংলা উচ্চারণ','Pronunciation') + '</small>' + x.p + '</div>' : '') + '<div class="muted" style="margin-top:8px">' + (S.lang==='bn'?x.b:x.e||x.b) + '</div>' + (x.r ? '<div class="muted sm" style="margin-top:7px">' + tr('সূত্র: ','Source: ') + x.r + '</div>' : '') + '</div>'; });
 return html;
}
function hadithSearchMarkup(query) { return collectionMarkup(HADITHS, 'hadith', query); }
function clearOverlaySearch() {
 var ids = ['duaSearch', 'surahSearch', 'hadithSearch'];
 for (var i = 0; i < ids.length; i++) {
   var input = document.getElementById(ids[i]);
   if (input && input.value) {
     input.value = '';
     if (ids[i] === 'duaSearch') { var dr = document.getElementById('duaResults'); if (dr) dr.innerHTML = duaSearchMarkup(''); }
     else if (ids[i] === 'surahSearch') { var sr = document.getElementById('surahResults'); if (sr) sr.innerHTML = surahSearchMarkup(''); }
     else { var hr = document.getElementById('hadithResults'); if (hr) hr.innerHTML = hadithSearchMarkup(''); }
     input.blur();
     return true;
   }
 }
 return false;
}
/* ---------- overlays ---------- */
function ovHead(title) { return '<div class="ov-h"><button data-act="close" aria-label="back">' + IC.left + '</button><b>' + title + '</b></div>'; }
function openOv(name, noPush) {
  ovName = name;
  var el = document.getElementById('ov'), html = '';
  if (name === 'qibla') {
    var L = loc(), b = NC.qibla(L.lat, L.lng), ticks = '';
    for (var a = 0; a < 360; a += 30) ticks += '<div class="tk" style="transform:rotate(' + a + 'deg)"></div>';
    html = ovHead(tr('কিবলার দিক', 'Qibla direction')) +
      '<div class="compass" id="cmp"><div class="ptr"></div><div class="dial" id="dial"><span class="n">N</span>' + ticks +
      '<div class="kaaba" style="transform:rotate(' + b + 'deg)"><span style="transform:rotate(' + (-b) + 'deg)">' + IC.kaaba + '</span></div></div></div>' +
      '<div class="card" style="text-align:center"><b id="qmsg">' + tr('ফোন ঘোরান যতক্ষণ কাবার আইকন উপরে না আসে', 'Turn until the Kaaba icon is at the top') + '</b>' +
      '<div class="muted sm">' + tr('কিবলা: উত্তর থেকে ', 'Qibla: ') + n(Math.round(b)) + tr('° ঘড়ির কাঁটার দিকে', '° clockwise from north') + '</div></div>' +
      '<div class="muted sm" style="text-align:center">' + tr('ফোন সমতলে ধরুন এবং চুম্বক বা ধাতব জিনিস থেকে দূরে রাখুন। ফোনের কম্পাস ভুল দেখালে ৮ আকৃতিতে ঘুরিয়ে ক্যালিব্রেট করুন।', 'Hold the phone flat, away from magnets and metal. If it seems off, move it in a figure 8 to calibrate.') + '</div>';
    el.innerHTML = html; startQibla(b);
  } else if (name === 'tasbih') {
    html = ovHead(tr('তসবিহ', 'Tasbih')) + '<div class="seg" style="margin-bottom:6px">' + [33, 99, 100].map(function (v) { return '<button class="' + (TAS.target === v ? 'on' : '') + '" data-act="tastarget" data-v="' + v + '">' + n(v) + '</button>'; }).join('') + '</div>' +
      '<button class="tc" data-act="tas"><b id="tc">' + n(TAS.count) + '</b><span id="tr">' + tr('লক্ষ্য ', 'Target ') + n(TAS.target) + tr(', পূর্ণ ', ', rounds ') + n(TAS.rounds) + tr(' বার', '') + '</span></button>' +
      '<div style="text-align:center"><button class="btn alt" data-act="tasreset">' + tr('রিসেট', 'Reset') + '</button></div>';
    el.innerHTML = html;
  } else if (name === 'surah') {
    if (!AP) {
      el.innerHTML = ovHead(tr('সূরা শুনুন', 'Listen to a surah')) + '<div class="card">' + tr('এই সুবিধা শুধু অ্যাপে কাজ করে।', 'This works only inside the app.') + '</div>';
    } else {
      plr = null;
      el.innerHTML = ovHead(tr('সূরা শুনুন', 'Listen to a surah')) +
        '<input class="content-search" id="surahSearch" type="search" autocomplete="off" placeholder="' + tr('সূরা খুঁজুন…', 'Search surahs…') + '" aria-label="' + tr('সূরা খুঁজুন', 'Search surahs') + '">' +
        '<div id="surahResults">' + surahSearchMarkup('') + '</div>' +
        '<div class="muted sm" style="text-align:center">' + tr('শুনুন চাপলে প্লেয়ার ওই কার্ডেই খুলবে। স্ক্রিন বন্ধ করলেও চলবে, স্লাইডার টেনে যেকোনো জায়গা থেকে শোনা যাবে।', 'The player opens inside the card you tap. It keeps playing with the screen off; drag the slider to start from anywhere.') + '</div>';
      startSurPoll();
    }
  } else if (name === 'duaHub') {
    html = ovHead(tr('দোয়া এবং হাদিস', 'Dua and Hadith')) + '<div class="tiles inner-tiles"><button class="tile" data-act="collection" data-o="dua">' + IC.dua + tr('দোয়া', 'Duas') + '</button><button class="tile" data-act="collection" data-o="hadith">' + IC.dua + tr('হাদিস', 'Hadith') + '</button></div>';
    el.innerHTML = html;
  } else if (name === 'hadith') {
    html = ovHead(tr('হাদিস', 'Hadith')) +
      '<input class="content-search" id="hadithSearch" type="search" autocomplete="off" placeholder="' + tr('হাদিস খুঁজুন…', 'Search hadith…') + '" aria-label="' + tr('হাদিস খুঁজুন', 'Search hadith') + '">' +
      '<div id="hadithResults">' + hadithSearchMarkup('') + '</div>';
    el.innerHTML = html;
  } else if (name === 'namazEdu') {
    html = ovHead(tr('নামাজ শিক্ষা', 'Learn Salah')) +
      '<div class="card edu-intro"><b>' + tr('হানাফি মাজহাব অনুযায়ী নামাজ শিক্ষা', 'Salah according to the Hanafi school') + '</b><p class="muted sm">' + tr('ধাপে ধাপে শিখুন। স্থানীয় নির্ভরযোগ্য হানাফি আলেমের কাছে উচ্চারণ ও আমল যাচাই করে নেবেন।', 'Learn step by step. Verify recitation and practice with a qualified Hanafi scholar.') + '</p></div>' +
      '<button class="edu-prayer edu-full edu-first" data-act="edustep" data-v="method"><b>নামাজের নিয়ম</b><span>নিয়ত থেকে সালাম পর্যন্ত ধারাবাহিক নিয়ম</span></button>' +
      '<div class="edu-grid">' +
      [['fajr','ফজর','২ সুন্নত + ২ ফরজ'],['dhuhr','যোহর','৪ সুন্নত + ৪ ফরজ + ২ সুন্নত + ২ নফল'],['asr','আসর','৪ সুন্নত গায়রে মুয়াক্কাদা + ৪ ফরজ'],['maghrib','মাগরিব','৩ ফরজ + ২ সুন্নত + ২ নফল'],['isha','এশা','৪ সুন্নত গায়রে মুয়াক্কাদা + ৪ ফরজ + ২ সুন্নত + ২ নফল + ৩ বিতর']].map(function(x){ return '<button class="edu-prayer" data-act="edustep" data-v="'+x[0]+'"><b>'+x[1]+'</b><span>'+x[2]+'</span></button>'; }).join('') +
      '</div><button class="edu-prayer edu-full" data-act="edustep" data-v="witr"><b>' + tr('বিতর নামাজ', 'Witr prayer') + '</b><span>' + tr('হানাফি পদ্ধতিতে ৩ রাকাত বিতর', 'Three rak‘ahs of Witr in the Hanafi method') + '</span></button>';
    el.innerHTML = html;
  } else if (name === 'namazDetail') {
    var eduKey = window.__nnEduKey || 'method';
    var eduData = {
      method: ['নামাজের নিয়ম', '<div class="edu-steps">' +
        '<section class="edu-step"><div class="edu-visual" aria-hidden="true">🧼</div><div><b>১. পবিত্রতা অর্জন করুন</b><p>নামাজের আগে অজু করুন। শরীর, কাপড় ও নামাজের স্থান নাপাকিমুক্ত রাখুন এবং শরিয়ত নির্ধারিত সতর ঢেকে নিন।</p></div></section>' +
        '<section class="edu-step"><div class="edu-visual" aria-hidden="true">🕋</div><div><b>২. কিবলামুখী হয়ে দাঁড়ান</b><p>কাবা শরিফের দিকে মুখ করে সোজা দাঁড়ান। দাঁড়িয়ে নামাজ পড়তে সক্ষম হলে ফরজ নামাজ দাঁড়িয়ে আদায় করুন।</p></div></section>' +
        '<section class="edu-step"><div class="edu-visual" aria-hidden="true">🤲</div><div><b>৩. নিয়ত করুন</b><p>কোন ওয়াক্তের কত রাকাত এবং কোন ধরনের নামাজ পড়ছেন, তা মনে মনে স্থির করুন। নিয়ত মূলত অন্তরের ইচ্ছা।</p></div></section>' +
        '<section class="edu-step"><div class="edu-visual edu-pose pose-takbir" role="img" aria-label="দাঁড়িয়ে তাকবীরে তাহরিমা দেওয়ার চিত্র"></div><div><b>৪. তাকবীরে তাহরিমা</b><p>দুই হাত তুলে <b>“আল্লাহু আকবার”</b> বলে নামাজ শুরু করুন। (তাকবীরে তাহরিমা হলো নামাজে প্রবেশের শুরুর তাকবির; এটি বলার মাধ্যমে নামাজের বাইরের সাধারণ কাজ থেকে বিরত থাকা আবশ্যক হয়।)</p><p class="edu-ar">(اللّٰهُ أَكْبَرُ)</p></div></section>' +
        '<section class="edu-step"><div class="edu-visual edu-pose pose-qiyam" role="img" aria-label="নামাজে দাঁড়িয়ে হাত বাঁধার চিত্র"></div><div><b>৫. সানা পড়ুন</b><p>বাংলা উচ্চারণ: <b>সুবহানাকাল্লাহুম্মা ওয়া বিহামদিকা, ওয়া তাবারাকাসমুকা, ওয়া তা‘আলা জাদ্দুকা, ওয়া লা ইলাহা গাইরুক।</b></p><p class="edu-ar">(سُبْحَانَكَ اللّٰهُمَّ وَبِحَمْدِكَ وَتَبَارَكَ اسْمُكَ وَتَعَالَىٰ جَدُّكَ وَلَا إِلٰهَ غَيْرُكَ)</p></div></section>' +
        '<section class="edu-step"><div class="edu-visual edu-pose pose-qiyam" role="img" aria-label="নামাজে দাঁড়িয়ে হাত বাঁধার চিত্র"></div><div><b>৬. কিরাত পড়ুন</b><p>প্রথম রাকাতে সানার পর আউযুবিল্লাহ ও বিসমিল্লাহ পড়ুন। এরপর সূরা ফাতিহা এবং একটি সূরা বা কুরআনের কিছু আয়াত পড়ুন। পরের রাকাতগুলোতে সানা পড়বেন না; শুরু করবেন বিসমিল্লাহ ও সূরা ফাতিহা দিয়ে।</p></div></section>' +
        '<section class="edu-step"><div class="edu-visual edu-pose pose-ruku" role="img" aria-label="রুকুর চিত্র"></div><div><b>৭. রুকু করুন</b><p>“আল্লাহু আকবার” বলে রুকুতে যান। রুকুতে অন্তত তিনবার বলুন: <b>সুবহানা রব্বিয়াল আযীম।</b></p><p class="edu-ar">(سُبْحَانَ رَبِّيَ الْعَظِيمِ)</p></div></section>' +
        '<section class="edu-step"><div class="edu-visual edu-neutral" role="img" aria-label="রুকু থেকে সোজা হয়ে দাঁড়ানোর চিত্র">↟</div><div><b>৮. রুকু থেকে সোজা হয়ে দাঁড়ান</b><p>উঠতে উঠতে বলুন <b>সামিআল্লাহু লিমান হামিদাহ</b> এবং সোজা হয়ে দাঁড়িয়ে বলুন <b>রব্বানা লাকাল হামদ।</b></p><p class="edu-ar">(سَمِعَ اللّٰهُ لِمَنْ حَمِدَهُ) — (رَبَّنَا لَكَ الْحَمْدُ)</p></div></section>' +
        '<section class="edu-step"><div class="edu-visual edu-pose pose-sujud" role="img" aria-label="সিজদার চিত্র"></div><div><b>৯. দুইটি সিজদা করুন</b><p>“আল্লাহু আকবার” বলে সিজদায় যান। অন্তত তিনবার বলুন <b>সুবহানা রব্বিয়াল আ‘লা।</b> এরপর তাকবির বলে বসুন, আবার তাকবির বলে দ্বিতীয় সিজদা করুন। দ্বিতীয় সিজদার মাধ্যমে এক রাকাত পূর্ণ হয়।</p><p class="edu-ar">(سُبْحَانَ رَبِّيَ الْأَعْلَىٰ)</p></div></section>' +
        '<section class="edu-step"><div class="edu-visual edu-pose pose-sitting" role="img" aria-label="নামাজের বৈঠকের চিত্র"></div><div><b>১০. আত্তাহিয়াতু পড়ুন</b><p>দুই রাকাত শেষে বৈঠকে বসে সম্পূর্ণ আত্তাহিয়াতু পড়ুন। তিন বা চার রাকাতের নামাজে প্রথম বৈঠকেও আত্তাহিয়াতু পড়ে দাঁড়িয়ে যাবেন; শেষ বৈঠকে এরপর দরুদে ইব্রাহিম ও দোয়া মাসুরা পড়বেন।</p><p><b>বাংলা উচ্চারণ:</b> আত্তাহিয়্যাতু লিল্লাহি ওয়াস্‌সালাওয়াতু ওয়াত্‌তাইয়্যিবাতু। আসসালামু আলাইকা আইয়্যুহান নাবিয়্যু ওয়া রাহমাতুল্লাহি ওয়া বারাকাতুহু। আসসালামু আলাইনা ওয়া আলা ইবাদিল্লাহিস সালিহীন। আশহাদু আল্লা ইলাহা ইল্লাল্লাহু ওয়া আশহাদু আন্না মুহাম্মাদান আবদুহু ওয়া রাসুলুহু।</p><p class="edu-ar">(التَّحِيَّاتُ لِلّٰهِ وَالصَّلَوَاتُ وَالطَّيِّبَاتُ، السَّلَامُ عَلَيْكَ أَيُّهَا النَّبِيُّ وَرَحْمَةُ اللّٰهِ وَبَرَكَاتُهُ، السَّلَامُ عَلَيْنَا وَعَلَىٰ عِبَادِ اللّٰهِ الصَّالِحِينَ، أَشْهَدُ أَنْ لَا إِلٰهَ إِلَّا اللّٰهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ)</p></div></section>' +
        '<div class="edu-last"><h3>শেষ বৈঠক</h3><p>শেষ রাকাতের দ্বিতীয় সিজদার পর বসে প্রথমে আত্তাহিয়াতু পড়ুন। এরপর ধারাবাহিকভাবে নিচের দরুদ ও দোয়া পড়ুন।</p><b>দরুদে ইব্রাহিম — বাংলা উচ্চারণ</b><p>আল্লাহুম্মা সাল্লি আলা মুহাম্মাদিওঁ ওয়া আলা আালি মুহাম্মাদিন, কামা সাল্লাইতা আলা ইব্রাহিমা ওয়া আলা আালি ইব্রাহিমা, ইন্নাকা হামিদুম মাজিদ। আল্লাহুম্মা বারিক আলা মুহাম্মাদিওঁ ওয়া আলা আালি মুহাম্মাদিন, কামা বারাকতা আলা ইব্রাহিমা ওয়া আলা আালি ইব্রাহিমা, ইন্নাকা হামিদুম মাজিদ।</p><p class="edu-ar">(اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ وَعَلَىٰ آلِ مُحَمَّدٍ كَمَا صَلَّيْتَ عَلَىٰ إِبْرَاهِيمَ وَعَلَىٰ آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ، اللَّهُمَّ بَارِكْ عَلَىٰ مُحَمَّدٍ وَعَلَىٰ آلِ مُحَمَّدٍ كَمَا بَارَكْتَ عَلَىٰ إِبْرَاهِيمَ وَعَلَىٰ آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ)</p><b>দোয়া মাসুরা — বাংলা উচ্চারণ</b><p>আল্লাহুম্মা ইন্নি জালামতু নাফসি জুলমান কাছিরাওঁ, ওয়া লা ইয়াগফিরুয যুনুবা ইল্লা আনতা, ফাগফিরলি মাগফিরাতাম মিন ইনদিকা, ওয়ারহামনি, ইন্নাকা আনতাল গাফুরুর রাহিম।</p><p class="edu-ar">(اللَّهُمَّ إِنِّي ظَلَمْتُ نَفْسِي ظُلْمًا كَثِيرًا وَلَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ، فَاغْفِرْ لِي مَغْفِرَةً مِنْ عِنْدِكَ وَارْحَمْنِي، إِنَّكَ أَنْتَ الْغَفُورُ الرَّحِيمُ)</p><b>ডানে-বামে সালাম ফেরান</b><p>প্রথমে ডান দিকে, এরপর বাম দিকে মুখ ফিরিয়ে বলুন: <b>আসসালামু আলাইকুম ওয়া রাহমাতুল্লাহ।</b></p><p class="edu-ar">(السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللّٰهِ)</p></div>' +
        '</div>'],
      fajr: ['ফজরের নামাজ', '<div class="edu-paras">' +
        '<p><b>১. দুই রাকাত সুন্নতে মুয়াক্কাদা:</b> ফজরের ফরজের আগে দুই রাকাত সুন্নত পড়বেন। প্রথম রাকাতে সানা, আউযুবিল্লাহ, বিসমিল্লাহ, সূরা ফাতিহা ও অন্য একটি সূরা পড়ে রুকু-সিজদা করবেন। দ্বিতীয় রাকাতেও বিসমিল্লাহ, সূরা ফাতিহা ও অন্য একটি সূরা পড়ে দুই সিজদার পর বৈঠকে আত্তাহিয়াতু, দরুদ ও দোয়া পড়ে সালাম ফেরাবেন।</p>' +
        '<p><b>২. দুই রাকাত ফরজ:</b> সুন্নতের পর দুই রাকাত ফরজ আদায় করবেন। জামাতে হলে ইমামের অনুসরণ করবেন। একা পড়লে উভয় রাকাতে সূরা ফাতিহার সঙ্গে অন্য একটি সূরা বা আয়াত পড়বেন। দ্বিতীয় রাকাতের দুই সিজদার পর শেষ বৈঠকে আত্তাহিয়াতু, দরুদে ইব্রাহিম ও দোয়া মাসুরা পড়ে ডানে-বামে সালাম ফেরাবেন।</p>' +
        '</div>'],
      dhuhr: ['যোহরের নামাজ', '<div class="edu-paras">' +
        '<p><b>১. চার রাকাত সুন্নতে মুয়াক্কাদা:</b> ফরজের আগে চার রাকাত সুন্নত পড়বেন। চার রাকাতেই সূরা ফাতিহার সঙ্গে অন্য সূরা পড়বেন। দ্বিতীয় রাকাতের পর প্রথম বৈঠকে আত্তাহিয়াতু পড়ে তৃতীয় রাকাতে দাঁড়াবেন; চতুর্থ রাকাত শেষে শেষ বৈঠক করে সালাম ফেরাবেন।</p>' +
        '<p><b>২. চার রাকাত ফরজ:</b> এরপর চার রাকাত ফরজ। প্রথম দুই রাকাতে সূরা ফাতিহার সঙ্গে অন্য সূরা পড়বেন; তৃতীয় ও চতুর্থ রাকাতে শুধু সূরা ফাতিহা পড়বেন। দ্বিতীয় রাকাতের পর প্রথম বৈঠক এবং চতুর্থ রাকাতের পর শেষ বৈঠক করে সালাম ফেরাবেন। জামাতে ইমামের অনুসরণ করবেন।</p>' +
        '<p><b>৩. দুই রাকাত সুন্নতে মুয়াক্কাদা:</b> ফরজের পর দুই রাকাত সুন্নত পড়বেন। উভয় রাকাতে ফাতিহার সঙ্গে অন্য সূরা পড়ে দ্বিতীয় রাকাত শেষে শেষ বৈঠক ও সালাম করবেন।</p>' +
        '<p><b>৪. দুই রাকাত নফল:</b> ইচ্ছা করলে সুন্নতের পর আরও দুই রাকাত নফল পড়তে পারেন। এটি ঐচ্ছিক।</p>' +
        '</div>'],
      asr: ['আসরের নামাজ', '<div class="edu-paras">' +
        '<p><b>১. চার রাকাত সুন্নতে গায়রে মুয়াক্কাদা:</b> ফরজের আগে চার রাকাত সুন্নত পড়া যায়। চার রাকাতেই সূরা ফাতিহার সঙ্গে অন্য সূরা পড়বেন। দ্বিতীয় রাকাতের বৈঠকে আত্তাহিয়াতু ও দরুদ পড়ে তৃতীয় রাকাতে দাঁড়াবেন; তৃতীয় রাকাতের শুরুতে সানা পড়ে কিরাত চালিয়ে যাবেন। চতুর্থ রাকাত শেষে শেষ বৈঠক করে সালাম ফেরাবেন।</p>' +
        '<p><b>২. চার রাকাত ফরজ:</b> এরপর চার রাকাত ফরজ আদায় করবেন। প্রথম দুই রাকাতে ফাতিহার সঙ্গে অন্য সূরা, শেষ দুই রাকাতে শুধু ফাতিহা পড়বেন। দ্বিতীয় রাকাতের পর প্রথম বৈঠক এবং চতুর্থ রাকাতের পর শেষ বৈঠক করবেন। জামাতে হলে ইমামের অনুসরণ করবেন।</p>' +
        '</div>'],
      maghrib: ['মাগরিবের নামাজ', '<div class="edu-paras">' +
        '<p><b>১. তিন রাকাত ফরজ:</b> প্রথম দুই রাকাতে সূরা ফাতিহার সঙ্গে অন্য সূরা পড়বেন। দ্বিতীয় রাকাতের পর প্রথম বৈঠকে শুধু আত্তাহিয়াতু পড়ে তৃতীয় রাকাতে দাঁড়াবেন। তৃতীয় রাকাতে শুধু সূরা ফাতিহা পড়ে রুকু ও দুই সিজদা করবেন। এরপর শেষ বৈঠকে আত্তাহিয়াতু, দরুদে ইব্রাহিম ও দোয়া মাসুরা পড়ে সালাম ফেরাবেন।</p>' +
        '<p><b>২. দুই রাকাত সুন্নতে মুয়াক্কাদা:</b> ফরজের পর দুই রাকাত সুন্নত পড়বেন। উভয় রাকাতে সূরা ফাতিহার সঙ্গে অন্য সূরা পড়বেন। দ্বিতীয় রাকাত শেষে শেষ বৈঠক করে সালাম ফেরাবেন।</p>' +
        '<p><b>৩. দুই রাকাত নফল:</b> ইচ্ছা করলে সুন্নতের পর দুই রাকাত নফল পড়তে পারেন। এটি ঐচ্ছিক।</p>' +
        '</div>'],
      isha: ['এশার নামাজ', '<div class="edu-paras">' +
        '<p><b>১. চার রাকাত সুন্নতে গায়রে মুয়াক্কাদা:</b> ফরজের আগে চার রাকাত সুন্নত পড়া যায়। চার রাকাতেই ফাতিহার সঙ্গে অন্য সূরা পড়বেন। দ্বিতীয় রাকাতের বৈঠকে আত্তাহিয়াতু ও দরুদ পড়ে তৃতীয় রাকাতে দাঁড়িয়ে সানা, আউযুবিল্লাহ ও বিসমিল্লাহ পড়ে কিরাত শুরু করবেন। চতুর্থ রাকাত শেষে শেষ বৈঠক করে সালাম ফেরাবেন।</p>' +
        '<p><b>২. চার রাকাত ফরজ:</b> প্রথম দুই রাকাতে ফাতিহার সঙ্গে অন্য সূরা পড়বেন; তৃতীয় ও চতুর্থ রাকাতে শুধু ফাতিহা পড়বেন। দ্বিতীয় রাকাতের পর প্রথম বৈঠক, চতুর্থ রাকাতের পর শেষ বৈঠক করবেন।</p>' +
        '<p><b>৩. দুই রাকাত সুন্নতে মুয়াক্কাদা:</b> ফরজের পর দুই রাকাত সুন্নত পড়বেন। দুই রাকাতেই ফাতিহার সঙ্গে অন্য সূরা পড়ে শেষ বৈঠক ও সালাম করবেন।</p>' +
        '<p><b>৪. দুই রাকাত নফল:</b> ইচ্ছা করলে দুই রাকাত নফল পড়তে পারেন।</p>' +
        '<p><b>৫. তিন রাকাত বিতর ওয়াজিব:</b> হানাফি মাজহাবে এশার পর তিন রাকাত বিতর ওয়াজিব। এর বিস্তারিত নিয়ম ও দোয়া কুনুত জানতে “বিতর নামাজ” অংশ দেখুন।</p>' +
        '<p><b>৬. দুই রাকাত নফল:</b> বিতরের পর ইচ্ছা করলে আরও দুই রাকাত নফল পড়তে পারেন।</p>' +
        '</div>'],
      witr: ['বিতর নামাজ', '<div class="edu-paras">' +
        '<p><b>১. নিয়ত ও প্রথম রাকাত:</b> তিন রাকাত বিতর ওয়াজিবের নিয়ত করে তাকবীরে তাহরিমা বলুন। সানা, আউযুবিল্লাহ, বিসমিল্লাহ, সূরা ফাতিহা ও অন্য সূরা পড়ে রুকু এবং দুই সিজদা করুন।</p>' +
        '<p><b>২. দ্বিতীয় রাকাত:</b> দাঁড়িয়ে বিসমিল্লাহ, সূরা ফাতিহা ও অন্য সূরা পড়ুন। রুকু ও দুই সিজদার পর বসে শুধু আত্তাহিয়াতু পড়ে তৃতীয় রাকাতের জন্য দাঁড়ান।</p>' +
        '<p><b>৩. তৃতীয় রাকাত:</b> বিসমিল্লাহ, সূরা ফাতিহা ও অন্য একটি সূরা পড়ুন। এরপর “আল্লাহু আকবার” বলে দুই হাত কান পর্যন্ত তুলে আবার হাত বাঁধুন। তারপর দোয়া কুনুত পড়ুন। দোয়া শেষে রুকু, দুই সিজদা এবং শেষ বৈঠক করে সালাম ফেরান।</p>' +
        '<div class="edu-recitation"><b>দোয়া কুনুত — বাংলা উচ্চারণ</b><p>আল্লাহুম্মা ইন্না নাসতা‘ঈনুকা ওয়া নাস্তাগফিরুকা, ওয়া নু’মিনু বিকা ওয়া নাতাওয়াক্কালু আলাইকা, ওয়া নুছনি আলাইকাল খাইরা, ওয়া নাশকুরুকা ওয়া লা নাকফুরুকা, ওয়া নাখলাউ ওয়া নাতরুকু মাইয়্যাফজুরুক। আল্লাহুম্মা ইয়্যাকা না‘বুদু, ওয়া লাকা নুসাল্লি ওয়া নাসজুদু, ওয়া ইলাইকা নাস‘আ ওয়া নাহফিদু, ওয়া নারজু রাহমাতাকা ওয়া নাখশা আযাবাকা, ইন্না আযাবাকা বিল কুফফারি মুলহিক।</p><b>আরবি</b><p class="edu-ar">اللَّهُمَّ إِنَّا نَسْتَعِينُكَ وَنَسْتَغْفِرُكَ وَنُؤْمِنُ بِكَ وَنَتَوَكَّلُ عَلَيْكَ وَنُثْنِي عَلَيْكَ الْخَيْرَ وَنَشْكُرُكَ وَلَا نَكْفُرُكَ وَنَخْلَعُ وَنَتْرُكُ مَنْ يَفْجُرُكَ ۝ اللَّهُمَّ إِيَّاكَ نَعْبُدُ وَلَكَ نُصَلِّي وَنَسْجُدُ وَإِلَيْكَ نَسْعَى وَنَحْفِدُ وَنَرْجُو رَحْمَتَكَ وَنَخْشَى عَذَابَكَ إِنَّ عَذَابَكَ بِالْكُفَّارِ مُلْحِقٌ</p></div>' +
        '</div>']
    };
    var ed = eduData[eduKey] || eduData.method;
    var edBody = (eduKey === 'method' || ['fajr','dhuhr','asr','maghrib','isha','witr'].indexOf(eduKey) >= 0) ? ed[1] : '<p>' + ed[1] + '</p>';
    html = ovHead(tr(ed[0], ed[0])) + '<div class="card edu-detail"><h3>' + ed[0] + '</h3>' + edBody + '<div class="edu-note">' + tr('নোট: এটি প্রাথমিক নির্দেশিকা। জামাতে ইমামের অনুসরণ, মাসবুকের বিধান, ভুল হলে সিজদায়ে সাহু এবং নারী-পুরুষের কিছু মাসআলায় বিস্তারিত জানতে নির্ভরযোগ্য হানাফি আলেমের শিক্ষা নিন।', 'Note: This is an introductory guide. Learn detailed rulings on congregation, missed rak‘ahs, sajdah sahw and other jurisprudential details from a qualified Hanafi scholar.') + '</div></div>';
    el.innerHTML = html;
  } else if (name === 'kalima') {
    html = ovHead(tr('কালেমা', 'Kalima')) + collectionMarkup(KALIMAS, 'kalima');
    el.innerHTML = html;
  } else if (name === 'dua') {
    html = ovHead(tr('দোয়া', 'Duas')) +
      '<input class="content-search" id="duaSearch" type="search" autocomplete="off" placeholder="' + tr('দোয়া খুঁজুন…', 'Search duas…') + '" aria-label="' + tr('দোয়া খুঁজুন', 'Search duas') + '">' +
      '<div id="duaResults">' + duaSearchMarkup('') + '</div>';
    el.innerHTML = html;
  }
  el.hidden = false; el.scrollTop = 0;
}
function closeOv() {
  if (!ovName) return;
  if (ovParent) { var parent = ovParent; ovParent = null; openOv(parent, true); return; }
  stopQibla(); stopSurPoll(); ovName = null; document.getElementById('ov').hidden = true;
  render();
}
var SURAHS = [
  // Non-surah recitations always appear first; full Quran surahs follow canonical order.
  { id: 'ayatulkursi', bn: 'আয়াতুল কুরসি', en: 'Ayat al-Kursi', min: 2 },
  { id: 'tinkul', bn: 'তিন কুল', en: 'The Three Quls', min: 2 },
  { id: 'hashr', bn: 'হাশরের শেষ ৩ আয়াত', en: 'Last 3 ayat of Al-Hashr', min: 2 },
  { id: 'yaseen', no: 36, bn: 'সূরা ইয়াসিন', en: 'Surah Yasin', min: 42 },
  { id: 'arrahman', no: 55, bn: 'সূরা আর রহমান', en: 'Surah Ar-Rahman', min: 17 },
  { id: 'waqiah', no: 56, bn: 'সূরা ওয়াকিয়াহ', en: "Surah Al-Waqi'ah", min: 18 },
  { id: 'mulk', no: 67, bn: 'সূরা মুলক', en: 'Surah Al-Mulk', min: 15 }
];
var sur = { id: '', playing: false, pos: 0, dur: 0 }, surTimer = null, seeking = false, lastSeek = 0, lastCmd = 0;
function sName(id) { for (var i = 0; i < SURAHS.length; i++) if (SURAHS[i].id === id) return L2([SURAHS[i].bn, SURAHS[i].en]); return ''; }
function fmtMS(ms) {
  var s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
  return n((h ? h + ':' + pad(m) : pad(m)) + ':' + pad(x));
}
var plr = null;
function surPlayerEl() {
  if (!plr) {
    plr = document.createElement('div'); plr.className = 'sp-in';
    plr.innerHTML = '<input type="range" id="sl" min="0" max="1000" value="0" data-ch="seek">' +
      '<div class="ptm num"><span id="sp1">' + n('00:00') + '</span><span id="sp2">' + n('00:00') + '</span></div>' +
      '<div class="pc"><button class="sk" data-act="sk" data-d="-10000" aria-label="-10s">' + IC.back10 + '</button><button class="pp" id="spp" data-act="stg" aria-label="play">' + IC.play + '</button><button class="sk" data-act="sk" data-d="10000" aria-label="+10s">' + IC.fwd10 + '</button></div>' +
      '<div style="text-align:center;margin-top:10px"><button class="btn alt sm" data-act="sstop">' + tr('বন্ধ করুন', 'Stop') + '</button></div>';
  }
  return plr;
}
function paintSur() {
  var host = null;
  Array.prototype.forEach.call(document.querySelectorAll('.sur'), function (c) {
    var on = c.getAttribute('data-id') === sur.id;
    c.className = 'card sur' + (on ? ' on' : '');
    if (on) host = c.querySelector('.sp');
  });
  var p = surPlayerEl();
  if (!host) { if (p.parentNode) p.parentNode.removeChild(p); return; }
  if (p.parentNode !== host) {
    host.appendChild(p);
    setTimeout(function () { try { host.parentNode.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { } }, 60);
  }
  var sl = p.querySelector('#sl'), dur = sur.dur || 0, pos = sur.pos || 0;
  if (!seeking && Date.now() - lastSeek > 900) sl.value = dur ? Math.round(pos / dur * 1000) : 0;
  if (!seeking) p.querySelector('#sp1').textContent = fmtMS(pos);
  p.querySelector('#sp2').textContent = fmtMS(dur);
  p.querySelector('#spp').innerHTML = sur.playing ? IC.pause : IC.play;
}
function surPoll() {
  if (!AP || !AP.surahState) return;
  AP.surahState().then(function (r) {
    if (!r.id && Date.now() - lastCmd < 2000) return;
    sur = { id: r.id || '', playing: !!r.playing, pos: r.pos || 0, dur: r.dur || 0 };
    paintSur();
  }).catch(function () { });
}
function startSurPoll() { stopSurPoll(); surPoll(); surTimer = setInterval(surPoll, 500); }
function stopSurPoll() { if (surTimer) { clearInterval(surTimer); surTimer = null; } }
function surSeek(ms) {
  if (!AP || !sur.id) return;
  ms = clamp(Math.round(ms), 0, Math.max(0, (sur.dur || 0) - 500));
  AP.surahSeek({ ms: ms }).catch(function () { });
  sur.pos = ms; lastSeek = Date.now(); lastCmd = Date.now(); paintSur();
}
function startQibla(b) {
  qiblaOn = true; heading = null; var hit = false, seen = false;
  function upd(h) {
    var d = document.getElementById('dial'); if (!d) return;
    d.style.transform = 'rotate(' + (-h) + 'deg)';
    var diff = ((b - h + 540) % 360) - 180, ok = Math.abs(diff) < 4;
    document.getElementById('cmp').className = 'compass' + (ok ? ' hit' : '');
    var m = document.getElementById('qmsg');
    if (m) m.textContent = ok ? tr('কিবলার দিকে মুখ করেছেন', 'You are facing the Qibla') : tr('ফোন ঘোরান যতক্ষণ কাবার আইকন উপরে না আসে', 'Turn until the Kaaba icon is at the top');
    if (ok && !hit) buzz(40); hit = ok;
  }
  window._qh = function (e) {
    var h = null;
    if (e.webkitCompassHeading != null) h = e.webkitCompassHeading;
    else if (e.alpha != null && (e.absolute || e.type === 'deviceorientationabsolute')) h = (360 - e.alpha) % 360;
    if (h == null) return; seen = true;
    if (heading == null) heading = h; else { var dd = ((h - heading + 540) % 360) - 180; heading = (heading + dd * 0.25 + 360) % 360; }
    upd(heading);
  };
  window.addEventListener('deviceorientationabsolute', window._qh, true);
  window.addEventListener('deviceorientation', window._qh, true);
  setTimeout(function () { var m = document.getElementById('qmsg'); if (qiblaOn && !seen && m) m.textContent = tr('কম্পাস সেন্সর পাওয়া যায়নি। নিচের ডিগ্রি দেখে দিক ঠিক করুন।', 'No compass sensor found. Use the bearing below.'); }, 2500);
}
function stopQibla() {
  qiblaOn = false;
  if (window._qh) { window.removeEventListener('deviceorientationabsolute', window._qh, true); window.removeEventListener('deviceorientation', window._qh, true); window._qh = null; }
}

/* ---------- render + events ---------- */
function applyInsets() {
  if (!AP || !AP.insets) return;
  AP.insets().then(function (r) {
    var st = document.documentElement.style;
    st.setProperty('--sat', r.top + 'px'); st.setProperty('--sab', r.bottom + 'px');
  }).catch(function () { });
}
var lastDark = null;
function applyBars() {
  if (!AP || !AP.setBars) return;
  var dark = S.theme === 'dark' || (S.theme === 'auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  if (dark === lastDark) return; lastDark = dark;
  AP.setBars({ dark: dark }).catch(function () { });
}
function applyTheme() {
  var r = document.documentElement;
  if (S.theme === 'auto') r.removeAttribute('data-theme'); else r.setAttribute('data-theme', S.theme);
  r.lang = S.lang === 'bn' ? 'bn' : 'en';
  applyBars();
}
function renderNav() {
  var items = [['home', IC.home, tr('আজ', 'Today')], ['cal', IC.cal, tr('ক্যালেন্ডার', 'Calendar')], ['track', IC.chart, tr('ট্র্যাকার', 'Tracker')], ['more', IC.more, tr('আরও', 'More')]];
  document.getElementById('nav').innerHTML = items.map(function (x) { return '<button class="' + (tab === x[0] ? 'on' : '') + '" data-act="nav" data-t="' + x[0] + '">' + x[1] + '<span>' + x[2] + '</span></button>'; }).join('');
}
function render() {
  var m = document.getElementById('main'), sc = m.scrollTop;
  m.innerHTML = tab === 'home' ? renderHome() : tab === 'cal' ? renderCal() : tab === 'track' ? renderTrack() : renderMore();
  m.scrollTop = sc; renderNav(); applyTheme();
}
function setTab(t) { tab = t; render(); document.getElementById('main').scrollTop = 0; }
function useGps() {
  if (!navigator.geolocation) { toast(tr('এই ফোনে লোকেশন সুবিধা নেই', 'Location is not available')); return; }
  toast(tr('লোকেশন খোঁজা হচ্ছে…', 'Finding your location…'));
  navigator.geolocation.getCurrentPosition(function (p) {
    S.loc = { mode: 'gps', lat: +p.coords.latitude.toFixed(4), lng: +p.coords.longitude.toFixed(4) };
    store.set('nn_locasked', true); saveS(); reschedule(); render(); toast(tr('লোকেশন ঠিক হয়েছে', 'Location set'));
  }, function () {
    toast(tr('লোকেশন পাওয়া যায়নি। লোকেশন অনুমতি দিন অথবা জেলা বেছে নিন।', 'Could not get location. Allow location access or pick a district.'));
  }, { timeout: 25000, maximumAge: 600000 });
}
function tasTap() {
  TAS.count++;
  if (TAS.count >= TAS.target) { TAS.count = 0; TAS.rounds++; buzz([70, 50, 70]); } else buzz(12);
  store.set('nn_tas', TAS);
  var c = document.getElementById('tc'), r = document.getElementById('tr');
  if (c) c.textContent = n(TAS.count);
  if (r) r.textContent = tr('লক্ষ্য ', 'Target ') + n(TAS.target) + tr(', পূর্ণ ', ', rounds ') + n(TAS.rounds) + tr(' বার', '');
}
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

document.addEventListener('click', function (e) {
  if (e.target && e.target.id === 'sheet') { hideSheet(); return; }
  var el = e.target.closest('[data-act]'); if (!el) return;
  var a = el.dataset.act, p = el.dataset.p, d = +el.dataset.d, v = el.dataset.v;
  switch (a) {
    case 'nav': setTab(el.dataset.t); break;
    case 'tick':
      var k = key(nowYMD()), arr = (PRAYED[k] || [false, false, false, false, false]).slice(), ix = FIVE.indexOf(p);
      if (ix < 0) break; arr[ix] = !arr[ix]; PRAYED[k] = arr; store.set('nn_prayed', PRAYED); buzz(10); render(); break;
    case 'mode':
      var cur = S.modes[p];
      S.modes[p] = p === 'sunrise' ? (cur === 'off' ? 'notify' : 'off') : (cur === 'adhan' ? 'notify' : cur === 'notify' ? 'off' : 'adhan');
      saveS(); reschedule(); render();
      toast(pname(p, false) + ': ' + (S.modes[p] === 'adhan' ? tr('আজান', 'Adhan') : S.modes[p] === 'notify' ? tr('শুধু নোটিফিকেশন', 'Notification only') : tr('বন্ধ', 'Off')));
      break;
    case 'cprev': calM--; if (calM < 1) { calM = 12; calY--; } render(); break;
    case 'cnext': calM++; if (calM > 12) { calM = 1; calY++; } render(); break;
    case 'day': sel = { y: calY, m: calM, d: +el.dataset.d }; render(); break;
    case 'ctoday': calY = today.y; calM = today.m; sel = today; render(); break;
    case 'qp': QAZA[p] = (QAZA[p] || 0) + 1; store.set('nn_qaza', QAZA); render(); break;
    case 'qm': QAZA[p] = Math.max(0, (QAZA[p] || 0) - 1); store.set('nn_qaza', QAZA); render(); break;
    case 'fday': showSheet(fastSheet(el.dataset.k)); break;
    case 'fprev': fm.m--; if (fm.m < 1) { fm.m = 12; fm.y--; } render(); break;
    case 'fnext': fm.m++; if (fm.m > 12) { fm.m = 1; fm.y++; } render(); break;
    case 'fset': applyFast(el.dataset.k, v); break;
    case 'shclose': hideSheet(); break;
    case 'qyes': FS.days[el.dataset.k] = 'qaza'; saveFS(); hideSheet(); render(); break;
    case 'qno':
      if (hij(pk(el.dataset.k)).m === 9) { applyFast(el.dataset.k, 'farz'); }
      else { FS.days[el.dataset.k] = 'nafl'; saveFS(); hideSheet(); render(); toast(tr('নফল রোজা হিসেবে যোগ হলো', 'Recorded as a nafl fast')); }
      break;
    case 'qprev': FS.qazaPrev = Math.max(0, (FS.qazaPrev || 0) + d); saveFS(); render(); break;
    case 'ramend': var cr = ramList(); if (cr.length) { FS.ram[cr[cr.length - 1].hy].end = key(nowYMD()); saveFS(); render(); } break;
    case 'ptoggle': FS.periodOn = !FS.periodOn; saveFS(); render(); break;
    case 'pnowstart': applyFast(key(nowYMD()), 'pstart'); break;
    case 'pnowend': applyFast(key(nowYMD()), 'pend'); break;
    case 'pclear': showSheet('<div class="sh"><b class="sht">' + tr('মাসিকের তথ্য মুছবেন?', 'Delete period data?') + '</b><p>' + tr('সব মাসিকের তারিখ মুছে যাবে।', 'All period dates will be removed.') + '</p><div class="shb"><button class="btn" data-act="pclearyes">' + tr('হ্যাঁ, মুছুন', 'Yes, delete') + '</button><button class="btn alt" data-act="shclose">' + tr('না', 'No') + '</button></div></div>'); break;
    case 'pclearyes': FS.period = []; saveFS(); hideSheet(); render(); break;
    case 'updgo': startUpdDownload(); break;
    case 'updskip': if (upd) { S.skipVer = +upd.versionCode || 0; saveS(); } hideSheet(); break;
    case 'updinstall': if (AP) AP.installUpdate().then(function (r) { if (r.needPermission) toast(tr('অনুমতি দিয়ে ফিরে এসে আবার ‘ইনস্টল করুন’ চাপুন।', 'Allow it, then come back and tap Install again.')); }).catch(function () { }); break;
    case 'updtoggle': S.updCheck = S.updCheck === false; saveS(); render(); break;
    case 'updcheck': checkUpdate(true); break;
    case 'gsign': gSignIn(); break;
    case 'gout': S.gOn = false; S.gEmail = ''; S.gReady = false; saveS(); render(); toast(tr('সাইন আউট হয়েছে। Drive-এর আগের ব্যাকআপ থেকে যাবে।', 'Signed out. The earlier backup stays in your Drive.')); break;
    case 'gbackup': if (!S.gReady) { gRestore(); } else backupNow(true); break;
    case 'grestore': gRestore(); break;
    case 'grestoreyes': if (pendingRestore) { var bkj = null; try { bkj = JSON.parse(pendingRestore.text); } catch (e1) { } S.gReady = true; saveS(); hideSheet(); if (!bkj || !applyBackup(bkj)) toast(tr('ব্যাকআপটা পড়া যায়নি।', 'Could not read the backup.')); } break;
    case 'gkeep': S.gReady = true; saveS(); hideSheet(); render(); backupNow(true); break;
    case 'gperiod': S.gPeriod = !S.gPeriod; saveS(); render(); break;
    case 'fshare': if (AP) { var dd = new Date(); AP.shareBackup({ text: JSON.stringify(collectBackup()), name: 'Noor-Namaz-backup-' + dd.getFullYear() + '-' + pad(dd.getMonth() + 1) + '-' + pad(dd.getDate()) + '.json' }).catch(bkErr); } break;
    case 'frestore': var bf = document.getElementById('bkfile'); if (bf) bf.click(); break;
    case 'frestoreyes': if (pendingFile) { var pf = pendingFile; hideSheet(); applyBackup(pf); } break;
    case 'ov': ovParent = null; openOv(el.dataset.o); break;
    case 'collection': ovParent = 'duaHub'; openOv(el.dataset.o, true); break;
    case 'edustep': window.__nnEduKey = v; ovParent = 'namazEdu'; openOv('namazDetail', true); break;
    case 'close': if (clearOverlaySearch()) break; closeOv(false); break;
    case 'set':
      S[el.dataset.k] = v; saveS(); applyTheme(); reschedule(); render(); break;
    case 'adj': S.adj[p] = clamp((S.adj[p] || 0) + d, -30, 30); saveS(); reschedule(); render(); break;
    case 'hoff': S.hijriOffset = clamp(S.hijriOffset + d, -3, 3); saveS(); reschedule(); render(); break;
    case 'gps': useGps(); break;
    case 'locskip': store.set('nn_locasked', true); render(); break;
    case 'tabmore': setTab('more'); break;
    case 'p-notif': if (AP) { AP.requestNotifications().catch(function () { }); setTimeout(refreshStatus, 1500); } break;
    case 'p-exact': if (AP) AP.openExactAlarmSettings().catch(function () { }); break;
    case 'p-batt': if (AP) AP.openBatterySettings().catch(function () { }); break;
    case 'test': if (AP) AP.playNow({ prayer: p, title: tr('আজান পরীক্ষা', 'Adhan test'), text: 'Noor Namaz' }).catch(function () { }); break;
    case 'teststop': if (AP) AP.stop().catch(function () { }); break;
    case 'testin': if (AP) { AP.scheduleTest({ sec: 60 }).catch(function () { }); toast(tr('১ মিনিট পরে আজান বাজবে। এখন ফোন লক করে রাখুন।', 'The adhan will play in 1 minute. Lock the phone now.')); } break;
    case 'p-app': if (AP) AP.openAppSettings().catch(function () { }); break;
    case 'adoff': S.ad[p] = { m: 'min', v: clamp(((S.ad[p] || {}).v || 0) + d, 0, 180) }; saveS(); reschedule(); render(); break;
    case 'forb': S.forb[p] = clamp(S.forb[p] + d, 0, 60); saveS(); render(); break;
    case 'startn': S.startNotify = !S.startNotify; saveS(); reschedule(); render(); break;
    case 'surahplay':
      if (!AP) break;
      lastCmd = Date.now();
      if (sur.id === v) { AP.surahToggle().catch(function () { }); sur.playing = !sur.playing; }
      else { AP.surahPlay({ id: v, title: sName(v) }).catch(function () { }); sur = { id: v, playing: true, pos: 0, dur: 0 }; lastSeek = Date.now(); }
      paintSur(); break;
    case 'stg':
      if (!AP) break;
      if (sur.id) { lastCmd = Date.now(); AP.surahToggle().catch(function () { }); sur.playing = !sur.playing; paintSur(); }
      else toast(tr('আগে একটা সূরা বেছে নিন', 'Choose a surah first'));
      break;
    case 'sk': surSeek((sur.pos || 0) + d); break;
    case 'sstop': if (AP) { lastCmd = Date.now(); AP.surahStop().catch(function () { }); sur = { id: '', playing: false, pos: 0, dur: 0 }; paintSur(); } break;
    case 'adhanstop': if (AP) { AP.stop().catch(function () { }); adhanOn = false; paintAdhanBar(); toast(tr('আজান বন্ধ করা হয়েছে', 'Adhan stopped')); } break;
    case 'tas': tasTap(); break;
    case 'tastarget': TAS.target = +v; TAS.count = 0; store.set('nn_tas', TAS); openOv('tasbih', true); break;
    case 'tasreset': TAS.count = 0; TAS.rounds = 0; store.set('nn_tas', TAS); openOv('tasbih', true); break;
  }
});
document.addEventListener('input', function (e) {
  if (e.target && e.target.id === 'duaSearch') {
    var dr = document.getElementById('duaResults'); if (dr) dr.innerHTML = duaSearchMarkup(e.target.value);
    return;
  }
  if (e.target && e.target.id === 'surahSearch') {
    var sr = document.getElementById('surahResults'); if (sr) sr.innerHTML = surahSearchMarkup(e.target.value);
    return;
  }
  if (e.target && e.target.id === 'hadithSearch') {
    var hr = document.getElementById('hadithResults'); if (hr) hr.innerHTML = hadithSearchMarkup(e.target.value);
    return;
  }
  if (e.target && e.target.id === 'sl') {
    seeking = true;
    var p1 = document.getElementById('sp1'); if (p1 && sur.dur) p1.textContent = fmtMS(e.target.value / 1000 * sur.dur);
  }
});
document.addEventListener('change', function (e) {
  var el = e.target, c = el.getAttribute('data-ch'); if (!c) return;
  var pp = el.getAttribute('data-p');
  if (c === 'bkfile') { readBackupFile(el); return; }
  if (c === 'seek') { var ms = sur.dur ? el.value / 1000 * sur.dur : 0; seeking = false; surSeek(ms); return; }
  if (c === 'admode') setAdMode(pp, el.value);
  else if (c === 'admtime') setMosqueTime(pp, el.value);
  else if (c === 'adtime') S.ad[pp] = { m: 'time', v: el.value || '' };
  else if (c === 'city') S.loc = { mode: 'city', idx: +el.value };
  else if (c === 'method') S.method = el.value;
  else if (c === 'pre') S.pre = +el.value;
  saveS(); reschedule(); render();
});
/* Called by the Android back button (see MainActivity.java). Returns true when the app handled it. */
window.__nnBack = function () {
  if (sheetOpen()) { hideSheet(); return true; }
  if (ovName && clearOverlaySearch()) return true;
  if (ovName) { closeOv(); return true; }
  if (tab !== 'home') { setTab('home'); return true; }
  return false;
};
document.addEventListener('visibilitychange', function () {
  if (document.visibilityState !== 'visible') return;
  today = nowYMD(); lastDark = null; applyInsets(); refreshStatus(); reschedule(); if (!ovName) render();
  setTimeout(autoBackup, 2500);
});

var adhanOn = false;
function paintAdhanBar() {
  var b = document.getElementById('adhanbar'); if (!b) return;
  b.hidden = !adhanOn;
  document.documentElement.className = adhanOn ? 'adh' : '';
  if (adhanOn) b.innerHTML = '<span>' + tr('আজান চলছে', 'The adhan is playing') + '</span><button data-act="adhanstop">' + tr('বন্ধ করুন', 'Stop') + '</button>';
}
function adhanPoll() {
  if (!AP || !AP.adhanState) return;
  AP.adhanState().then(function (r) { var on = !!r.playing; if (on !== adhanOn) { adhanOn = on; paintAdhanBar(); } }).catch(function () { });
}
setInterval(adhanPoll, 1000);
var lastNext = '', lastForb = null;
setInterval(function () {
  var t = nowYMD();
  if (key(t) !== key(today)) { today = t; calY = t.y; calM = t.m; sel = t; reschedule(); if (!ovName) render(); return; }
  if (ovName || tab !== 'home') return;
  var ck = document.getElementById('clk'); if (ck) ck.textContent = clockStr();
  var cd = document.getElementById('cd'); if (!cd) return;
  var info = nextInfo(), id = info.next.p + info.next.t, left = info.next.t - Date.now();
  if (lastNext && lastNext !== id) { lastNext = id; render(); return; }
  lastNext = id;
  var fid = ''; forbidden(info.today).forEach(function (f) { if (Date.now() >= f.a && Date.now() < f.b) fid = f.id; });
  if (lastForb !== null && lastForb !== fid) { lastForb = fid; render(); return; }
  lastForb = fid;
  cd.textContent = fmtCD(left);
  var pg = document.getElementById('pg');
  if (pg) pg.style.width = Math.max(0, Math.min(100, (Date.now() - info.prev.t) / Math.max(1, info.next.t - info.prev.t) * 100)) + '%';
}, 1000);

applyTheme(); render(); refreshStatus(); reschedule(); loadAppInfo();
if (AP && S.updCheck !== false) setTimeout(function () { checkUpdate(false); }, 3500);
if (AP) setTimeout(autoBackup, 8000);
applyInsets(); setTimeout(applyInsets, 400); setTimeout(applyInsets, 1500);
window.addEventListener('resize', applyInsets);
})();
