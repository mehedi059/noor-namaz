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
  ad: {}, startNotify: false, forb: { sr: 15, zw: 6, ss: 15 }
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
IC.fwd10 = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="transform:scaleX(-1)"><path d="M12 5V2L7 6l5 4V7a6 6 0 11-6 6"/></svg>';
IC.phones = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14v-2a8 8 0 0116 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/></svg>';

/* ---------- state ---------- */
var tab = 'home', ovName = null, NS = null;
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
function renderTrack() {
  var t0 = nowYMD(), bars = '', total = 0, i, a;
  for (i = 6; i >= 0; i--) {
    var o = addDays(t0, -i); a = (PRAYED[key(o)] || []).filter(Boolean).length; total += a;
    bars += '<div><i class="' + (a >= 5 ? 'f' : (a > 0 ? 'p' : '')) + '" style="height:' + Math.max(5, a * 20) + '%"></i><span>' + L2(WD[dow(o)]) + '</span></div>';
  }
  var tk = (PRAYED[key(t0)] || []).filter(Boolean).length;
  var fk = key(t0), fastToday = !!FAST[fk], hNow = hij(t0), mCount = 0, rCount = 0, k;
  for (k in FAST) if (FAST[k]) {
    var p = k.split('-'), o2 = { y: +p[0], m: +p[1], d: +p[2] };
    if (o2.y === t0.y && o2.m === t0.m) mCount++;
    var hh = hij(o2); if (hh.m === 9 && hh.y === hNow.y) rCount++;
  }
  var qz = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha', 'witr'], qt = 0;
  var qrows = qz.map(function (p) {
    qt += QAZA[p] || 0;
    return '<div class="qz"><span>' + (p === 'witr' ? tr('বিতর', 'Witr') : L2(PN[p])) + '</span><span class="step"><button data-act="qm" data-p="' + p + '">−</button><span>' + n(QAZA[p] || 0) + '</span><button data-act="qp" data-p="' + p + '">+</button></span></div>';
  }).join('');
  return '<h2 style="margin-top:4px">' + tr('নামাজ (গত ৭ দিন)', 'Prayers (last 7 days)') + '</h2><div class="card"><div class="week">' + bars + '</div>' +
    '<div class="stat"><div><b>' + n(tk) + '/' + n(5) + '</b><small>' + tr('আজ', 'Today') + '</small></div><div><b>' + n(Math.round(total / 35 * 100)) + '%</b><small>' + tr('এই সপ্তাহ', 'This week') + '</small></div><div><b>' + n(streak()) + '</b><small>' + tr('টানা দিন', 'Day streak') + '</small></div></div>' +
    '<div class="muted sm" style="margin-top:8px">' + tr('নামাজ পড়ে হোম পেজে টিক দিন।', 'Tick prayers on the Home screen.') + '</div></div>' +
    '<h2>' + tr('রোজা', 'Fasting') + '</h2><div class="card"><div class="qz"><span>' + tr('আজ রোজা রেখেছি', 'I am fasting today') + '</span><button class="sw' + (fastToday ? ' on' : '') + '" data-act="fast"></button></div>' +
    '<div class="stat"><div><b>' + n(mCount) + '</b><small>' + tr('এই মাসে', 'This month') + '</small></div><div><b>' + n(rCount) + '/' + n(30) + '</b><small>' + tr('এই বছরের রমজান', "This year's Ramadan") + '</small></div></div></div>' +
    '<h2>' + tr('কাজা নামাজ', 'Qaza prayers') + '</h2><div class="card">' + qrows +
    '<div class="qz"><b>' + tr('মোট বাকি', 'Total remaining') + '</b><b>' + n(qt) + '</b></div></div>';
}

