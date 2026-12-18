/* =====================================================================
 * main.js — Boot aplikasi: F5 tanpa menunggu (boot tersimpan + SWR),
 *           rute hash, prefetch per peran (idle) dan per niat (kursor/jari)
 * ===================================================================== */
(function (W) {
  'use strict';
  var ik = W.ik;
  function halamanAwal() { return Sesi.peran() === 'Perawat' ? 'use' : 'dash'; }
  function muatAman(id, q) { var d = Halaman[id]; if (!d || !d.muat) return []; try { return d.muat(q || {}) || []; } catch (e) { return []; } }
  function layarMemuat(teks) {
    document.getElementById('app').innerHTML = '<main class="layar"><div style="display:grid;gap:14px;place-items:center;text-align:center;color:var(--mu)"><span class="logo" style="width:56px;height:56px;border-radius:16px">' + ik('logo') + '</span>' +
      '<b style="color:var(--ink);font-size:17px">Inventaris Rawat Inap</b><span id="memuatTeks">' + U.esc(teks || 'Memuat data…') + '</span><div class="rk" style="width:200px"></div></div></main>';
  }

  var prefetchSudah = false, niat = {};
  function prefetchPeran() {
    if (prefetchSudah || !Sesi.boot) return; prefetchSudah = true;
    var daftar = [];
    Sesi.boot.menu.slice(0, 6).forEach(function (m) { if (!Router.kini || m.k !== Router.kini.id) daftar = daftar.concat(muatAman(m.k)); });
    Data.prefetch(daftar.slice(0, 10));
  }

  var Main = W.Main = {
    rute: function () {
      var r = Router.urai();
      if (r.id === 'v') { Router.kini = null; return Masuk.verifikasi(r.param); }
      if (!Sesi.me) {
        prefetchSudah = false; niat = {};
        if (r.id && r.id !== 'masuk') { Masuk.tujuan = location.hash; location.replace('#/masuk'); return; }
        if (r.id !== 'masuk') { location.replace('#/masuk'); return; }
        return Masuk.tampil();
      }
      if (!Sesi.boot) return Main.bootJaringan();
      if (r.id === 'masuk' || !r.id) { location.replace('#/' + halamanAwal()); return; }
      UI.tutupSemua();
      Shell.bangun();
      Router.tampilkan();
      setTimeout(prefetchPeran, 400);
    },

    /* Sesi ada, boot belum ada di tab ini (tab baru / tautan QR dari kamera): boot + data halaman dalam 1 batch */
    bootJaringan: function () {
      layarMemuat('Menyiapkan aplikasi…');
      var r = Router.urai(), id = r.id && Halaman[r.id] ? r.id : halamanAwal();
      var tambahan = muatAman(id, r.q);
      Promise.all([Q('auth.boot', {})].concat(tambahan.map(function (x) { return Q(x[0], x[1]).catch(function () { return null; }); }))).then(function (h) {
        Sesi.terapkanBoot(h[0]); Data.pulihkanSesi(); Main.rute();
      }, function (er) {
        if (er.code === 'AUTH_REQUIRED' || !Sesi.me) return;
        document.getElementById('app').innerHTML = '<main class="layar">' + UI.galatHalaman(er).replace('Router.tampilkan()', 'Main.rute()') + '</main>';
      });
    },

    mulai: function () {
      /* Tautan lama berbentuk ?alat=ID → #/alat/ID */
      var m = location.search.match(/[?&]alat=([^&#]+)/);
      if (m) history.replaceState(null, '', location.pathname + '#/alat/' + m[1]);
      W.addEventListener('hashchange', Main.rute);

      if (Sesi.muat()) {
        API.hangatkan('app');
        var lama = Sesi.bootTersimpan();
        if (lama) {
          /* F5: tampilkan dari boot tersimpan + cache sesi, segarkan boot diam-diam */
          Sesi.terapkanBoot(lama); Data.pulihkanSesi(); Main.rute();
          API.panggil('auth.boot', {}, { diam: true }).then(function (b) {
            if (U.hash(b) !== U.hash(lama)) { Sesi.terapkanBoot(b); Shell.gambarMenu(); }
          }).catch(function () { });
        } else Main.rute();
      } else Main.rute();

      /* Prefetch niat: kursor/jari mendekati tautan menu → ambil datanya lebih dulu */
      ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
        document.addEventListener(ev, function (e) {
          if (!Sesi.boot) return;
          var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a) return;
          var id = a.getAttribute('href').slice(2).split(/[?\/]/)[0];
          if (!Halaman[id] || Date.now() - (niat[id] || 0) < 30000) return;
          niat[id] = Date.now(); Data.prefetch(muatAman(id), true);
        }, { passive: true });
      });
      setInterval(function () { Sesi.cekIdle(); }, 60000);
      W.addEventListener('online', function () { Shell.status(true); });
      W.addEventListener('offline', function () { Shell.status(false); });
      if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () { });
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', Main.mulai); else Main.mulai();
})(window);
