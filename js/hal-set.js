/* Pengaturan (Admin): ruangan, pengguna, instansi & laporan, sif & label, notifikasi, templet, impor, log audit */
(function (W) {
  'use strict';
  var esc = U.esc, ik = W.ik;
  var TAB = [['ruangan', 'Ruangan', 'building'], ['pengguna', 'Pengguna', 'pengguna'], ['instansi', 'Instansi & laporan', 'berkas'], ['sif', 'Sif & label', 'jam'],
    ['notif', 'Notifikasi', 'bell'], ['templet', 'Templet dokumen', 'print'], ['impor', 'Impor data', 'unggah'], ['audit', 'Log audit', 'tameng']];
  function st() { return HST.ambil('set', { tab: 'ruangan', cari: '' }); }
  var MUAT = { ruangan: [['user.list', {}]], pengguna: [['user.list', {}]], instansi: [['set.get', {}]], sif: [['set.get', {}]], notif: [['set.get', {}]] };

  Router.daftar('set', {
    judul: 'Pengaturan', peran: ['Admin'],
    muat: function () { return MUAT[st().tab] || []; },
    render: function (ctx) {
      var s = st(); if (ctx.param && TAB.some(function (t) { return t[0] === ctx.param; })) s.tab = ctx.param;
      Shell.tandaiSub();
      var subJudul = (TAB.filter(function (t) { return t[0] === s.tab; })[0] || TAB[0])[1];
      var kepala = '<div class="ph"><div><h1>Pengaturan <span class="h1-sub">/ ' + esc(subJudul) + '</span></h1><p>Hanya Admin (PJ Alat). Rahasia seperti token WhatsApp tersimpan di Script Properties, bukan di spreadsheet.</p></div></div>';
      return Promise.resolve(TABF[s.tab](ctx)).then(function (isi) { if (ctx.basi()) return; ctx.el.insertAdjacentHTML('afterbegin', kepala); return isi; });
    }
  });

  function kartu(judul, sub, isi, aksi) { return '<section class="kartu" style="margin-bottom:20px"><div class="kartu-h"><div><h3>' + esc(judul) + '</h3>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' + (aksi || '') + '</div>' + isi + '</section>'; }
  function tampilSandi(judul, nik, sandi) {
    var d = UI.dialog({ judul: judul, tengah: true, ukuran: 'kecil', tetap: true,
      isi: '<p style="margin-top:0">Berikan password sementara ini kepada pengguna dengan nomor induk <b>' + esc(nik) + '</b>. Pengguna wajib menggantinya saat pertama masuk.</p><div class="rahasia" id="sandiTmp">' + esc(sandi) + '</div>' +
        '<div class="banner wa" style="margin:14px 0 0">' + ik('alert') + '<span>Password hanya tampil sekali. Bila hilang, gunakan Reset password.</span></div>',
      kaki: '<button type="button" class="btn" data-salin>' + ik('salin') + ' Salin</button><button type="button" class="btn pri" data-tutup>Sudah saya catat</button>' });
    d.q('[data-salin]').onclick = function () { U.salin(sandi).then(function (ok) { UI.toast(ok ? 'Password tersalin.' : 'Salin manual: pilih teks lalu Ctrl+C.', ok ? 'ok' : 'wa'); }); };
  }

  var TABF = {
    /* ---------- Ruangan ---------- */
    ruangan: function (ctx) {
      return Q('user.list', {}).then(function (u) {
        var nama = {}; u.pengguna.forEach(function (x) { nama[x.nik] = x.nama; });
        var karu = u.pengguna.filter(function (x) { return x.peran === 'Kepala Ruangan' && x.aktif; });
        var r = Sesi.boot.ruangan;
        ctx.el.innerHTML = kartu('Daftar ruangan', 'Ruangan aktif muncul di pilihan inventaris, catatan penggunaan, dan tujuan peminjaman antarruangan.',
          r.length ? '<div class="tw"><table class="t tumpuk"><thead><tr><th>Ruangan</th><th>Kepala ruangan</th><th>Aktif</th><th class="ak"></th></tr></thead><tbody>' + r.map(function (x) {
            return '<tr><td class="utama-sel">' + UI.nama(x.nama, x.id, 'building') + '</td><td data-l="Kepala ruangan">' + (x.karuNik ? esc(nama[x.karuNik] || x.karuNik) : '<span class="mu">Belum ditetapkan</span>') + '</td>' +
              '<td data-l="Aktif"><label class="sw"><input type="checkbox" role="switch" data-aktif="' + esc(x.id) + '"' + (x.aktif ? ' checked' : '') + ' aria-label="Ruangan ' + esc(x.nama) + ' aktif"></label></td>' +
              '<td class="ak"><button type="button" class="btn sm" data-ubah="' + esc(x.id) + '">Ubah</button></td></tr>'; }).join('') + '</tbody></table></div>' : UI.kosong('building', 'Belum ada ruangan', ''),
          '<button type="button" class="btn pri" data-baru>' + ik('plus') + ' Tambah ruangan</button>');
        var form = function (x) {
          x = x || {};
          var d = UI.dialog({ judul: x.id ? 'Ubah ruangan' : 'Tambah ruangan', sub: x.id ? esc(x.id) : '', tengah: true, ukuran: 'kecil',
            isi: '<form id="fRuang" class="fg">' + UI.f('nama', 'Nama ruangan', UI.inp('nama', x.nama, { maxlength: 80, placeholder: 'mis. Ruang Melati' }), { penuh: true, wajib: true }) +
              UI.f('karuNik', 'Kepala ruangan', UI.sel('karuNik', [['', '— Belum ditetapkan —']].concat(karu.map(function (k) { return [k.nik, k.nama + ' (' + k.ruangNama + ')']; })), x.karuNik || ''), { penuh: true, bantu: 'Kepala ruangan menerima WA bila ada kerusakan, kalibrasi terlewat, atau peminjaman terlambat.' }) + '</form>',
            kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn pri" data-simpan>Simpan</button>' });
          d.q('[data-simpan]').onclick = function (e) { var f = d.q('#fRuang'); UI.proses(e.currentTarget, function () { var v = UI.baca(f); v.id = x.id || ''; return Aksi.tulis('ruang.simpan', v).then(function () { d.tutup(); UI.toast('Ruangan disimpan.'); }); }, f); };
        };
        ctx.on('click', 'button', function (e, t) {
          if (t.hasAttribute('data-baru')) form();
          else if (t.hasAttribute('data-ubah')) form(r.filter(function (x) { return x.id === t.getAttribute('data-ubah'); })[0]);
        });
        ctx.on('change', '[data-aktif]', function (e, t) {
          var x = r.filter(function (z) { return z.id === t.getAttribute('data-aktif'); })[0];
          Aksi.tulis('ruang.simpan', { id: x.id, nama: x.nama, aktif: t.checked }).then(function () { UI.toast(x.nama + (t.checked ? ' diaktifkan.' : ' dinonaktifkan.')); }, function (er) { t.checked = !t.checked; UI.toast(er.message, 'er'); });
        });
      });
    },

    /* ---------- Pengguna ---------- */
    pengguna: function (ctx) {
      var s = HST.ambil('setUser', { cari: '', peran: '' });
      return Q('user.list', {}).then(function (u) {
        var all = u.pengguna;
        ctx.el.innerHTML = '<div class="bar"><div class="ctl"><label class="cari">' + ik('search') + '<input class="inp" id="usCari" type="search" placeholder="Nama atau nomor induk…" value="' + esc(s.cari) + '"></label>' +
          '<select class="inp" id="usPeran">' + UI.opsi([['', 'Semua peran'], 'Admin', 'Kepala Ruangan', 'Perawat'], s.peran) + '</select></div><button type="button" class="btn pri" data-baru>' + ik('plus') + ' Tambah pengguna</button></div><section class="kartu" id="usTabel"></section>';
        var gambar = function () {
          var q = s.cari.toLowerCase(), list = all.filter(function (x) { return (!s.peran || x.peran === s.peran) && (!q || (x.nama + ' ' + x.nik).toLowerCase().indexOf(q) >= 0); });
          ctx.el.querySelector('#usTabel').innerHTML = list.length ? '<div class="tw"><table class="t tumpuk"><thead><tr><th>Pengguna</th><th>Peran</th><th>Ruangan</th><th>WhatsApp</th><th>Status</th><th>Login terakhir</th><th class="ak"></th></tr></thead><tbody>' + list.map(function (x) {
            var stt = !x.aktif ? UI.bd('Nonaktif', 'ne') : x.terkunci ? UI.bd('Terkunci', 'er', true) : x.wajibGanti ? UI.bd('Wajib ganti password', 'wa') : UI.bd('Aktif', 'ok', true);
            return '<tr><td class="utama-sel"><div class="brg"><span class="av">' + esc(x.ini || '?') + '</span><div><b>' + esc(x.nama) + '</b><small>No. induk ' + esc(x.nik) + '</small></div></div></td>' +
              '<td data-l="Peran">' + esc(x.peran) + '</td><td data-l="Ruangan">' + esc(x.ruangNama) + '</td><td data-l="WhatsApp">' + esc(x.wa || '–') + '</td><td data-l="Status">' + stt + '</td>' +
              '<td data-l="Login terakhir" class="nw">' + (x.loginTerakhir ? U.waktu(x.loginTerakhir) : '<span class="mu">Belum pernah</span>') + '</td>' +
              '<td class="ak" style="width:auto;white-space:nowrap"><button type="button" class="btn sm" data-ubah="' + esc(x.nik) + '">Ubah</button> ' +
              (x.terkunci ? '<button type="button" class="btn sm" data-buka="' + esc(x.nik) + '">Buka kunci</button> ' : '') +
              '<button type="button" class="btn sm" data-reset="' + esc(x.nik) + '">Reset password</button></td></tr>'; }).join('') + '</tbody></table></div>' : UI.kosong('pengguna', 'Tidak ada pengguna', '');
        };
        gambar();
        var form = function (x) {
          var baru = !x; x = x || { peran: 'Perawat', aktif: true, ruangId: (Sesi.boot.ruangan.filter(function (r) { return r.aktif; })[0] || {}).id };
          var d = UI.dialog({ judul: baru ? 'Tambah pengguna' : 'Ubah pengguna', sub: baru ? 'Password sementara dibuat otomatis dan wajib diganti saat masuk pertama.' : 'No. induk ' + esc(x.nik), ukuran: 'kecil', tengah: true, tetap: true,
            isi: '<form id="fUser" class="fg">' + UI.f('nik', 'Nomor induk karyawan', UI.inp('nik', x.nik, { maxlength: 30, autocapitalize: 'characters', spellcheck: 'false', readonly: !baru, autocomplete: 'off', placeholder: 'mis. RSUD01234' }), { penuh: true, wajib: true, bantu: baru ? 'Minimal 5 huruf/angka atau gabungannya, tanpa spasi. Dipakai untuk masuk.' : '' }) +
              UI.f('nama', 'Nama lengkap', UI.inp('nama', x.nama, { maxlength: 120, placeholder: 'mis. Ns. Andi Pratama' }), { penuh: true, wajib: true }) +
              UI.f('peran', 'Peran', UI.seg('peran', ['Admin', 'Kepala Ruangan', 'Perawat'], x.peran), { penuh: true, wajib: true }) +
              UI.f('ruangId', 'Ruangan', UI.sel('ruangId', UI.opsiRuang(false), x.ruangId), { penuh: true, wajib: true, sembunyi: x.peran === 'Admin' }) +
              UI.f('wa', 'Nomor WhatsApp', UI.inp('wa', x.wa, { inputmode: 'tel', maxlength: 16, placeholder: '0812xxxxxxxx' })) +
              UI.f('email', 'Email', UI.inp('email', x.email, { type: 'email', maxlength: 120 })) +
              (baru ? '' : UI.f('aktif', '', UI.sw('aktif', x.aktif, 'Akun aktif'), { penuh: true, bantu: 'Mengubah peran, ruangan, atau menonaktifkan akun langsung mengakhiri sesi pengguna tersebut.' })) + '</form>',
            kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn pri" data-simpan>Simpan</button>' });
          var f = d.q('#fUser');
          f.addEventListener('change', function (e) { if (e.target.name === 'peran') f.querySelector('[data-f=ruangId]').hidden = e.target.value === 'Admin'; });
          d.q('[data-simpan]').onclick = function (e) {
            UI.proses(e.currentTarget, function () {
              var v = UI.baca(f); if (baru) delete v.aktif;
              return Aksi.tulis('user.simpan', v).then(function (r) { d.tutup(); if (r.sandiSementara) tampilSandi('Pengguna ditambahkan', r.nik, r.sandiSementara); else UI.toast('Perubahan disimpan.'); });
            }, f);
          };
        };
        ctx.on('input', '#usCari', U.debounce(function (e, t) { s.cari = t.value; gambar(); }, 140));
        ctx.on('change', '#usPeran', function (e, t) { s.peran = t.value; gambar(); });
        ctx.on('click', 'button', function (e, t) {
          var cari = function (k) { return all.filter(function (x) { return x.nik === t.getAttribute(k); })[0]; };
          if (t.hasAttribute('data-baru')) form();
          else if (t.hasAttribute('data-ubah')) form(cari('data-ubah'));
          else if (t.hasAttribute('data-buka')) UI.proses(t, function () { return Aksi.tulis('user.buka', { nik: t.getAttribute('data-buka') }).then(function () { UI.toast('Akun dibuka.'); }); });
          else if (t.hasAttribute('data-reset')) {
            var x = cari('data-reset');
            UI.konfirmasi({ judul: 'Reset password ' + x.nama + '?', pesan: 'Password lama tidak berlaku lagi dan sesi pengguna ini diakhiri. Password sementara baru akan ditampilkan sekali.', ya: 'Reset password', bahaya: true })
              .then(function (ya) { if (ya) UI.proses(t, function () { return Aksi.tulis('user.reset', { nik: x.nik }).then(function (r) { tampilSandi('Password direset', r.nik, r.sandiSementara); }); }); });
          }
        });
      });
    },

    /* ---------- Instansi & laporan ---------- */
    instansi: function (ctx) {
      return Q('set.get', {}).then(function (g) {
        var s = g.setelan, i = g.info;
        ctx.el.innerHTML = '<form id="fInst">' + kartu('Kop laporan', 'Dipakai pada KIR, laporan penggunaan, berita acara, rekap, dan label QR.', '<div class="kartu-b fg">' +
          UI.f('INSTANSI_PEMDA', 'Baris kop 1 (pemerintah daerah)', UI.inp('INSTANSI_PEMDA', s.INSTANSI_PEMDA, { maxlength: 150 }), { penuh: true }) +
          UI.f('INSTANSI_NAMA', 'Nama instansi', UI.inp('INSTANSI_NAMA', s.INSTANSI_NAMA, { maxlength: 150 }), { wajib: true }) +
          UI.f('INSTANSI_SINGKAT', 'Nama singkat', UI.inp('INSTANSI_SINGKAT', s.INSTANSI_SINGKAT, { maxlength: 60 }), { bantu: 'Tampil di label QR dan aplikasi.' }) +
          UI.f('INSTANSI_UNIT', 'Unit kerja', UI.inp('INSTANSI_UNIT', s.INSTANSI_UNIT, { maxlength: 120 })) +
          UI.f('INSTANSI_KOTA', 'Kota (tanda tangan)', UI.inp('INSTANSI_KOTA', s.INSTANSI_KOTA, { maxlength: 80 })) +
          UI.f('INSTANSI_ALAMAT', 'Alamat', UI.inp('INSTANSI_ALAMAT', s.INSTANSI_ALAMAT, { maxlength: 300 }), { penuh: true }) +
          UI.f('KODE_LOKASI', 'Prefiks kode lokasi KIR', UI.inp('KODE_LOKASI', s.KODE_LOKASI, { maxlength: 60, placeholder: 'mis. 12.10.03' })) +
          '<div class="fs">Penanggung jawab alat (tanda tangan)</div>' +
          UI.f('PJ_NAMA', 'Nama PJ Alat', UI.inp('PJ_NAMA', s.PJ_NAMA, { maxlength: 120 })) + UI.f('PJ_NIP', 'NIP PJ Alat', UI.inp('PJ_NIP', s.PJ_NIP, { maxlength: 40 })) +
          '<div class="fs">Kertas</div>' +
          UI.f('KERTAS_KIR', 'Kertas KIR', UI.seg('KERTAS_KIR', [['A4', 'A4'], ['legal', 'Legal / F4']], s.KERTAS_KIR)) +
          UI.f('KERTAS_PENGGUNAAN', 'Kertas laporan penggunaan', UI.seg('KERTAS_PENGGUNAAN', [['A4', 'A4'], ['legal', 'Legal / F4']], s.KERTAS_PENGGUNAAN)) +
          '<div class="fs">Alamat aplikasi</div>' +
          UI.f('APP_URL', 'Alamat frontend (untuk QR label & verifikasi dokumen)', UI.inp('APP_URL', s.APP_URL, { type: 'url', maxlength: 300, placeholder: 'https://username.github.io/inventaris-rawat-inap/' }), { penuh: true, bantu: 'Alamat sekarang: <button type="button" class="tautan" data-pakai-url>' + esc(location.origin + location.pathname) + '</button>' }) +
          '</div>', '<button type="button" class="btn pri" data-simpan>' + ik('cek') + ' Simpan</button>') + '</form>' +
          kartu('Penyimpanan data', 'Database dan berkas berada di Google Drive akun pemilik aplikasi.', '<div class="kartu-b ctl"><a class="btn" href="' + esc(i.spreadsheet) + '" target="_blank" rel="noopener">' + ik('grid') + ' Buka spreadsheet ↗</a>' +
            '<a class="btn" href="' + esc(i.folder) + '" target="_blank" rel="noopener">' + ik('berkas') + ' Buka folder Drive ↗</a><span class="mu">Versi backend ' + esc(i.versi) + '</span></div>');
        ctx.on('click', 'button', function (e, t) {
          if (t.hasAttribute('data-pakai-url')) ctx.el.querySelector('[name=APP_URL]').value = location.origin + location.pathname;
          else if (t.hasAttribute('data-simpan')) { var f = ctx.el.querySelector('#fInst'); UI.proses(t, function () { return Aksi.tulis('set.simpan', { setelan: UI.baca(f) }).then(function () { UI.toast('Setelan disimpan.'); }); }, f); }
        });
      });
    },

    /* ---------- Sif & label ---------- */
    sif: function (ctx) {
      return Q('set.get', {}).then(function (g) {
        var s = g.setelan;
        ctx.el.innerHTML = '<form id="fSif">' + kartu('Jam mulai sif', 'Menentukan sif yang dicentang saat pindai QR. Sif malam yang lewat pukul 00.00 tetap tercatat pada tanggal sebelumnya.', '<div class="kartu-b fg" style="grid-template-columns:repeat(3,minmax(0,1fr))">' +
          UI.f('SIF_PAGI', 'Pagi', UI.inp('SIF_PAGI', s.SIF_PAGI, { type: 'time' }), { wajib: true }) + UI.f('SIF_SIANG', 'Siang', UI.inp('SIF_SIANG', s.SIF_SIANG, { type: 'time' }), { wajib: true }) +
          UI.f('SIF_MALAM', 'Malam', UI.inp('SIF_MALAM', s.SIF_MALAM, { type: 'time' }), { wajib: true }) + '</div>') +
          kartu('Label QR', 'Bawaan tata letak saat mencetak label dari menu Inventory.', '<div class="kartu-b fg">' +
          UI.f('LABEL_TATA', 'Tata letak bawaan', UI.seg('LABEL_TATA', [['24', '24 per A4'], ['36', '36 per A4'], ['thermal', 'Thermal 50×30 mm']], s.LABEL_TATA), { penuh: true }) +
          UI.f('LABEL_INSTANSI', '', '<label class="sw"><input type="checkbox" role="switch" data-ya="LABEL_INSTANSI"' + (String(s.LABEL_INSTANSI).toLowerCase() === 'ya' ? ' checked' : '') + '> Tampilkan nama instansi di label</label><input type="hidden" name="LABEL_INSTANSI" value="' + esc(s.LABEL_INSTANSI) + '">', { penuh: true }) +
          '</div>', '') + '<div class="aksi" style="justify-content:flex-end"><button type="button" class="btn pri" data-simpan>' + ik('cek') + ' Simpan</button></div></form>';
        ctx.on('change', '[data-ya]', function (e, t) { ctx.el.querySelector('[name=' + t.getAttribute('data-ya') + ']').value = t.checked ? 'ya' : 'tidak'; });
        ctx.on('click', '[data-simpan]', function (e, t) {
          var f = ctx.el.querySelector('#fSif'), v = UI.baca(f); Object.keys(v).forEach(function (k) { if (!/^[A-Z_]+$/.test(k)) delete v[k]; });
          UI.proses(t, function () { return Aksi.tulis('set.simpan', { setelan: v }).then(function () { UI.toast('Setelan disimpan.'); }); }, f);
        });
      });
    },

    /* ---------- Notifikasi WA & email ---------- */
    notif: function (ctx) {
      return Q('set.get', {}).then(function (g) {
        var s = g.setelan, r = g.rahasia, wa = String(s.NOTIF_WA_AKTIF).toLowerCase() === 'ya', em = String(s.NOTIF_EMAIL_AKTIF).toLowerCase() === 'ya';
        ctx.el.innerHTML = '<form id="fNotif">' + kartu('Saklar utama', 'Pesan dikirim lewat antrean di latar, sehingga aplikasi tetap cepat.', '<div class="kartu-b ctl" style="gap:28px">' + UI.sw('wa', wa, 'WhatsApp (Fonnte)') + UI.sw('em', em, 'Email (Gmail akun pemilik)') + '</div>') +
          kartu('Penerima & token', 'Disimpan di Script Properties. Token tidak pernah dikirim utuh ke browser.', '<div class="kartu-b fg">' +
          UI.f('FONNTE_TOKEN', 'Token Fonnte', UI.inp('FONNTE_TOKEN', '', { type: 'password', autocomplete: 'off', placeholder: r.FONNTE_TOKEN.ada ? 'Tersimpan: ' + r.FONNTE_TOKEN.samar + ' (kosongkan bila tidak diubah)' : 'Tempel token dari dashboard fonnte.com' }), { penuh: true,
            bantu: r.FONNTE_TOKEN.ada ? '<span class="t-ok">' + ik('cekBulat') + ' Token tersimpan.</span> <button type="button" class="tautan t-er" data-hapus-token>Hapus token</button>' : 'Daftar di fonnte.com, hubungkan nomor WhatsApp, lalu salin token perangkat.' }) +
          UI.f('ADMIN_WA', 'WhatsApp Admin (PJ Alat)', UI.inp('ADMIN_WA', '', { inputmode: 'tel', placeholder: r.ADMIN_WA || '0812xxxxxxxx, pisahkan koma bila lebih dari satu' }), { bantu: r.ADMIN_WA ? 'Tersimpan: ' + esc(r.ADMIN_WA) + ' (kosongkan bila tidak diubah)' : '' }) +
          UI.f('ADMIN_EMAIL', 'Email Admin', UI.inp('ADMIN_EMAIL', '', { type: 'text', inputmode: 'email', placeholder: r.ADMIN_EMAIL || 'pj.alat@contoh.go.id' }), { bantu: r.ADMIN_EMAIL ? 'Tersimpan: ' + esc(r.ADMIN_EMAIL) + ' (kosongkan bila tidak diubah)' : '' }) + '</div>') +
          kartu('Kejadian yang dikirim', 'Atur kanal per kejadian.', '<div class="tw"><table class="t"><thead><tr><th>Kejadian</th><th style="width:120px;text-align:center">WhatsApp</th><th style="width:120px;text-align:center">Email</th></tr></thead><tbody>' +
            g.kejadian.map(function (k) { return '<tr><td>' + esc(k.label) + '</td><td style="text-align:center"><input type="checkbox" data-m="' + k.k + '|wa"' + (k.wa ? ' checked' : '') + ' aria-label="' + esc(k.label) + ' WhatsApp"></td><td style="text-align:center"><input type="checkbox" data-m="' + k.k + '|email"' + (k.email ? ' checked' : '') + ' aria-label="' + esc(k.label) + ' email"></td></tr>'; }).join('') + '</tbody></table></div>') +
          '</form><div class="aksi" style="justify-content:flex-end"><button type="button" class="btn" data-tes>' + ik('bell') + ' Kirim pesan tes</button><button type="button" class="btn pri" data-simpan>' + ik('cek') + ' Simpan</button></div>';
        var f = ctx.el.querySelector('#fNotif');
        var simpan = function () {
          var v = UI.baca(f), m = {};
          g.kejadian.forEach(function (k) { m[k.k] = { wa: f.querySelector('[data-m="' + k.k + '|wa"]').checked, email: f.querySelector('[data-m="' + k.k + '|email"]').checked }; });
          var rh = { FONNTE_TOKEN: v.FONNTE_TOKEN, ADMIN_WA: v.ADMIN_WA, ADMIN_EMAIL: v.ADMIN_EMAIL };
          var adaRahasia = rh.FONNTE_TOKEN || rh.ADMIN_WA || rh.ADMIN_EMAIL;
          return (adaRahasia ? T('rahasia.simpan', rh) : Promise.resolve()).then(function () {
            return Aksi.tulis('set.simpan', { setelan: { NOTIF_WA_AKTIF: v.wa ? 'ya' : 'tidak', NOTIF_EMAIL_AKTIF: v.em ? 'ya' : 'tidak', NOTIF_MATRIKS: JSON.stringify(m) } });
          });
        };
        ctx.on('click', 'button', function (e, t) {
          if (t.hasAttribute('data-simpan')) UI.proses(t, function () { return simpan().then(function () { UI.toast('Setelan notifikasi disimpan.'); }); }, f);
          else if (t.hasAttribute('data-hapus-token')) UI.konfirmasi({ judul: 'Hapus token Fonnte?', pesan: 'Notifikasi WhatsApp berhenti sampai token baru disimpan.', ya: 'Hapus', bahaya: true })
            .then(function (ya) { if (ya) Aksi.tulis('rahasia.simpan', { FONNTE_TOKEN: '__HAPUS__' }).then(function () { UI.toast('Token dihapus.'); }, function (er) { UI.toast(er.message, 'er'); }); });
          else if (t.hasAttribute('data-tes')) UI.proses(t, function () {
            return simpan().then(function () { return T('notif.tes', {}, { batasMs: 90000 }); }).then(function (h) {
              UI.toast(h.terkirim ? h.terkirim + ' pesan tes terkirim' + (h.gagal ? ', ' + h.gagal + ' gagal' : '') + '.' : 'Pesan tes belum terkirim' + (h.wa && !h.token ? ': token Fonnte belum diisi.' : '. Periksa token dan nomor.'), h.terkirim && !h.gagal ? 'ok' : 'wa', 7000);
            });
          }, f);
        });
      });
    },

    /* ---------- Templet dokumen ---------- */
    templet: function (ctx) {
      ctx.el.innerHTML = '<section class="kartu">' + UI.rangkaTabel(4) + '</section>';
      return T('dok.templet', {}, { batasMs: 120000 }).then(function (t) {
        ctx.el.innerHTML = kartu('Templet Google Sheets', 'Admin dapat mengubah tata letak, lebar kolom, huruf, dan teks di Google Sheets. Dokumen dicetak dari salinan templet, master tidak pernah diubah aplikasi.',
          '<div class="tw"><table class="t tumpuk"><thead><tr><th>Templet</th><th class="ak"></th></tr></thead><tbody>' + t.templet.map(function (x) {
            return '<tr><td class="utama-sel">' + UI.nama(x.nama, x.jenis, 'berkas') + '</td><td class="ak" style="width:auto;white-space:nowrap"><a class="btn sm" href="' + esc(x.url) + '" target="_blank" rel="noopener">Buka ↗</a> <button type="button" class="btn sm" data-ulang="' + x.jenis + '">Buat ulang</button></td></tr>'; }).join('') + '</tbody></table></div>') +
          kartu('Penanda yang dikenali', '', '<div class="kartu-b"><ul style="margin:0;padding-left:18px;display:grid;gap:6px;color:var(--mu)">' +
            '<li><code>{{INSTANSI_NAMA}}</code>, <code>{{RUANG}}</code>, <code>{{PERIODE}}</code>, <code>{{TANGGAL_CETAK}}</code>, <code>{{PJ_NAMA}}</code>, <code>{{KARU_NAMA}}</code> — nilai tunggal</li>' +
            '<li><code>{{TOTAL_HARGA|rupiah}}</code>, <code>{{X|ribuan}}</code>, <code>{{X|kapital}}</code> — pengubah format</li>' +
            '<li>Baris yang kolom A-nya diawali <code>{{#BARIS}}</code> digandakan untuk setiap barang (KIR, penggunaan, berita acara)</li>' +
            '<li><code>{{#TABEL}}</code> — tabel rekap otomatis · <code>{{QR}}</code> — QR verifikasi dokumen</li></ul></div>');
        ctx.on('click', '[data-ulang]', function (e, b) {
          UI.konfirmasi({ judul: 'Buat ulang templet?', pesan: 'Templet baru dibuat dari bawaan aplikasi. Templet lama diberi nama "(lama)" dan tetap ada di Drive.', ya: 'Buat ulang' }).then(function (ya) {
            if (ya) UI.proses(b, function () { return T('dok.templetBaru', { jenis: b.getAttribute('data-ulang') }, { batasMs: 120000 }).then(function () { UI.toast('Templet dibuat ulang.'); Router.muatUlang(); }); });
          });
        });
      }, function (er) { ctx.el.innerHTML = UI.galatHalaman(er); });
    },

    /* ---------- Impor data KIR lama ---------- */
    impor: function (ctx) {
      var hasilUji = null;
      ctx.el.innerHTML = kartu('Impor dari KIR lama', 'Kolom dikenali dari nama header (mis. "Nama Barang", "No. Seri Pabrik", "No. Kode Barang", "Keadaan B/KB/RB"). Aman diulang: data yang sama diperbarui, bukan digandakan. Spreadsheet sumber hanya dibaca.',
        '<form id="fImpor" class="kartu-b fg">' + UI.f('sumber', 'Sumber', UI.seg('sumber', [['sheets', 'Google Sheets'], ['csv', 'Berkas CSV']], 'sheets'), { penuh: true }) +
        UI.f('spreadsheetId', 'Tautan atau ID spreadsheet', UI.inp('spreadsheetId', '', { placeholder: 'https://docs.google.com/spreadsheets/d/…' }), { penuh: true, bantu: 'Spreadsheet harus dapat dibuka oleh akun Google pemilik aplikasi.' }) +
        UI.f('tab', 'Nama tab (opsional)', UI.inp('tab', '', { placeholder: 'Kosongkan untuk tab pertama' })) +
        UI.f('csv', 'Berkas CSV', '<input class="inp" type="file" name="csv" accept=".csv,text/csv" style="padding-top:8px">', { sembunyi: true, penuh: true }) +
        UI.f('ruangId', 'Ruangan bawaan', UI.sel('ruangId', UI.opsiRuang(false, '— Ambil dari kolom Ruangan —'), ''), { bantu: 'Dipakai bila baris tidak punya kolom ruangan.' }) +
        UI.f('kategori', 'Kategori bawaan', UI.seg('kategori', [['Medis', 'Medis'], ['Non Medis', 'Non medis']], 'Medis')) + '</form>',
        '') + '<div class="aksi" style="justify-content:flex-end;margin-bottom:20px"><button type="button" class="btn" data-pindai-impor>' + ik('search') + ' Pindai (uji coba)</button><button type="button" class="btn pri" data-jalan disabled>' + ik('unggah') + ' Jalankan impor</button></div><div id="imporHasil"></div>';
      var f = ctx.el.querySelector('#fImpor');
      var payload = function () {
        var v = UI.baca(f), p = { ruangId: v.ruangId, kategori: v.kategori };
        if (v.sumber === 'csv') {
          if (!v.csv) return Promise.reject(new ApiError('VALIDATION', 'Pilih berkas CSV.', { csv: 'Pilih berkas CSV.' }));
          if (v.csv.size > 3 * 1048576) return Promise.reject(new ApiError('VALIDATION', 'CSV lebih dari 3 MB. Pecah menjadi beberapa berkas.', { csv: 'Maks. 3 MB.' }));
          return v.csv.text().then(function (t) { p.csv = t; return p; });
        }
        p.spreadsheetId = v.spreadsheetId; p.tab = v.tab; return Promise.resolve(p);
      };
      var gambar = function (r) {
        var h = r.hasil, kol = ['nama', 'merk', 'noSeri', 'noKode', 'tahun', 'jumlah', 'harga', 'keadaan', 'ruang'];
        ctx.el.querySelector('#imporHasil').innerHTML = kartu(r.uji ? 'Hasil pindai (belum ada yang ditulis)' : 'Impor selesai', esc((r.info.sumber || '') + (r.info.tab ? ' · tab ' + r.info.tab : '')) + ' · ' + r.jumlahBaris + ' baris data',
          '<div class="kartu-b"><div class="mini" style="grid-template-columns:repeat(3,minmax(0,1fr));margin:0"><div><small>' + (r.uji ? 'Akan ditambah' : 'Ditambah') + '</small><b class="t-ok">' + h.tambah + '</b></div><div><small>' + (r.uji ? 'Akan diperbarui' : 'Diperbarui') + '</small><b class="t-in">' + h.perbarui + '</b></div><div><small>Dilewati</small><b>' + h.lewati + '</b></div></div>' +
          (h.galat.length ? '<div class="banner wa" style="margin:14px 0 0">' + ik('alert') + '<span>' + h.galat.slice(0, 8).map(esc).join('<br>') + (h.galat.length > 8 ? '<br>…dan ' + (h.galat.length - 8) + ' lainnya' : '') + '</span></div>' : '') + '</div>' +
          (r.contoh.length ? '<div class="tw"><table class="t"><thead><tr><th>Baris</th>' + kol.map(function (k) { return '<th>' + k + '</th>'; }).join('') + '</tr></thead><tbody>' +
            r.contoh.map(function (c) { return '<tr><td>' + c.baris + '</td>' + kol.map(function (k) { return '<td>' + esc(c[k] == null ? '' : c[k]) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' : ''));
      };
      f.addEventListener('change', function (e) {
        if (e.target.name === 'sumber') { var csv = e.target.value === 'csv'; ['spreadsheetId', 'tab'].forEach(function (k) { f.querySelector('[data-f=' + k + ']').hidden = csv; }); f.querySelector('[data-f=csv]').hidden = !csv; }
        hasilUji = null; ctx.el.querySelector('[data-jalan]').disabled = true;
      });
      ctx.on('click', 'button', function (e, t) {
        if (t.hasAttribute('data-pindai-impor')) UI.proses(t, function () { return payload().then(function (p) { return T('impor.pindai', p, { batasMs: 180000 }); }).then(function (r) { hasilUji = r; gambar(r); ctx.el.querySelector('[data-jalan]').disabled = !(r.hasil.tambah + r.hasil.perbarui); }); }, f);
        else if (t.hasAttribute('data-jalan') && hasilUji) UI.konfirmasi({ judul: 'Jalankan impor?', pesan: hasilUji.hasil.tambah + ' barang ditambah dan ' + hasilUji.hasil.perbarui + ' diperbarui. Impor aman diulang.', ya: 'Impor sekarang' }).then(function (ya) {
          if (ya) UI.proses(t, function () { return payload().then(function (p) { return Aksi.tulis('impor.jalankan', p, { tanpaMuatUlang: true, batasMs: 300000 }); }).then(function (r) { gambar(r); t.disabled = true; UI.toast('Impor selesai: ' + r.hasil.tambah + ' ditambah, ' + r.hasil.perbarui + ' diperbarui.'); }); }, f);
        });
      });
    },

    /* ---------- Log audit ---------- */
    audit: function (ctx) {
      var s = HST.ambil('setAudit', { cari: '' });
      ctx.el.innerHTML = '<section class="kartu">' + UI.rangkaTabel(6) + '</section>';
      return T('audit.list', {}).then(function (a) {
        ctx.el.innerHTML = '<div class="bar"><div class="ctl"><label class="cari">' + ik('search') + '<input class="inp" id="auCari" type="search" placeholder="Aksi, nomor induk, detail…" value="' + esc(s.cari) + '"></label></div><span class="mu">200 kejadian terakhir</span></div><section class="kartu" id="auTabel"></section>';
        var gambar = function () {
          var q = s.cari.toLowerCase(), list = a.log.filter(function (x) { return !q || (x.aksi + ' ' + x.nik + ' ' + x.detail).toLowerCase().indexOf(q) >= 0; });
          ctx.el.querySelector('#auTabel').innerHTML = list.length ? '<div class="tw"><table class="t tumpuk"><thead><tr><th>Waktu</th><th>No. induk</th><th>Aksi</th><th>Detail</th><th>Hasil</th></tr></thead><tbody>' + list.map(function (x) {
            return '<tr><td class="utama-sel nw"><b>' + U.waktu(x.waktu) + '</b></td><td data-l="No. induk">' + esc(x.nik) + '</td><td data-l="Aksi"><code>' + esc(x.aksi) + '</code></td><td data-l="Detail" style="max-width:420px;word-break:break-word">' + esc(String(x.detail).slice(0, 220)) + '</td><td data-l="Hasil">' + UI.bd(x.hasil, x.hasil === 'ok' ? 'ok' : 'er') + '</td></tr>'; }).join('') + '</tbody></table></div>' : UI.kosong('tameng', 'Tidak ada catatan', '');
        };
        gambar();
        ctx.on('input', '#auCari', U.debounce(function (e, t) { s.cari = t.value; gambar(); }, 140));
      }, function (er) { ctx.el.innerHTML = UI.galatHalaman(er); });
    }
  };
})(window);
