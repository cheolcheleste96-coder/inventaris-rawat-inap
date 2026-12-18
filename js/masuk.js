/* Halaman masuk (nomor induk karyawan + password), wajib ganti password sementara, verifikasi dokumen publik */
(function (W) {
  'use strict';
  var esc = U.esc, ik = W.ik;

  function merek() {
    var nama = U.bacaLokal('inv_instansi', 'RSUD Kabupaten Bekasi');
    return '<div class="merek"><span class="logo">' + ik('logo') + '</span><div><b>Inventaris Rawat Inap</b><small>' + esc(nama) + '</small></div></div>';
  }
  /* Data halaman pertama ikut diambil dalam panggilan login (tebakan dari login sebelumnya di perangkat ini) */
  function dataAwal(nik, tujuan) {
    var r = tujuan ? Router.urai(tujuan) : null;
    if (r && r.id === 'alat' && r.param) return [['qr.lihat', { id: decodeURIComponent(r.param) }]];
    var t = U.bacaLokal('inv_tebak_' + nik, null);
    if (t && t.peran === 'Perawat' && t.ruangId) return [['use.grid', { ruangId: t.ruangId, periode: U.sifKini().periode }]];
    return [['dash.data', { ruangId: '' }]];
  }

  var Masuk = W.Masuk = {
    tujuan: '',
    tampil: function () {
      API.hangatkan('masuk');
      document.title = 'Masuk · Inventaris Rawat Inap';
      var nik = U.bacaLokal('inv_nik', ''), r = Masuk.tujuan ? Router.urai(Masuk.tujuan) : null;
      document.getElementById('app').innerHTML = '<main class="layar"><form class="kartu-masuk" id="fMasuk" novalidate>' + merek() +
        '<div><h1>Masuk</h1><p class="mu" style="margin:6px 0 0">Gunakan nomor induk karyawan dan password dari Admin (PJ Alat).</p></div>' +
        (API.siap() ? '' : '<div class="banner er" style="margin:0">' + ik('alert') + '<span>Alamat server belum diisi. Isi <code>GAS_API_URL</code> di <code>js/config.js</code> dengan URL Web App yang berakhiran <code>/exec</code>.</span></div>') +
        (r && r.id === 'alat' ? '<div class="banner pe" style="margin:0">' + ik('qr') + '<span>Masuk dulu untuk mencatat pemakaian alat yang Anda pindai.</span></div>' : '') +
        UI.f('nik', 'Nomor Induk Karyawan', UI.inp('nik', nik, { autocomplete: 'username', autocapitalize: 'characters', spellcheck: 'false', maxlength: 30, placeholder: 'Minimal 5 huruf/angka', autofocus: !nik }), { wajib: true }) +
        UI.f('password', 'Password', '<div style="position:relative">' + UI.inp('password', '', { type: 'password', autocomplete: 'current-password', autofocus: !!nik, style: 'padding-right:46px' }) +
          '<button type="button" class="ib kecil" data-lihat aria-label="Tampilkan password" style="position:absolute;right:4px;top:4px">' + ik('mata') + '</button></div>', { wajib: true }) +
        '<label class="cek"><input type="checkbox" name="ingat"' + (nik || !U.bacaLokal('inv_nik_set', false) ? ' checked' : '') + '> Ingat nomor induk di perangkat ini</label>' +
        '<button type="submit" class="btn pri lg penuh">Masuk</button>' +
        '<p class="bantuan">Lupa password? Hubungi Admin (PJ Alat) untuk reset.<br><a href="#/v">Verifikasi keaslian dokumen</a></p></form></main>';
      var f = document.getElementById('fMasuk'), fokus = f.querySelector('[autofocus]'); if (fokus) fokus.focus();
      f.querySelector('[data-lihat]').addEventListener('click', function (e) {
        var p = f.querySelector('[name=password]'), lihat = p.type === 'password'; p.type = lihat ? 'text' : 'password';
        e.currentTarget.innerHTML = ik(lihat ? 'mataTutup' : 'mata'); e.currentTarget.setAttribute('aria-label', lihat ? 'Sembunyikan password' : 'Tampilkan password');
      });
      f.querySelector('[name=nik]').addEventListener('input', function (e) { var v = e.target.value.replace(/[^A-Za-z0-9]/g, '').slice(0, 30); if (v !== e.target.value) e.target.value = v; });
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var btn = f.querySelector('[type=submit]');
        UI.proses(btn, function () {
          var v = UI.baca(f), n = v.nik.toLowerCase() === 'darurat' ? 'darurat' : v.nik.toUpperCase(), fl = {};
          if (n !== 'darurat' && !/^[A-Z0-9]{5,30}$/.test(n)) fl.nik = 'Minimal 5 huruf/angka, tanpa spasi atau tanda baca.';
          if (!v.password) fl.password = 'Password wajib diisi.';
          if (Object.keys(fl).length) return Promise.reject(new ApiError('VALIDATION', 'Periksa nomor induk karyawan dan password.', fl));
          Data.hapusSemua();
          var awal = dataAwal(n, Masuk.tujuan);
          return T('auth.login', { nik: n, password: v.password, appUrl: location.origin + location.pathname }, { lengkap: true, sesudah: [['auth.boot', {}]].concat(awal) }).then(function (res) {
            var d = res.data, boot = res.sesudah && res.sesudah[0];
            U.simpanLokal('inv_nik', v.ingat ? n : ''); U.simpanLokal('inv_nik_set', true);
            U.simpanLokal('inv_tebak_' + n, { peran: d.me.peran, ruangId: d.me.ruangId });
            Sesi.simpan(d.token, d.me);
            var lanjut = function (b) {
              Sesi.terapkanBoot(b); U.simpanLokal('inv_instansi', (b.setelan || {}).INSTANSI_NAMA || 'RSUD Kabupaten Bekasi');
              if (d.wajibGanti) return Masuk.wajibGanti();
              Masuk.lanjut();
            };
            if (boot && boot.ok) lanjut(boot.data); else return Q('auth.boot', {}).then(lanjut);
          }, function (er) {
            if (er.code === 'AUTH_FAILED' || er.code === 'AUTH_LOCKED') { er.fields = { password: er.message }; var p = f.querySelector('[name=password]'); p.value = ''; }
            throw er;
          });
        }, f);
      });
    },
    lanjut: function () {
      var t = Masuk.tujuan; Masuk.tujuan = '';
      var h = t && !/^#\/(masuk|v)\b/.test(t) ? t : '#/' + (Sesi.peran() === 'Perawat' ? 'use' : 'dash');
      if (location.hash === h) Main.rute(); else location.hash = h;
    },
    wajibGanti: function () {
      document.getElementById('app').innerHTML = '<main class="layar"><div class="kartu-masuk">' + merek() +
        '<div><h1>Ganti password</h1><p class="mu" style="margin:6px 0 0">Anda masuk dengan password sementara. Buat password baru sebelum melanjutkan.</p></div>' +
        '<form id="fWajib" autocomplete="on">' + Aksi.formSandi() + '</form><button type="button" class="btn pri lg penuh" data-simpan>Simpan & lanjutkan</button>' +
        '<p class="bantuan"><button type="button" class="tautan" data-keluar>Keluar</button></p></div></main>';
      var w = document.getElementById('fWajib');
      w.querySelector('[name=lama]').focus();
      document.querySelector('[data-simpan]').addEventListener('click', function (e) {
        UI.proses(e.currentTarget, function () { return Aksi.kirimSandi(w).then(function () { UI.toast('Password baru tersimpan.'); Masuk.lanjut(); }); }, w);
      });
      document.querySelector('[data-keluar]').addEventListener('click', function () { Sesi.hapus(); location.hash = '#/masuk'; Main.rute(); });
    },

    /* ---------- Verifikasi dokumen (publik, tanpa login) ---------- */
    verifikasi: function (kode) {
      document.title = 'Verifikasi dokumen · Inventaris Rawat Inap';
      kode = String(kode || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      document.getElementById('app').innerHTML = '<main class="layar"><div class="kartu-masuk" style="width:min(560px,100%)">' + merek() +
        '<div><h1>Verifikasi dokumen</h1><p class="mu" style="margin:6px 0 0">Periksa keaslian KIR, laporan, atau berita acara dari kode / QR pada dokumen.</p></div>' +
        '<form id="fVer" style="display:flex;gap:10px"><input class="inp" name="kode" value="' + esc(kode) + '" maxlength="14" placeholder="Kode 12 karakter" aria-label="Kode verifikasi" style="text-transform:uppercase;letter-spacing:.08em;font-weight:600"><button type="submit" class="btn pri">Periksa</button></form>' +
        '<div id="vHasil"></div><p class="bantuan"><a href="#/' + (Sesi.me ? (Sesi.peran() === 'Perawat' ? 'use' : 'dash') : 'masuk') + '">' + (Sesi.me ? 'Kembali ke aplikasi' : 'Masuk ke aplikasi') + '</a></p></div></main>';
      var f = document.getElementById('fVer'), out = document.getElementById('vHasil');
      var periksa = function (k) {
        k = String(k).toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (k.length !== 12) { out.innerHTML = '<div class="banner wa" style="margin:0">' + ik('info') + '<span>Kode verifikasi terdiri dari 12 huruf/angka.</span></div>'; return; }
        out.innerHTML = UI.rangkaTabel(3);
        T('dok.verifikasi', { kode: k }).then(function (r) {
          if (!r.valid) { out.innerHTML = '<div class="banner er" style="margin:0">' + ik('alert') + '<span><b>Kode tidak terdaftar.</b> Dokumen ini tidak diterbitkan oleh aplikasi atau kodenya salah ketik.</span></div>'; return; }
          var dl = function (l, v) { return v ? '<div><dt>' + esc(l) + '</dt><dd>' + esc(v) + '</dd></div>' : ''; };
          out.innerHTML = '<div class="banner pe" style="margin:0 0 14px;background:var(--okb);color:var(--ok);border-color:transparent">' + ik('tameng') + '<span><b>Dokumen asli</b> diterbitkan oleh ' + esc(r.instansi) + '.</span></div>' +
            '<dl class="dl">' + dl('Jenis', r.jenis) + dl('Judul', r.judul) + dl('Ruangan', r.ruang) + dl('Periode', r.periode) + dl('Diterbitkan', U.waktu(r.dibuat)) + dl('Oleh', r.oleh) + '</dl>' +
            '<p class="catatan" style="word-break:break-all">Sidik SHA-256 berkas: <code>' + esc(r.hash) + '</code></p>';
        }, function (er) { out.innerHTML = '<div class="banner er" style="margin:0">' + ik('alert') + '<span>' + esc(er.message) + '</span></div>'; });
      };
      f.addEventListener('submit', function (e) { e.preventDefault(); var k = f.kode.value; if (location.hash !== '#/v/' + k.toUpperCase()) history.replaceState(null, '', '#/v/' + k.toUpperCase()); periksa(k); });
      if (kode) periksa(kode); else f.kode.focus();
    }
  };
})(window);
