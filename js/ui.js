/* =====================================================================
 * ui.js — Komponen antarmuka (toast, dialog, formulir, lencana) dan
 *         kerangka aplikasi (sidebar, topbar, notifikasi, tema)
 * ===================================================================== */
(function (W) {
  'use strict';
  var esc = U.esc, ik = W.ik;

  function attr(a) {
    return Object.keys(a || {}).map(function (k) {
      var v = a[k]; if (v === false || v == null) return ''; return v === true ? ' ' + k : ' ' + k + '="' + esc(v) + '"';
    }).join('');
  }

  var UI = {
    /* ---------- Toast ---------- */
    toast: function (pesan, jenis, ms) {
      jenis = jenis || 'ok';
      var w = document.querySelector('.toasts');
      if (!w) { w = document.createElement('div'); w.className = 'toasts'; w.setAttribute('aria-live', 'polite'); document.body.appendChild(w); }
      var t = document.createElement('div'); t.className = 'toast ' + jenis; t.setAttribute('role', 'status');
      t.innerHTML = ik({ ok: 'cekBulat', er: 'alert', wa: 'alert', in: 'info' }[jenis] || 'info') + '<span>' + esc(pesan) + '</span>';
      w.appendChild(t);
      while (w.children.length > 3) w.firstChild.remove();
      setTimeout(function () { t.style.transition = 'opacity .25s'; t.style.opacity = '0'; setTimeout(function () { t.remove(); }, 260); }, ms || (jenis === 'er' ? 5500 : 3200));
    },

    /* ---------- Dialog: laci kanan (bawaan), modal tengah (tengah:true); di HP menjadi lembar bawah ---------- */
    _tumpuk: [],
    dialog: function (o) {
      var id = 'dj' + Date.now() + Math.floor(Math.random() * 99), aktifLama = document.activeElement;
      var lapis = document.createElement('div'); lapis.className = 'lapis' + (o.tengah ? ' tengah' : '');
      var kepala = '<div class="dlg-h"><div><h2 id="' + id + '">' + esc(o.judul || '') + '</h2>' + (o.sub ? '<p>' + o.sub + '</p>' : '') + '</div>' +
        '<button type="button" class="ib kecil" data-tutup aria-label="Tutup">' + ik('x') + '</button></div>';
      lapis.innerHTML = '<div class="dlg ' + (o.ukuran || '') + '" role="dialog" aria-modal="true" aria-labelledby="' + id + '">' + kepala +
        (o.mentah ? o.isi : '<div class="dlg-b">' + (o.isi || '') + '</div><div class="dlg-f">' + (o.kaki || '') + '</div>') + '</div>';
      document.body.appendChild(lapis); document.body.style.overflow = 'hidden';
      var d = {
        el: lapis, dlg: lapis.firstChild, b: lapis.querySelector('.dlg-b'), f: lapis.querySelector('.dlg-f'), tertutup: false,
        q: function (s) { return lapis.querySelector(s); }, qa: function (s) { return Array.prototype.slice.call(lapis.querySelectorAll(s)); },
        tutup: function (hasil) {
          if (d.tertutup) return; d.tertutup = true;
          UI._tumpuk.splice(UI._tumpuk.indexOf(d), 1); lapis.remove();
          if (!UI._tumpuk.length) document.body.style.overflow = '';
          if (aktifLama && aktifLama.focus && document.contains(aktifLama)) try { aktifLama.focus({ preventScroll: true }); } catch (e) { }
          if (o.onTutup) o.onTutup(hasil);
        }
      };
      lapis.addEventListener('mousedown', function (e) { d._turun = e.target === lapis; });
      lapis.addEventListener('click', function (e) {
        if (e.target === lapis && d._turun && !o.tetap) d.tutup();
        if (e.target.closest('[data-tutup]')) d.tutup();
      });
      UI._tumpuk.push(d);
      setTimeout(function () { var f = lapis.querySelector('[autofocus]') || (o.fokus !== false && lapis.querySelector('.dlg-b input:not([type=hidden]):not([type=checkbox]):not([readonly]), .dlg-b select, .dlg-b textarea')); if (f && W.innerWidth > 720) f.focus(); else lapis.querySelector('.dlg').setAttribute('tabindex', '-1'); }, 30);
      return d;
    },
    tutupSemua: function () { UI._tumpuk.slice().forEach(function (d) { d.tutup(); }); },
    konfirmasi: function (o) {
      return new Promise(function (ok) {
        var d = UI.dialog({ judul: o.judul, tengah: true, ukuran: 'kecil', isi: '<p style="margin:0">' + o.pesan + '</p>',
          kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn ' + (o.bahaya ? 'dan-solid' : 'pri') + '" data-ya>' + esc(o.ya || 'Ya, lanjutkan') + '</button>',
          onTutup: function (h) { ok(!!h); } });
        d.q('[data-ya]').onclick = function () { d.tutup(true); };
        setTimeout(function () { d.q('[data-ya]').focus(); }, 40);
      });
    },

    /* ---------- Formulir ---------- */
    f: function (nama, label, kontrol, o) {
      o = o || {};
      return '<div class="f' + (o.penuh ? ' penuh' : '') + '" data-f="' + nama + '"' + (o.sembunyi ? ' hidden' : '') + '>' + (label ? '<label for="f-' + nama + '">' + esc(label) + (o.wajib ? ' <span class="t-er">*</span>' : '') + '</label>' : '') +
        kontrol + (o.bantu ? '<span class="bantu">' + o.bantu + '</span>' : '') + '<span class="err" role="alert"></span></div>';
    },
    inp: function (nama, nilai, a) { a = a || {}; return '<input class="inp" id="f-' + nama + '" name="' + nama + '" value="' + esc(nilai == null ? '' : nilai) + '"' + attr(a) + '>'; },
    ta: function (nama, nilai, a) { return '<textarea class="inp" id="f-' + nama + '" name="' + nama + '"' + attr(a) + '>' + esc(nilai == null ? '' : nilai) + '</textarea>'; },
    /* opsi: ['A','B'] | [['nilai','label']] | [{grup:'Label', opsi:[...]}] */
    opsi: function (opsi, nilai) {
      return (opsi || []).map(function (x) {
        if (x && x.grup) return '<optgroup label="' + esc(x.grup) + '">' + UI.opsi(x.opsi, nilai) + '</optgroup>';
        var v = Array.isArray(x) ? x[0] : x, l = Array.isArray(x) ? x[1] : x;
        return '<option value="' + esc(v) + '"' + (String(v) === String(nilai == null ? '' : nilai) ? ' selected' : '') + '>' + esc(l) + '</option>';
      }).join('');
    },
    sel: function (nama, opsi, nilai, a) { return '<select class="inp" id="f-' + nama + '" name="' + nama + '"' + attr(a) + '>' + UI.opsi(opsi, nilai) + '</select>'; },
    seg: function (nama, opsi, nilai) {
      return '<div class="seg" data-seg="' + nama + '" role="radiogroup">' + opsi.map(function (x) {
        var v = Array.isArray(x) ? x[0] : x, l = Array.isArray(x) ? x[1] : x;
        return '<button type="button" role="radio" aria-checked="' + (String(v) === String(nilai) ? 'true' : 'false') + '" data-v="' + esc(v) + '"' + (String(v) === String(nilai) ? ' class="on"' : '') + '>' + esc(l) + '</button>';
      }).join('') + '</div><input type="hidden" name="' + nama + '" id="f-' + nama + '" value="' + esc(nilai == null ? '' : nilai) + '">';
    },
    sw: function (nama, nyala, label) { return '<label class="sw"><input type="checkbox" role="switch" name="' + nama + '" id="f-' + nama + '"' + (nyala ? ' checked' : '') + '> ' + esc(label || '') + '</label>'; },
    berkas: function (nama, teks, terima) {
      return '<label class="unggah" data-unggah="' + nama + '">' + ik('unggah') + '<span><b>' + esc(teks || 'Pilih berkas') + '</b><br>PDF, JPG, PNG atau WEBP · maks. 5 MB</span><span class="nama-berkas mu"></span>' +
        '<input type="file" name="' + nama + '" accept="' + (terima || 'application/pdf,image/jpeg,image/png,image/webp') + '"></label>';
    },
    baca: function (w) {
      var o = {};
      w.querySelectorAll('[name]').forEach(function (el) {
        if (el.type === 'checkbox') o[el.name] = el.checked;
        else if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; }
        else if (el.type === 'file') o[el.name] = el.files && el.files[0] || null;
        else o[el.name] = String(el.value).trim();
      });
      return o;
    },
    bersih: function (w) { w.querySelectorAll('.f.salah').forEach(function (f) { f.classList.remove('salah'); var e = f.querySelector('.err'); if (e) e.textContent = ''; }); },
    galat: function (w, er) {
      UI.bersih(w); var pertama = null;
      if (er && er.fields) Object.keys(er.fields).forEach(function (k) {
        var f = w.querySelector('[data-f="' + k + '"]'); if (!f || !er.fields[k]) return;
        f.classList.add('salah'); f.querySelector('.err').textContent = er.fields[k]; if (!pertama) pertama = f;
      });
      if (pertama) { var i = pertama.querySelector('input,select,textarea'); pertama.scrollIntoView({ block: 'center', behavior: 'smooth' }); if (i && i.type !== 'hidden') try { i.focus({ preventScroll: true }); } catch (e) { } }
      UI.toast((er && er.message) || 'Terjadi kesalahan.', 'er');
    },
    /* Jalankan aksi dengan status memuat pada tombol; galat ditampilkan pada formulir */
    proses: function (btn, fn, wadah) {
      if (!btn || btn.classList.contains('muat')) return Promise.resolve();
      btn.classList.add('muat'); if (wadah) UI.bersih(wadah);
      return Promise.resolve().then(fn).then(function (r) { btn.classList.remove('muat'); return r; }, function (er) {
        btn.classList.remove('muat'); if (wadah) UI.galat(wadah, er); else UI.toast(er.message || 'Gagal.', 'er');
      });
    },

    /* ---------- Lencana ---------- */
    bd: function (t, j, titik) { return '<span class="bd ' + (j || 'ne') + (titik ? ' titik-bd' : '') + '">' + esc(t) + '</span>'; },
    bdKeadaan: function (k) { return UI.bd(k || '–', { Baik: 'ok', Kurang: 'wa', Rusak: 'er' }[k], true); },
    bdStatus: function (s) { return UI.bd(s || '–', { Aktif: 'ok', Dipinjam: 'in', 'Dalam Perbaikan': 'wa', 'Tidak Dapat Digunakan': 'er', Dikembalikan: 'ne' }[s]); },
    bdRusak: function (s) { return UI.bd(s, { Dilaporkan: 'er', 'Sedang Diperbaiki': 'wa', Selesai: 'ok', 'Tidak Dapat Digunakan': 'ne' }[s], true); },
    bdPinjam: function (s) { return UI.bd(s, { Dipinjam: 'in', Terlambat: 'er', Dikembalikan: 'ok' }[s], true); },
    bdSisa: function (s) {
      if (s == null) return UI.bd('Belum terjadwal');
      return s < 0 ? UI.bd('Terlewat ' + (-s) + ' hari', 'er') : s === 0 ? UI.bd('Hari ini', 'er') : s <= 7 ? UI.bd(s + ' hari lagi', 'wa') : s <= 30 ? UI.bd(s + ' hari lagi', 'pe') : UI.bd(s + ' hari lagi', 'ok');
    },
    bdAuto: function (t) {
      var j = { Baik: 'ok', Selesai: 'ok', Dikembalikan: 'ok', Aktif: 'ok', Laik: 'ok', Kurang: 'wa', 'Sedang Diperbaiki': 'wa', Rusak: 'er', Dilaporkan: 'er', Terlambat: 'er', 'Tidak Laik': 'er', Dipinjam: 'in' }[t];
      return UI.bd(t, j || 'ne');
    },

    /* ---------- Keadaan kosong, kerangka, galat ---------- */
    kosong: function (ikon, judul, teks, aksi) {
      return '<div class="kosong-isi"><div class="ilus">' + ik(ikon || 'box') + '</div><b>' + esc(judul) + '</b>' + (teks ? '<span>' + teks + '</span>' : '') + (aksi || '') + '</div>';
    },
    rangkaTabel: function (n) { var s = '<div class="rangka">'; for (var i = 0; i < (n || 6); i++) s += '<div class="rk tinggi"></div>'; return s + '</div>'; },
    rangkaHalaman: function () {
      var k = ''; for (var i = 0; i < 4; i++) k += '<div class="kpi"><div class="rk tinggi"></div><div class="rk" style="width:60%"></div></div>';
      return '<div class="ph"><div style="width:min(420px,80%)"><div class="rk tinggi" style="height:32px;width:62%"></div><div class="rk" style="margin-top:12px"></div></div></div><div class="kpis">' + k + '</div><div class="kartu">' + UI.rangkaTabel(6) + '</div>';
    },
    galatHalaman: function (er) {
      er = er || {};
      var judul = er.code === 'FORBIDDEN' ? 'Akses ditolak' : er.code === 'JARINGAN' ? 'Tidak dapat terhubung' : er.code === 'NOT_FOUND' ? 'Data tidak ditemukan' : 'Halaman gagal dimuat';
      return '<div class="kartu" style="max-width:560px;margin:40px auto">' + UI.kosong(er.code === 'JARINGAN' ? 'sinyal' : 'alert', judul, esc(er.message || ''),
        '<button type="button" class="btn pri" onclick="Router.tampilkan()">' + ik('segar') + ' Coba lagi</button>') + '</div>';
    },

    /* ---------- Penomoran halaman ---------- */
    pager: function (total, hal, per) {
      var n = Math.max(1, Math.ceil(total / per)); hal = Math.min(Math.max(1, hal), n);
      var a = (hal - 1) * per, h = '<div class="pager"><span>Menampilkan ' + (total ? (a + 1) + '–' + Math.min(total, a + per) : 0) + ' dari ' + U.angka(total) + '</span><div class="pg">';
      h += '<button type="button" data-hal="' + (hal - 1) + '"' + (hal <= 1 ? ' disabled' : '') + ' aria-label="Sebelumnya">' + ik('kiri') + '</button>';
      var m = Math.max(1, Math.min(hal - 2, n - 4)), s = Math.min(n, m + 4);
      for (var i = m; i <= s; i++) h += '<button type="button" data-hal="' + i + '"' + (i === hal ? ' class="on" aria-current="page"' : '') + '>' + i + '</button>';
      return h + '<button type="button" data-hal="' + (hal + 1) + '"' + (hal >= n ? ' disabled' : '') + ' aria-label="Berikutnya">' + ik('kanan') + '</button></div></div>';
    },
    potong: function (arr, hal, per) { var n = Math.max(1, Math.ceil(arr.length / per)); hal = Math.min(Math.max(1, hal), n); return arr.slice((hal - 1) * per, hal * per); },
    urut: function (arr, kunci, arah) {
      if (!kunci) return arr;
      return arr.slice().sort(function (a, b) {
        var x = a[kunci], y = b[kunci];
        var r = typeof x === 'number' && typeof y === 'number' ? x - y : String(x == null ? '' : x).localeCompare(String(y == null ? '' : y), 'id', { numeric: true });
        return arah === 'turun' ? -r : r;
      });
    },
    th: function (t, kunci, st, kelas) {
      if (!kunci) return '<th' + (kelas ? ' class="' + kelas + '"' : '') + '>' + esc(t) + '</th>';
      var on = st.urut === kunci;
      return '<th' + (kelas ? ' class="' + kelas + '"' : '') + ' aria-sort="' + (on ? (st.arah === 'turun' ? 'descending' : 'ascending') : 'none') + '"><button type="button" class="urut' + (on ? ' on' : '') + '" data-urut="' + kunci + '">' + esc(t) + ik('urut') + '</button></th>';
    },
    nama: function (nama, sub, ikon) { return '<div class="brg"><span class="pi">' + ik(ikon || 'box') + '</span><div><b>' + esc(nama) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div></div>'; },
    namaRuang: function (id) { var r = (Sesi.boot && Sesi.boot.ruangan || []).filter(function (x) { return x.id === id; })[0]; return r ? r.nama : (id || '–'); },
    opsiRuang: function (semua, kosong) {
      var o = (Sesi.boot.ruangan || []).filter(function (r) { return semua || r.aktif; }).map(function (r) { return [r.id, r.nama + (r.aktif ? '' : ' (nonaktif)')]; });
      return kosong ? [['', kosong]].concat(o) : o;
    }
  };

  /* Interaksi global: tombol segmen & nama berkas terpilih */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.seg button'); if (!b) return;
    var seg = b.parentNode, inp = seg.nextElementSibling;
    seg.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b ? 'true' : 'false'); });
    if (inp && inp.type === 'hidden') { inp.value = b.getAttribute('data-v'); inp.dispatchEvent(new Event('change', { bubbles: true })); }
  });
  document.addEventListener('change', function (e) {
    var l = e.target.closest && e.target.closest('.unggah'); if (!l || e.target.type !== 'file') return;
    var f = e.target.files[0], n = l.querySelector('.nama-berkas');
    if (n) n.textContent = f ? f.name + ' · ' + (f.size / 1048576).toFixed(2) + ' MB' : '';
    if (f && f.size > 5 * 1048576 && !/^image\//.test(f.type)) { UI.toast('Berkas lebih dari 5 MB. Pilih berkas yang lebih kecil.', 'er'); e.target.value = ''; if (n) n.textContent = ''; }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && UI._tumpuk.length) { var d = UI._tumpuk[UI._tumpuk.length - 1]; if (!d.tertutup) { e.preventDefault(); d.tutup(); } }
  });

  /* ---------- Sif berjalan menurut jam setelan (sif malam lewat 00.00 milik tanggal sebelumnya) ---------- */
  U.sifKini = function (d) {
    var s = (Sesi.boot && Sesi.boot.setelan) || {}; d = d || new Date();
    var hm = U.pad(d.getHours()) + ':' + U.pad(d.getMinutes()), t = new Date(d.getTime()), sif;
    if (hm >= (s.SIF_MALAM || '21:00')) sif = 2; else if (hm >= (s.SIF_SIANG || '14:00')) sif = 1; else if (hm >= (s.SIF_PAGI || '07:00')) sif = 0; else { sif = 2; t.setDate(t.getDate() - 1); }
    var tanggal = U.iso(t);
    return { sif: sif, label: ['Pagi', 'Siang', 'Malam'][sif], tanggal: tanggal, periode: tanggal.slice(0, 7), slot: (+tanggal.slice(8, 10) - 1) * 3 + sif, jam: hm };
  };
  U.urlAlat = function (id) {
    var base = (Sesi.boot && Sesi.boot.setelan && Sesi.boot.setelan.APP_URL) || (location.origin + location.pathname);
    return String(base).replace(/[#?].*$/, '') + '#/alat/' + encodeURIComponent(id);
  };

  /* =====================================================================
   * Kerangka aplikasi
   * ===================================================================== */
  var IKON_NOTIF = { swap: 'swap', alert: 'alert', wrench: 'wrench', file: 'berkas', clock: 'alarm', bell: 'bell' };
  var Shell = W.Shell = W.Shell || {};
  var aktifTerakhir = Date.now(), pollT = null;

  Shell.ada = function () { return !!document.getElementById('shell'); };
  Shell.bangun = function () {
    if (Shell.ada()) { Shell.gambarMenu(); return; }
    var ciut = U.bacaLokal('inv_ciut', false);
    document.getElementById('app').innerHTML =
      '<div class="app' + (ciut ? ' ciut' : '') + '" id="shell">' +
      '<aside class="side" id="side" aria-label="Navigasi utama">' +
        '<div class="merek"><span class="logo">' + ik('logo') + '</span><div><b>Inventaris RI</b><small id="merekSub"></small></div><button type="button" class="ib kecil tombol-menu" id="tbTutupMenu" aria-label="Tutup menu">' + ik('x') + '</button></div>' +
        '<label class="cari-menu">' + ik('search') + '<input id="cariMenu" placeholder="Cari menu" aria-label="Cari menu" autocomplete="off"><kbd>Ctrl K</kbd></label>' +
        '<nav class="nav" id="nav"></nav><div class="ingat" id="ingat" hidden></div>' +
        '<div class="saya"><span class="av" id="sayaAv"></span><div><b id="sayaNama"></b><small id="sayaPeran"></small></div>' +
        '<button type="button" class="ib kecil" id="tbProfil" title="Profil & password" aria-label="Profil dan password">' + ik('pengguna') + '</button>' +
        '<button type="button" class="ib kecil" id="tbKeluar" title="Keluar" aria-label="Keluar">' + ik('keluar') + '</button></div>' +
      '</aside><div class="tirai" id="tirai"></div>' +
      '<div class="utama"><header class="top">' +
        '<button type="button" class="ib tombol-menu" id="tbMenu" aria-label="Buka menu">' + ik('menu') + '</button>' +
        '<button type="button" class="ib tombol-ciut" id="tbCiut" aria-label="Ciutkan menu" title="Ciutkan / lebarkan menu">' + ik('panel') + '</button>' +
        '<div class="judul-hp" id="judulHp"></div>' +
        '<label class="cari-g">' + ik('search') + '<input id="cariG" type="search" placeholder="Cari barang, No. Seri, No. Kode…" aria-label="Cari barang" autocomplete="off"><kbd>/</kbd></label>' +
        '<div class="sp"></div><div class="tanggal"><b id="tglKini"></b><small id="sifKini"></small></div>' +
        '<span class="bd er" id="offline" hidden>' + ik('sinyal') + ' Offline</span>' +
        '<button type="button" class="btn tombol-pindai" id="tbPindai">' + ik('qr') + '<span>Pindai QR</span></button>' +
        '<button type="button" class="ib" id="tbTema" aria-label="Ganti tema terang/gelap"></button>' +
        '<div style="position:relative"><button type="button" class="ib" id="tbNotif" aria-label="Notifikasi" aria-expanded="false">' + ik('bell') + '<i class="titik" id="titikNotif" hidden></i></button><div class="np" id="np" hidden></div></div>' +
      '</header><main class="isi" id="isi" tabindex="-1"></main></div>' +
      '<button type="button" class="fab" id="fab" aria-label="Pindai QR">' + ik('qr') + '</button></div>';
    Shell.gambarMenu(); Shell.ikonTema(); Shell.jam(); Shell.pasangEvent(); Shell.jadwalPoll();
  };

  /* Sub menu yang tampil sebagai dropdown di menu samping: [nilai, label] */
  var SUB = {
    inv: [['', 'Semua barang'], ['Medis', 'Medis'], ['Non Medis', 'Non medis']],
    rekap: [['inv', 'Inventaris'], ['use', 'Pemakaian barang'], ['rusak', 'Kerusakan'], ['pinjam', 'Peminjaman']],
    set: [['ruangan', 'Ruangan'], ['pengguna', 'Pengguna'], ['instansi', 'Instansi & laporan'], ['sif', 'Sif & label'], ['notif', 'Notifikasi'], ['templet', 'Templet dokumen'], ['impor', 'Impor data'], ['audit', 'Log audit']]
  };
  function hrefSub(k, v) { return k === 'inv' ? '#/inv?kat=' + encodeURIComponent(v) : k === 'rekap' ? '#/rekap?jenis=' + v : '#/set/' + v; }
  /* Sub menu aktif dibaca dari keadaan halaman (filter yang sedang dipakai) */
  function subAktif(k) {
    var s = HST.s[k] || {};
    return k === 'inv' ? (s.kat || '') : k === 'rekap' ? (s.jenis || 'inv') : (s.tab || 'ruangan');
  }
  Shell._buka = U.bacaLokal('inv_menu_buka', {}) || {};      // keadaan buka/tutup tiap dropdown, diingat di perangkat ini
  Shell.tandaiSub = function () {
    var kini = Router.kini && Router.kini.id;
    document.querySelectorAll('#nav .nav-sub a').forEach(function (a) {
      var g = a.getAttribute('data-g'), on = g === kini && a.getAttribute('data-v') === subAktif(g);
      a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  };
  /* Buka/tutup dropdown. Memakai atribut hidden sehingga tetap berfungsi walau berkas CSS di browser masih versi lama. */
  Shell.bukaGrup = function (k, buka, simpan) {
    var g = document.querySelector('#nav .nav-g[data-g="' + k + '"]'); if (!g) return;
    Shell._buka[k] = buka; g.classList.toggle('buka', buka); g.querySelector('.nav-a').setAttribute('aria-expanded', buka ? 'true' : 'false');
    g.querySelector('.nav-sub').hidden = !buka;
    if (simpan) U.simpanLokal('inv_menu_buka', Shell._buka);
  };

  Shell.gambarMenu = function () {
    var b = Sesi.boot; if (!b || !Shell.ada()) return;
    var h = '<div class="nav-h">Menu utama</div>', grup = '', kini = Router.kini && Router.kini.id;
    b.menu.forEach(function (m) {
      if (m.grup && m.grup !== grup) { grup = m.grup; h += '<div class="nav-h">' + (m.grup === 'Alat' ? 'Sistem' : esc(m.grup)) + '</div>'; }
      var n = m.badge ? (b.badge || {})[m.badge] : 0, nb = n ? '<b class="nb">' + n + '</b>' : '';
      if (SUB[m.k]) {
        var buka = Shell._buka[m.k] != null ? !!Shell._buka[m.k] : kini === m.k;
        h += '<div class="nav-g' + (buka ? ' buka' : '') + '" data-g="' + m.k + '"><button type="button" class="nav-a" data-k="' + m.k + '" title="' + esc(m.t) + '" aria-expanded="' + (buka ? 'true' : 'false') + '" aria-controls="sub-' + m.k + '">' +
          ik(m.i) + '<span>' + esc(m.t) + '</span>' + nb + ik('bawah', 'chev') + '</button><div class="nav-sub" id="sub-' + m.k + '"' + (buka ? '' : ' hidden') + '>' +
          SUB[m.k].map(function (x) { return '<a href="' + hrefSub(m.k, x[0]) + '" data-g="' + m.k + '" data-v="' + esc(x[0]) + '">' + esc(x[1]) + '</a>'; }).join('') + '</div></div>';
      } else h += '<a href="#/' + m.k + '" data-k="' + m.k + '" title="' + esc(m.t) + '">' + ik(m.i) + '<span>' + esc(m.t) + '</span>' + nb + '</a>';
    });
    document.getElementById('nav').innerHTML = h;
    var me = b.me, s = b.setelan || {};
    document.getElementById('merekSub').textContent = s.INSTANSI_SINGKAT || 'RSUD Kab. Bekasi';
    document.getElementById('sayaAv').textContent = me.ini;
    document.getElementById('sayaNama').textContent = me.nama;
    document.getElementById('sayaPeran').textContent = me.peran + ' · ' + me.ruangNama;
    var ing = document.getElementById('ingat'), kal = (b.badge || {}).kal || 0;
    if (kal) ing.innerHTML = '<b>' + ik('alarm') + ' Kalibrasi mendekat</b><p>' + kal + ' alat jatuh tempo dalam 30 hari atau sudah terlewat.</p><a class="btn sm" href="#/kal">Lihat jadwal</a>';
    else ing.innerHTML = '<b>' + ik('qr') + ' Pindai label QR</b><p>Arahkan kamera HP ke label alat untuk mencatat pemakaian sif ini.</p><button type="button" class="btn sm" data-pindai>Pindai sekarang</button>';
    ing.hidden = false;
    if (Router.kini) Shell.aktifkan(Router.kini.id, Router.kini.def);
  };

  Shell.aktifkan = function (id, def) {
    if (!Shell.ada()) return;
    document.querySelectorAll('#nav [data-k]').forEach(function (a) { var on = a.getAttribute('data-k') === id; a.classList.toggle('on', on); if (on && a.tagName === 'A') a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    /* Masuk ke halaman sebuah grup dari halaman lain → dropdown-nya dibuka, kecuali pengguna sengaja menutupnya */
    if (SUB[id] && Shell._grupTerakhir !== id && Shell._buka[id] !== false) Shell.bukaGrup(id, true);
    Shell._grupTerakhir = id;
    Shell.tandaiSub();
    document.getElementById('judulHp').textContent = def.judul || '';
    document.title = (def.judul ? def.judul + ' · ' : '') + 'Inventaris Rawat Inap';
    document.getElementById('shell').classList.remove('laci');
  };
  Shell.status = function (ok) { var e = document.getElementById('offline'); if (e) e.hidden = !!ok; };
  Shell.ikonTema = function () { var gelap = document.documentElement.getAttribute('data-theme') === 'dark', b = document.getElementById('tbTema'); if (b) { b.innerHTML = ik(gelap ? 'sun' : 'moon'); b.title = gelap ? 'Tema terang' : 'Tema gelap'; } };
  Shell.tema = function (t) {
    if (!t) t = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', t); U.simpanLokal('inv_tema', t); Shell.ikonTema();
    var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t === 'dark' ? '#0F1012' : '#F6F6F7';
  };
  Shell.jam = function () {
    var a = document.getElementById('tglKini'); if (!a) return;
    var s = U.sifKini(); a.textContent = U.hariTgl(U.iso()); document.getElementById('sifKini').textContent = 'Sif ' + s.label + ' · ' + s.jam.replace(':', '.') + ' WIB';
  };
  setInterval(function () { Shell.jam(); }, 30000);

  /* ---------- Notifikasi lonceng ---------- */
  function kunciBaca() { return 'inv_notif_' + Sesi.uid(); }
  Shell.gambarTitik = function (list) { var t = document.getElementById('titikNotif'); if (t) t.hidden = !(list && list[0] && list[0].id !== U.bacaLokal(kunciBaca(), '')); };
  Shell.panelNotif = function () {
    var np = document.getElementById('np'), tb = document.getElementById('tbNotif');
    if (!np.hidden) { np.hidden = true; tb.setAttribute('aria-expanded', 'false'); return; }
    np.hidden = false; tb.setAttribute('aria-expanded', 'true');
    var gambar = function (d) {
      var list = (d && d.notif) || [], baca = U.bacaLokal(kunciBaca(), ''), lama = false;
      np.innerHTML = '<div class="np-h"><b>Notifikasi</b><button type="button" class="btn sm hantu" data-tandai>Tandai dibaca</button></div><div class="np-l">' +
        (list.length ? list.map(function (n) {
          if (n.id === baca) lama = true;
          return '<div class="ni' + (lama ? '' : ' baru') + '" data-ref="' + esc(n.ref) + '" role="button" tabindex="0"><span class="nic">' + ik(IKON_NOTIF[n.ikon] || 'bell') + '</span><div><b>' + esc(n.judul) + '</b><p>' + esc(n.isi) + '</p><small>' + U.waktu(n.waktu) + '</small></div></div>';
        }).join('') : UI.kosong('bell', 'Belum ada notifikasi', 'Laporan kerusakan, pengingat kalibrasi, dan peminjaman akan muncul di sini.')) + '</div>';
    };
    var ada = Data.ada('notif.list', {});
    if (ada) gambar(ada); else np.innerHTML = UI.rangkaTabel(4);
    Q('notif.list', {}, { ttl: 5000 }).then(function (d) { if (!np.hidden) gambar(d); Shell.gambarTitik(d.notif); }, function (er) { np.innerHTML = '<div class="kartu-b">' + esc(er.message) + '</div>'; });
  };
  function bukaRef(ref) {
    ref = String(ref || '');
    if (/^KRS-/.test(ref)) location.hash = '#/rusak?id=' + ref;
    else if (/^PJM-/.test(ref)) location.hash = '#/pinjam?id=' + ref;
    else if (/^BRG-/.test(ref)) location.hash = '#/inv?id=' + ref;
    else if (/^BA-/.test(ref)) location.hash = '#/rusak';
  }

  /* Polling adaptif: hanya saat tab terlihat; 60 dtk bila aktif, 180 dtk bila diam > 2 menit. notif + boot = 1 batch. */
  Shell.jadwalPoll = function () {
    clearTimeout(pollT);
    var jeda = Date.now() - aktifTerakhir > 120000 ? 180000 : 60000;
    pollT = setTimeout(function () {
      if (!Sesi.me || !Shell.ada()) return;
      if (document.visibilityState !== 'visible') return Shell.jadwalPoll();
      Promise.all([Data._antre('notif.list', {}, true), Data._antre('auth.boot', {}, true)]).then(function (h) {
        Data.tanam('notif.list', {}, h[0]); Shell.gambarTitik(h[0].notif);
        var b = h[1]; if (b && U.hash([b.badge, b.menu, b.setelan, b.ruangan]) !== U.hash([Sesi.boot.badge, Sesi.boot.menu, Sesi.boot.setelan, Sesi.boot.ruangan])) { Sesi.terapkanBoot(b); Shell.gambarMenu(); }
      }).catch(function () { }).then(Shell.jadwalPoll);
    }, jeda);
  };
  ['pointerdown', 'keydown'].forEach(function (ev) { document.addEventListener(ev, function () { var lama = Date.now() - aktifTerakhir > 120000; aktifTerakhir = Date.now(); Sesi.aktif(); if (lama) Shell.jadwalPoll(); }, { passive: true }); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && Sesi.me) { Sesi.cekIdle(); Shell.jam(); } });

  Shell.pasangEvent = function () {
    var shell = document.getElementById('shell');
    shell.addEventListener('click', function (e) {
      var t = e.target.closest('button, a, [data-ref]'); if (!t) return;
      var id = t.id;
      if (t.classList.contains('nav-a')) {
        var k = t.getAttribute('data-k');
        if (shell.classList.contains('ciut') && W.innerWidth >= 1024) Router.ke('#/' + k);     // menu diciutkan: langsung ke halaman
        else Shell.bukaGrup(k, !t.parentNode.classList.contains('buka'), true);
        return;
      }
      if (t.parentNode && t.parentNode.classList && t.parentNode.classList.contains('nav-sub')) { e.preventDefault(); Router.ke(t.getAttribute('href')); return; }
      if (id === 'tbMenu') shell.classList.add('laci');
      else if (id === 'tbTutupMenu') shell.classList.remove('laci');
      else if (id === 'tbCiut') { shell.classList.toggle('ciut'); U.simpanLokal('inv_ciut', shell.classList.contains('ciut')); }
      else if (id === 'tbTema') Shell.tema();
      else if (id === 'tbNotif') Shell.panelNotif();
      else if (id === 'tbPindai' || id === 'fab' || t.hasAttribute('data-pindai')) Aksi.pindai();
      else if (id === 'tbProfil') Aksi.profil();
      else if (id === 'tbKeluar') Aksi.keluar();
      else if (t.hasAttribute('data-tandai')) { var d = Data.ada('notif.list', {}); if (d && d.notif[0]) U.simpanLokal(kunciBaca(), d.notif[0].id); document.querySelectorAll('.ni.baru').forEach(function (n) { n.classList.remove('baru'); }); Shell.gambarTitik(d && d.notif); }
      else if (t.hasAttribute('data-ref')) { document.getElementById('np').hidden = true; bukaRef(t.getAttribute('data-ref')); }
    });
    document.getElementById('tirai').addEventListener('click', function () { shell.classList.remove('laci'); });
    var cm = document.getElementById('cariMenu');
    cm.addEventListener('input', function () {
      var q = cm.value.toLowerCase(), cocok = function (el) { return el.textContent.toLowerCase().indexOf(q) >= 0; };
      document.querySelectorAll('#nav > a').forEach(function (a) { a.hidden = q && !cocok(a); });
      document.querySelectorAll('#nav .nav-g').forEach(function (g) {
        var induk = cocok(g.querySelector('.nav-a')), ada = false;
        g.querySelectorAll('.nav-sub a').forEach(function (a) { var ok = !q || induk || cocok(a); a.hidden = !ok; if (ok) ada = true; });
        g.hidden = !!q && !ada; g.classList.toggle('cari', !!q && ada);
        g.querySelector('.nav-sub').hidden = q ? !ada : !g.classList.contains('buka');      // saat mencari, grup yang cocok ikut terbuka
      });
      document.querySelectorAll('#nav .nav-h').forEach(function (h) { h.hidden = !!q; });
    });
    cm.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var a = Array.prototype.filter.call(document.querySelectorAll('#nav a'), function (x) { return !x.hidden && x.offsetParent; })[0]; if (a) { cm.value = ''; cm.dispatchEvent(new Event('input')); cm.blur(); Router.ke(a.getAttribute('href')); } } });
    var cg = document.getElementById('cariG');
    cg.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var v = cg.value.trim(); HST.ambil('inv', {}).cari = v; HST.ambil('inv').hal = 1; Router.ke('#/inv' + (v ? '?q=' + encodeURIComponent(v) : '')); cg.blur(); } });
  };
  /* Listener tingkat dokumen dipasang sekali saja (kerangka dapat dibangun ulang setelah keluar–masuk) */
  document.addEventListener('click', function (e) { var np = document.getElementById('np'); if (np && !np.hidden && !e.target.closest('#np, #tbNotif')) { np.hidden = true; document.getElementById('tbNotif').setAttribute('aria-expanded', 'false'); } });
  document.addEventListener('keydown', function (e) {
    if (!Shell.ada() || UI._tumpuk.length) return;
    var ketik = /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || ''), cm = document.getElementById('cariMenu'), cg = document.getElementById('cariG');
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (W.innerWidth < 1024) document.getElementById('shell').classList.add('laci'); cm.focus(); }
    else if (e.key === '/' && !ketik) { e.preventDefault(); if (cg.offsetParent) cg.focus(); else cm.focus(); }
  });

  W.UI = UI;
})(window);
