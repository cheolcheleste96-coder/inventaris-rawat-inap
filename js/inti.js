/* =====================================================================
 * inti.js — Utilitas, klien API, lapisan data (SWR + batch + prefetch),
 *           sesi, dan router instan (pola gas-scale-turbo2)
 * ===================================================================== */
(function (W) {
  'use strict';
  var CFG = W.CONFIG || {};

  /* ---------- Utilitas ---------- */
  var BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var BLS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  var U = {
    BLN: BLN, BLS: BLS, HARI: HARI, pad: pad,
    esc: function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); },
    iso: function (d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); },
    periode: function (d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1); },
    tgl: function (s) { if (!s) return '–'; var p = String(s).slice(0, 10).split('-'); if (p.length < 3) return s; return (+p[2]) + ' ' + BLS[+p[1] - 1] + ' ' + p[0]; },
    tglPanjang: function (s) { var p = String(s).slice(0, 10).split('-'); return (+p[2]) + ' ' + BLN[+p[1] - 1] + ' ' + p[0]; },
    hariTgl: function (s) { var p = String(s).split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]); return HARI[d.getDay()] + ', ' + U.tgl(s); },
    waktu: function (s) { if (!s) return '–'; s = String(s); return U.tgl(s.slice(0, 10)) + (s.length > 10 ? ', ' + s.slice(11, 16).replace(':', '.') : ''); },
    namaPeriode: function (p) { return BLN[+String(p).slice(5, 7) - 1] + ' ' + String(p).slice(0, 4); },
    selisih: function (a, b) { var x = String(a).split('-'), y = String(b).split('-'); return Math.round((new Date(+y[0], +y[1] - 1, +y[2]) - new Date(+x[0], +x[1] - 1, +x[2])) / 864e5); },
    rp: function (n) { return 'Rp' + Math.round(Number(n) || 0).toLocaleString('id-ID'); },
    rpS: function (n) { n = Number(n) || 0; return n >= 1e9 ? 'Rp' + (n / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' M' : n >= 1e6 ? 'Rp' + (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt' : U.rp(n); },
    angka: function (n) { return (Number(n) || 0).toLocaleString('id-ID'); },
    jamMenit: function () { var d = new Date(); return pad(d.getHours()) + '.' + pad(d.getMinutes()); },
    debounce: function (fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; },
    jeda: function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); },
    hash: function (d) { var s = JSON.stringify(d), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; },
    /* Unduh / buka berkas dari base64 (PDF dibuka di tab baru agar bisa langsung dicetak) */
    unduhB64: function (nama, mime, b64, buka) {
      var bin = atob(b64), arr = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      var url = URL.createObjectURL(new Blob([arr], { type: mime }));
      if (buka && /pdf|image/.test(mime)) { var w = W.open(url, '_blank'); if (w) return; }
      var a = document.createElement('a'); a.href = url; a.download = nama; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    },
    unduhTeks: function (nama, mime, teks) {
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([teks], { type: mime })); a.download = nama; document.body.appendChild(a); a.click(); a.remove();
    },
    csv: function (baris) { return '﻿' + baris.map(function (r) { return r.map(function (c) { c = String(c == null ? '' : c); return /[;"\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(';'); }).join('\r\n'); },
    bacaBerkas: function (f) {
      return new Promise(function (ok, gagal) {
        var r = new FileReader(); r.onload = function () { ok({ nama: f.name, mime: f.type || 'application/octet-stream', b64: String(r.result).split(',')[1] }); }; r.onerror = gagal; r.readAsDataURL(f);
      });
    },
    /* Kompres foto di browser (maks. 1600 px, JPEG 0,82) sebelum diunggah */
    kompres: function (f, maks) {
      maks = maks || 1600;
      if (!/^image\/(jpeg|png|webp)/.test(f.type)) return U.bacaBerkas(f);
      return new Promise(function (ok, gagal) {
        var img = new Image(), url = URL.createObjectURL(f);
        img.onload = function () {
          var k = Math.min(1, maks / Math.max(img.width, img.height)), c = document.createElement('canvas');
          c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          URL.revokeObjectURL(url);
          ok({ nama: f.name.replace(/\.\w+$/, '') + '.jpg', mime: 'image/jpeg', b64: c.toDataURL('image/jpeg', 0.82).split(',')[1] });
        };
        img.onerror = function () { URL.revokeObjectURL(url); U.bacaBerkas(f).then(ok, gagal); };
        img.src = url;
      });
    },
    salin: function (teks) { try { return navigator.clipboard.writeText(teks).then(function () { return true; }, function () { return false; }); } catch (e) { return Promise.resolve(false); } },
    simpanLokal: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } },
    bacaLokal: function (k, def) { try { var v = localStorage.getItem(k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } }
  };

  /* ---------- Bilah muat ---------- */
  var Muat = {
    n: 0, el: null,
    mulai: function () { this.el = this.el || document.getElementById('muat'); this.n++; if (this.el) { this.el.classList.add('on'); this.el.style.width = '35%'; var s = this; setTimeout(function () { if (s.n) s.el.style.width = '72%'; }, 400); } },
    selesai: function () { this.n = Math.max(0, this.n - 1); if (!this.n && this.el) { var e = this.el; e.style.width = '100%'; setTimeout(function () { e.classList.remove('on'); e.style.width = '0'; }, 250); } }
  };

  /* ---------- Klien API ---------- */
  var BACA = {};
  function aksiBaca(daftar) { daftar.split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; }); }
  aksiBaca('auth.boot dash.data inv.list inv.detail use.grid pinjam.list rusak.list rusak.detail kal.list surat.list kir.data rekap.data notif.list user.list set.get qr.lihat');
  /* Aksi 'berat' di server: tidak boleh masuk batch, dipanggil langsung dan tidak membatalkan cache data. */
  var LANGSUNG = {}, BACA_BERAT = {};
  'dok.verifikasi dok.templet audit.list berkas.lihat berkas.unggah notif.kuras notif.tes impor.pindai dok.cetak dok.templetBaru'.split(' ').forEach(function (a) { LANGSUNG[a] = 1; });
  'dok.verifikasi dok.templet audit.list berkas.lihat impor.pindai'.split(' ').forEach(function (a) { BACA_BERAT[a] = 1; });
  function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
  ApiError.prototype = Object.create(Error.prototype);
  var kurasNotif = U.debounce(function () { API.panggil('notif.kuras', {}, { diam: true }).catch(function () { }); }, 600);

  var API = {
    token: '', putus: false, lastMs: 0,
    siap: function () { return !!CFG.GAS_API_URL && /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(CFG.GAS_API_URL); },
    panggil: function (action, payload, o) {
      o = o || {};
      if (!this.siap()) return Promise.reject(new ApiError('CONFIG', 'Alamat server belum diisi di js/config.js.'));
      var self = this, req = { action: action, token: this.token, payload: payload || {} };
      if (o.sesudah) req.payload._sesudah = o.sesudah;
      if (!o.diam) Muat.mulai();
      return this._kirim(req, o, 0).then(function (res) {
        if (!o.diam) Muat.selesai();
        if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
        if (res.ms != null) self.lastMs = res.ms;
        if (res.nq > 0) kurasNotif();
        if (!res.ok) {
          var er = res.error || {};
          if (er.code === 'AUTH_REQUIRED' && action !== 'auth.login') Sesi.berakhir(er.message);
          throw new ApiError(er.code, er.message, er.fields);
        }
        if (!BACA[action] && !LANGSUNG[action] && action !== 'batch' && !o.tanpaSegar) Data.setelahTulis(o.sesudah, res.sesudah);
        return o.lengkap ? res : res.data;
      }, function (err) {
        if (!o.diam) Muat.selesai();
        throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
      });
    },
    _kirim: function (req, o, coba) {
      var self = this, ctrl = W.AbortController ? new AbortController() : null;
      var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 60000);
      var bolehUlang = BACA[req.action] || BACA_BERAT[req.action] || req.action === 'batch';
      return fetch(CFG.GAS_API_URL, {
        method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },   // simple request: tanpa preflight CORS
        body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Server membalas tidak valid. Periksa URL /exec dan akses "Siapa saja".'); } })
        .then(function (res) {
          self.putus = false; Shell.status && Shell.status(true);
          if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return U.jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          return res;
        }, function (err) {
          clearTimeout(batas);
          if (bolehUlang && coba < 2) return U.jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          self.putus = true; Shell.status && Shell.status(false);
          throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : 'Tidak dapat terhubung ke server. Periksa koneksi internet.');
        });
    },
    hangatkan: function (lingkup) {
      if (!this.siap()) return;
      try { var k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000) return; sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_API_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(function () { }); } catch (e) { }
    }
  };

  /* ---------- Lapisan data: SWR + dedupe + epoch + batch per tik + prefetch ---------- */
  var Data = {
    c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
    kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
    ambil: function (a, p, o) {
      o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
      this.dipakai[k] = 1;
      if (e && !o.paksa && !e.tulis) {
        if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true);
        return Promise.resolve(e.d);
      }
      return this._jaringan(a, p, k, false, o.paksa);
    },
    ada: function (a, p) { var e = this.c[this.kunci(a, p)]; return e && !e.tulis ? e.d : null; },
    _jaringan: function (a, p, k, latar, segarkan) {
      var self = this, ep = this.epoch;
      if (this.inflight[k]) return this.inflight[k];
      var pp = segarkan ? Object.assign({}, p, { _fresh: true }) : p;
      var pr = this._antre(a, pp, latar).then(function (d) {
        delete self.inflight[k];
        if (ep !== self.epoch && latar) return d;
        var lama = self.c[k], h = U.hash(d);
        self.c[k] = { d: d, t: Date.now(), h: h };
        self.simpanSesi();
        if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
        return d;
      }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
      this.inflight[k] = pr; return pr;
    },
    _antre: function (a, p, diam) {
      var self = this;
      return new Promise(function (ok, gagal) {
        if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
        self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
      });
    },
    _kirimAntre: function () {
      var q = this.antre; this.antre = null;
      while (q && q.length) {
        var paket = q.splice(0, 10);
        if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
        (function (paket) {
          API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) })
            .then(function (hasil) {
              paket.forEach(function (j, i) {
                var r = hasil[i] || {};
                if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); }
                if (r.ok) j.ok(r.data);
                else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); }
              });
            }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
        })(paket);
      }
    },
    setelahTulis: function (minta, hasil) {
      this.epoch++; var c = this.c, self = this;
      Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
      (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: U.hash(r.data) }; });
      this.simpanSesi();
    },
    tanam: function (a, p, d) { var k = this.kunci(a, p); this.c[k] = { d: d, t: Date.now(), h: U.hash(d) }; this.simpanSesi(); },
    hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + Sesi.uid()); } catch (e) { } },
    prefetch: function (daftar, segera) {
      var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
      if (segera) f(); else if (W.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
    },
    simpanSesiSegera: function () {
      if (!Sesi.me) return;
      try { var o = {}; Object.keys(Data.c).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { o[k] = Data.c[k]; }); sessionStorage.setItem('swr_' + Sesi.uid(), JSON.stringify(o)); } catch (e) { }
    },
    simpanSesi: U.debounce(function () { Data.simpanSesiSegera(); }, 1200),
    pulihkanSesi: function () { try { var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid()) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; }); } catch (e) { } }
  };
  function Q(a, p, o) { return Data.ambil(a, p, o); }
  function T(a, p, o) { return API.panggil(a, p, o); }

  /* ---------- Sesi: token di localStorage (agar pindai QR dari kamera tetap masuk), idle 30 menit ---------- */
  var KS = 'inv_sesi', IDLE = 30 * 60000;
  var Sesi = {
    me: null, boot: null,
    uid: function () { return Sesi.me ? Sesi.me.nik : 'anon'; },
    muat: function () {
      var s = U.bacaLokal(KS, null);
      if (!s || !s.token || !s.me) return false;
      if (Date.now() - (s.aktif || 0) > IDLE) { Sesi.hapus(); return false; }
      API.token = s.token; Sesi.me = s.me; return true;
    },
    simpan: function (token, me) { API.token = token; Sesi.me = me; U.simpanLokal(KS, { token: token, me: me, aktif: Date.now() }); },
    simpanToken: function (t) { var s = U.bacaLokal(KS, null); if (s) { s.token = t; U.simpanLokal(KS, s); } },
    aktif: function () { var s = U.bacaLokal(KS, null); if (s && Date.now() - (s.aktifSimpan || 0) > 30000) { s.aktif = Date.now(); s.aktifSimpan = Date.now(); U.simpanLokal(KS, s); } },
    cekIdle: function () { var s = U.bacaLokal(KS, null); if (Sesi.me && s && Date.now() - (s.aktif || 0) > IDLE) Sesi.berakhir('Sesi berakhir karena tidak aktif 30 menit.'); },
    terapkanBoot: function (b) { Sesi.boot = b; Sesi.me = b.me; try { sessionStorage.setItem('boot_' + b.me.nik, JSON.stringify(b)); } catch (e) { } },
    bootTersimpan: function () { try { return JSON.parse(sessionStorage.getItem('boot_' + Sesi.uid()) || 'null'); } catch (e) { return null; } },
    hapus: function () { try { localStorage.removeItem(KS); sessionStorage.removeItem('boot_' + Sesi.uid()); } catch (e) { } Data.hapusSemua(); API.token = ''; Sesi.me = null; Sesi.boot = null; HST.hapus(); Router.seq++; Router.kini = null; },
    berakhir: function (pesan) {
      if (!Sesi.me) return;
      if (W.Masuk && location.hash && !/^#\/(masuk|v)\b/.test(location.hash)) Masuk.tujuan = location.hash;
      if (W.UI) UI.tutupSemua();
      Sesi.hapus();
      if (W.UI) UI.toast(pesan || 'Sesi berakhir. Silakan masuk kembali.', 'wa');
      location.hash = '#/masuk';
    },
    peran: function () { return Sesi.me ? Sesi.me.peran : ''; },
    admin: function () { return Sesi.peran() === 'Admin'; },
    karu: function () { return Sesi.peran() === 'Kepala Ruangan'; }
  };

  /* ---------- State filter per halaman (bertahan saat pindah menu) ---------- */
  var HST = { s: {}, ambil: function (id, def) { if (!this.s[id]) this.s[id] = def || {}; return this.s[id]; }, hapus: function () { this.s = {}; } };

  /* ---------- Router instan ---------- */
  var Halaman = {};
  var Router = {
    seq: 0, kini: null, el: null,
    daftar: function (id, def) { Halaman[id] = def; },
    urai: function (h) {
      h = (h || location.hash || '').replace(/^#\/?/, '');
      var qi = h.indexOf('?'), jalur = qi >= 0 ? h.slice(0, qi) : h, qs = qi >= 0 ? h.slice(qi + 1) : '', q = {};
      qs.split('&').forEach(function (kv) { if (!kv) return; var p = kv.split('='); q[decodeURIComponent(p[0])] = decodeURIComponent(p.slice(1).join('=') || ''); });
      var bag = jalur.split('/'); return { id: bag[0] || '', param: bag.slice(1).join('/'), q: q };
    },
    tampilkan: function (opsi) {
      opsi = opsi || {};
      var r = this.urai(), def = Halaman[r.id];
      if (!def || (def.peran && def.peran.indexOf(Sesi.peran()) < 0)) { location.replace('#/' + (Sesi.peran() === 'Perawat' ? 'use' : 'dash')); return; }
      var seq = ++this.seq, self = this, wadah = document.getElementById('isi'), el = document.createElement('div');
      if (!opsi.diam) Data.dipakai = {};
      el.className = 'isi-hal';
      var lama = this.kini && this.kini.id === r.id && opsi.diam;
      var tunda = lama ? null : setTimeout(function () { if (seq === self.seq) { wadah.innerHTML = def.rangka ? def.rangka() : UI.rangkaHalaman(); } }, 90);
      var gulir = lama ? W.scrollY : 0, pendengar = [];
      var ctx = {
        id: r.id, param: r.param, q: r.q, el: el, diam: !!opsi.diam,
        basi: function () { return seq !== self.seq; },
        on: function (ev, sel, fn) { pendengar.push([ev, sel, fn]); },
        nanti: function (fn) { setTimeout(function () { if (seq === self.seq) fn(); }, 0); }
      };
      this.kini = { id: r.id, ctx: ctx, def: def };
      Shell.aktifkan(r.id, def);
      Promise.resolve().then(function () { return def.render(ctx); }).then(function () {
        clearTimeout(tunda);
        if (seq !== self.seq) return;
        pendengar.forEach(function (x) {
          el.addEventListener(x[0], function (e) { var t = x[1] ? e.target.closest(x[1]) : el; if (t && el.contains(t)) x[2].call(t, e, t); }, x[0] === 'focus' || x[0] === 'blur');
        });
        wadah.innerHTML = ''; wadah.appendChild(el);
        if (!lama) W.scrollTo(0, 0); else W.scrollTo(0, gulir);
        if (def.sesudah) def.sesudah(ctx);
      }, function (er) {
        clearTimeout(tunda);
        if (seq !== self.seq) return;
        wadah.innerHTML = UI.galatHalaman(er);
      });
    },
    segarkanDiam: U.debounce(function () {
      var k = Router.kini; if (!k || document.querySelector('.lapis')) return;
      if (k.def.bolehSegar ? !k.def.bolehSegar() : k.def.tanpaSegarDiam) return;
      var a = document.activeElement; if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && document.getElementById('isi').contains(a)) return;   // jangan ganggu yang sedang mengetik
      Router.tampilkan({ diam: true });
    }, 120),
    muatUlang: function () { var w = document.getElementById('isi'); if (w && w.firstChild) w.firstChild.style.opacity = '.55'; Router.tampilkan({ diam: true }); },
    ke: function (h) { if (location.hash === h) Router.tampilkan(); else location.hash = h; }
  };

  W.addEventListener('pagehide', function () { Data.simpanSesiSegera(); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') Data.simpanSesiSegera(); });

  W.U = U; W.API = API; W.ApiError = ApiError; W.Data = Data; W.Q = Q; W.T = T; W.Sesi = Sesi; W.HST = HST; W.Router = Router; W.Halaman = Halaman; W.Muat = Muat;
  W.Shell = W.Shell || {};
})(window);