/* ---------- MORE (tools + settings + about) ---------- */
var DUAS = [
 ['আজানের পর দোয়া', 'Dua after the adhan', 'اللَّهُمَّ رَبَّ هَذِهِ الدَّعْوَةِ التَّامَّةِ وَالصَّلَاةِ الْقَائِمَةِ آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ', 'হে আল্লাহ, এই পূর্ণাঙ্গ আহ্বান ও প্রতিষ্ঠিত নামাজের প্রভু! মুহাম্মদ ﷺ-কে ওসিলা ও মর্যাদা দান করুন এবং তাঁকে সেই প্রশংসিত স্থানে পৌঁছান, যার প্রতিশ্রুতি আপনি তাঁকে দিয়েছেন।', 'O Allah, Lord of this perfect call and established prayer, grant Muhammad the Wasilah and virtue, and raise him to the praised station You promised him.'],
 ['মসজিদে প্রবেশের দোয়া', 'Entering the mosque', 'اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ', 'হে আল্লাহ, আমার জন্য আপনার রহমতের দরজাগুলো খুলে দিন।', 'O Allah, open for me the doors of Your mercy.'],
 ['মসজিদ থেকে বের হওয়ার দোয়া', 'Leaving the mosque', 'اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ', 'হে আল্লাহ, আমি আপনার অনুগ্রহ প্রার্থনা করছি।', 'O Allah, I ask You for Your bounty.'],
 ['সেহরির নিয়ত', 'Intention for the fast', 'وَبِصَوْمِ غَدٍ نَّوَيْتُ مِنْ شَهْرِ رَمَضَانَ', 'আমি রমজান মাসের আগামীকালের রোজার নিয়ত করলাম।', 'I intend to fast tomorrow in the month of Ramadan.'],
 ['ইফতারের দোয়া', 'Dua at iftar', 'ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ', 'পিপাসা মিটেছে, শিরাগুলো সিক্ত হয়েছে এবং ইনশাআল্লাহ প্রতিদান নিশ্চিত হয়েছে।', 'The thirst is gone, the veins are moist, and the reward is confirmed, if Allah wills.'],
 ['খাবারের শুরুতে', 'Before eating', 'بِسْمِ اللَّهِ', 'আল্লাহর নামে শুরু করছি।', 'In the name of Allah.'],
 ['খাবারের শেষে', 'After eating', 'الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنَا وَسَقَانَا وَجَعَلَنَا مُسْلِمِينَ', 'সকল প্রশংসা আল্লাহর, যিনি আমাদের খাইয়েছেন, পান করিয়েছেন এবং মুসলিম বানিয়েছেন।', 'All praise is for Allah who fed us, gave us drink, and made us Muslims.'],
 ['বাড়ি থেকে বের হওয়ার দোয়া', 'Leaving home', 'بِسْمِ اللَّهِ تَوَكَّلْتُ عَلَى اللَّهِ وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', 'আল্লাহর নামে, আল্লাহর ওপর ভরসা করলাম। আল্লাহ ছাড়া কোনো উপায় ও শক্তি নেই।', 'In the name of Allah, I trust in Allah; there is no power or might except with Allah.'],
 ['ঘুমানোর দোয়া', 'Before sleeping', 'اللَّهُمَّ بِاسْمِكَ أَمُوتُ وَأَحْيَا', 'হে আল্লাহ, আপনার নামেই আমি মরি এবং বাঁচি।', 'O Allah, in Your name I die and I live.'],
 ['ঘুম থেকে ওঠার দোয়া', 'On waking up', 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ', 'সকল প্রশংসা আল্লাহর, যিনি মৃত্যুর (ঘুমের) পর আমাদের জীবিত করেছেন, আর তাঁর কাছেই ফিরে যেতে হবে।', 'All praise is for Allah who gave us life after causing us to die, and to Him is the resurrection.'],
 ['দুনিয়া ও আখিরাতের কল্যাণ (সূরা বাকারা ২:২০১)', 'Good in this life and the next (2:201)', 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ', 'হে আমাদের রব, আমাদের দুনিয়াতে কল্যাণ দিন, আখিরাতেও কল্যাণ দিন এবং আমাদের জাহান্নামের আজাব থেকে রক্ষা করুন।', 'Our Lord, give us good in this world and good in the Hereafter, and protect us from the punishment of the Fire.']
];
var PRON = [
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
 'রব্বানা আ-তিনা ফিদ দুনইয়া হাসানাতাও ওয়া ফিল আ-খিরাতি হাসানাতাও ওয়া ক্বিনা ‘আযাবান না-র।'
];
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
  return '<div class="tiles"><button class="tile" data-act="ov" data-o="qibla">' + IC.qibla + tr('কিবলা', 'Qibla') + '</button><button class="tile" data-act="ov" data-o="tasbih">' + IC.tasbih + tr('তসবিহ', 'Tasbih') + '</button><button class="tile" data-act="ov" data-o="dua">' + IC.dua + tr('দোয়া', 'Duas') + '</button><button class="tile" data-act="ov" data-o="surah">' + IC.phones + tr('সূরা', 'Surah') + '</button></div>' +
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
    '<h2>' + tr('সম্পর্কে', 'About') + '</h2><div class="card about"><div class="lg">' + IC.mosque + '</div><b style="font-size:19px">Noor Namaz</b><p class="muted sm">' + tr('সংস্করণ ', 'Version ') + n(VERSION) + '</p>' +
    '<p>' + tr('তৈরি করেছেন', 'Developed by') + ' <b>Md. Mehedi Hasan</b></p>' +
    '<p class="sm"><a href="mailto:mehedisub59@gmail.com">mehedisub59@gmail.com</a></p>' +
    '<p class="sm"><a href="https://facebook.com/mehedi.am">facebook.com/mehedi.am</a></p>' +
    '<p class="sm"><a href="https://github.com/mehedi059">github.com/mehedi059</a></p>' +
    '<p class="muted sm" style="margin-top:8px">' + tr('সম্পূর্ণ ফ্রি, বিজ্ঞাপনমুক্ত ও অফলাইন। MIT লাইসেন্সে উন্মুক্ত।', 'Completely free, ad-free and offline. Open source under the MIT license.') + '</p></div>';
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
      el.innerHTML = ovHead(tr('সূরা শুনুন', 'Listen to a surah')) +
        '<div class="card player"><div class="spt" id="spt">' + tr('একটা সূরা বেছে নিন', 'Choose a surah') + '</div>' +
        '<input type="range" id="sl" min="0" max="1000" value="0" data-ch="seek">' +
        '<div class="ptm num"><span id="sp1">' + n('00:00') + '</span><span id="sp2">' + n('00:00') + '</span></div>' +
        '<div class="pc"><button class="sk" data-act="sk" data-d="-10000" aria-label="-10s">' + IC.back10 + '</button><button class="pp" id="spp" data-act="stg" aria-label="play">' + IC.play + '</button><button class="sk" data-act="sk" data-d="10000" aria-label="+10s">' + IC.fwd10 + '</button></div>' +
        '<div style="text-align:center;margin-top:10px"><button class="btn alt sm" data-act="sstop">' + tr('বন্ধ করুন', 'Stop') + '</button></div></div>' +
        SURAHS.map(function (s) {
          return '<div class="card sur" data-id="' + s.id + '"><div style="flex:1"><b>' + L2([s.bn, s.en]) + '</b><div class="muted sm">' + tr(s.min <= 2 ? 'প্রায় ২ মিনিটের কম' : 'প্রায় ' + n(s.min) + ' মিনিট', s.min <= 2 ? 'Under 2 minutes' : 'About ' + s.min + ' min') + '</div></div><button class="btn" data-act="surahplay" data-v="' + s.id + '">' + tr('শুনুন', 'Play') + '</button></div>';
        }).join('') +
        '<div class="muted sm" style="text-align:center">' + tr('স্ক্রিন বন্ধ করলেও চলবে। স্লাইডার টেনে যেকোনো জায়গা থেকে শুনতে পারবেন।', 'Keeps playing with the screen off. Drag the slider to start from anywhere.') + '</div>';
      startSurPoll();
    }
  } else if (name === 'dua') {
    html = ovHead(tr('দোয়া', 'Duas')) + DUAS.map(function (d, di) {
      return '<div class="card dua"><div class="t">' + L2([d[0], d[1]]) + '</div><div class="ar">' + d[2] + '</div>' +
        '<div class="pr"><small>' + tr('বাংলা উচ্চারণ', 'Bangla pronunciation') + '</small>' + PRON[di] + '</div>' +
        '<div class="muted" style="margin-top:6px">' + (S.lang === 'bn' ? d[3] : d[4]) + '</div></div>';
    }).join('');
    el.innerHTML = html;
  }
  el.hidden = false; el.scrollTop = 0;
}
function closeOv() {
  if (!ovName) return;
  stopQibla(); stopSurPoll(); ovName = null; document.getElementById('ov').hidden = true;
  render();
}
var SURAHS = [
  { id: 'ayatulkursi', bn: 'আয়াতুল কুরসি', en: 'Ayat al-Kursi', min: 2 },
  { id: 'tinkul', bn: 'তিন কুল', en: 'The Three Quls', min: 2 },
  { id: 'yaseen', bn: 'সূরা ইয়াসিন', en: 'Surah Yasin', min: 42 },
  { id: 'arrahman', bn: 'সূরা আর রহমান', en: 'Surah Ar-Rahman', min: 17 },
  { id: 'waqiah', bn: 'সূরা ওয়াকিয়াহ', en: "Surah Al-Waqi'ah", min: 18 },
  { id: 'mulk', bn: 'সূরা মুলক', en: 'Surah Al-Mulk', min: 15 },
  { id: 'hashr', bn: 'হাশরের শেষ ৩ আয়াত', en: 'Last 3 ayat of Al-Hashr', min: 2 }
];
var sur = { id: '', playing: false, pos: 0, dur: 0 }, surTimer = null, seeking = false, lastSeek = 0, lastCmd = 0;
function sName(id) { for (var i = 0; i < SURAHS.length; i++) if (SURAHS[i].id === id) return L2([SURAHS[i].bn, SURAHS[i].en]); return ''; }
function fmtMS(ms) {
  var s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
  return n((h ? h + ':' + pad(m) : pad(m)) + ':' + pad(x));
}
function paintSur() {
  var sl = document.getElementById('sl'); if (!sl) return;
  var dur = sur.dur || 0, pos = sur.pos || 0;
  if (!seeking && Date.now() - lastSeek > 900) sl.value = dur ? Math.round(pos / dur * 1000) : 0;
  if (!seeking) document.getElementById('sp1').textContent = fmtMS(pos);
  document.getElementById('sp2').textContent = fmtMS(dur);
  document.getElementById('spp').innerHTML = sur.playing ? IC.pause : IC.play;
  document.getElementById('spt').textContent = sur.id ? sName(sur.id) : tr('একটা সূরা বেছে নিন', 'Choose a surah');
  Array.prototype.forEach.call(document.querySelectorAll('.sur'), function (c) { c.className = 'card sur' + (c.getAttribute('data-id') === sur.id ? ' on' : ''); });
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
    case 'fast': var fk = key(nowYMD()); if (FAST[fk]) delete FAST[fk]; else FAST[fk] = true; store.set('nn_fast', FAST); render(); break;
    case 'ov': openOv(el.dataset.o); break;
    case 'close': closeOv(false); break;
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
  if (e.target && e.target.id === 'sl') {
    seeking = true;
    var p1 = document.getElementById('sp1'); if (p1 && sur.dur) p1.textContent = fmtMS(e.target.value / 1000 * sur.dur);
  }
});
document.addEventListener('change', function (e) {
  var el = e.target, c = el.getAttribute('data-ch'); if (!c) return;
  var pp = el.getAttribute('data-p');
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
  if (ovName) { closeOv(); return true; }
  if (tab !== 'home') { setTab('home'); return true; }
  return false;
};
document.addEventListener('visibilitychange', function () {
  if (document.visibilityState !== 'visible') return;
  today = nowYMD(); lastDark = null; applyInsets(); refreshStatus(); reschedule(); if (!ovName) render();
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

applyTheme(); render(); refreshStatus(); reschedule();
applyInsets(); setTimeout(applyInsets, 400); setTimeout(applyInsets, 1500);
window.addEventListener('resize', applyInsets);
})();
