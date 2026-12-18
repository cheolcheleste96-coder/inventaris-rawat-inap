/* Catatan penggunaan: mode "Hari ini" (perawat) dan grid bulanan tanggal 1–31 × P/S/M.
 * Centang disimpan otomatis per 700 ms (satu panggilan untuk banyak sel), tampilan diperbarui seketika. */
(function (W) {
  'use strict';
  var esc = U.esc, ik = W.ik, SIF = ['P', 'S', 'M'], NAMA_SIF = ['Pagi', 'Siang', 'Malam'];

  function ruangAwal() { return Sesi.me.ruangId || ((Sesi.boot.ruangan.filter(function (r) { return r.aktif; })[0] || {}).id) || ''; }
  function st() { return HST.ambil('use', { mode: Sesi.peran() === 'Perawat' ? 'hari' : 'grid', ruang: ruangAwal(), periode: U.periode(), cari: '' }); }
  function payload() { var s = st(); return { ruangId: s.ruang, periode: s.mode === 'hari' ? U.sifKini().periode : s.periode }; }
  function geserBulan(p, n) { var y = +p.slice(0, 4), m = +p.slice(5, 7) - 1 + n; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return y + '-' + U.pad(m + 1); }

  /* ---------- Antrean simpan ---------- */
  var P = { g: null, p: null, ubah: {}, ket: {}, t: null, jalan: false, el: null };
  function sibuk() { return P.jalan || Object.keys(P.ubah).length || Object.keys(P.ket).length; }
  function status(teks, kelas) { var e = document.getElementById('useSt'); if (e) { e.innerHTML = teks; e.className = 'simpan-st ' + (kelas || ''); } }
  function antre() { clearTimeout(P.t); status(ik('jam') + ' Menyimpan…', 't-wa'); P.t = setTimeout(kirim, 700); }
  function kirim() {
    clearTimeout(P.t);
    if (P.jalan || (!Object.keys(P.ubah).length && !Object.keys(P.ket).length)) return Promise.resolve();
    var ubah = Object.keys(P.ubah).map(function (k) { return P.ubah[k]; }), ket = Object.keys(P.ket).map(function (b) { return { b: b, t: P.ket[b] }; });
    var p = P.p, g = P.g; P.ubah = {}; P.ket = {}; P.jalan = true;
    return T('use.simpan', { ruangId: p.ruangId, periode: p.periode, ubah: ubah, ket: ket }, { diam: true }).then(function () {
      P.jalan = false; Data.tanam('use.grid', p, g);
      if (sibuk()) return kirim();
      status(ik('cekBulat') + ' Tersimpan ' + U.jamMenit());
    }, function (er) {
      P.jalan = false; UI.toast(er.message, 'er'); status(ik('alert') + ' Gagal menyimpan', 't-er');
      delete Data.c[Data.kunci('use.grid', p)]; Router.muatUlang();
    });
  }
  W.addEventListener('hashchange', function () { if (sibuk()) kirim(); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden' && sibuk()) kirim(); });

  /* Ubah satu sel di memori + perbarui baris perawat (inisial) */
  function setel(g, b, x, v) {
    var r = g.baris.filter(function (z) { return z.barangId === b; })[0]; if (!r) return;
    r.sif = r.sif.slice(0, x) + (v ? 'v' : '.') + r.sif.slice(x + 1);
    r.jumlah = r.sif.replace(/\./g, '').length;
    if (v && !g.perawat[x]) { g.perawat[x] = Sesi.me.nik; g.perawatInfo[Sesi.me.nik] = { nama: Sesi.me.nama, ini: Sesi.me.ini }; }
    if (!v && !g.baris.some(function (z) { var c = z.sif.charAt(x); return c && c !== '.'; })) g.perawat[x] = '';
    P.ubah[b + '|' + x] = { b: b, x: x, v: v };
    return r;
  }
  function bisa(g, x) { return !g.terkunci && x >= (g.mulai || 0) && x < g.batas; }

  /* ---------- Mode Hari ini ---------- */
  function gambarHari(g, el) {
    var sk = U.sifKini(), s = st(), d = +sk.tanggal.slice(8, 10), dasar = (d - 1) * 3, q = s.cari.toLowerCase(), set = Sesi.boot.setelan;
    var jam = [set.SIF_PAGI, set.SIF_SIANG, set.SIF_MALAM];
    var list = g.baris.filter(function (r) { return !q || (r.nama + ' ' + r.noSeri).toLowerCase().indexOf(q) >= 0; });
    var tercatat = g.baris.filter(function (r) { var c = r.sif.charAt(dasar + sk.sif); return c && c !== '.'; }).length;
    var h = '<div class="hari-ini"><div class="hi-kepala"><div><h2>' + esc(U.hariTgl(sk.tanggal)) + '</h2><span class="mu">Sif ' + sk.label + ' sedang berjalan · ' + tercatat + ' dari ' + g.baris.length + ' alat sudah dicatat sif ini</span></div>' +
      '<div class="chips">' + [0, 1, 2].map(function (i) { return '<span class="chip' + (i < sk.sif ? ' selesai' : i === sk.sif ? ' kini' : '') + '">' + NAMA_SIF[i] + ' ' + String(jam[i]).replace(':', '.') + '</span>'; }).join('') + '</div></div>';
    if (g.baris.length > 6) h += '<label class="cari">' + ik('search') + '<input class="inp" id="useCari" type="search" placeholder="Cari alat di ruangan ini…" value="' + esc(s.cari) + '" style="width:100%"></label>';
    if (!g.baris.length) h += '<div class="kartu">' + UI.kosong('clip', 'Belum ada alat di ruangan ini', 'Alat yang terdaftar atau dipinjam ke ruangan ini akan tampil di sini.') + '</div>';
    list.forEach(function (r) {
      h += '<div class="hi-kartu" data-baris="' + esc(r.barangId) + '"><div><b>' + esc(r.nama) + (r.pinjaman ? ' <span class="bd in" style="height:22px;font-size:12px">Pinjaman</span>' : '') + '</b>' +
        '<small>' + esc(r.noSeri) + ' · ' + r.jumlah + ' sif bulan ini' + (r.keadaan && r.keadaan !== 'Baik' ? ' · ' + UI.bdKeadaan(r.keadaan) : '') + '</small></div><div class="sifb" role="group" aria-label="Sif ' + esc(r.nama) + '">';
      for (var i = 0; i < 3; i++) {
        var x = dasar + i, c = r.sif.charAt(x), on = c && c !== '.';
        h += '<button type="button" data-b="' + esc(r.barangId) + '" data-x="' + x + '" aria-pressed="' + (on ? 'true' : 'false') + '"' + (bisa(g, x) ? '' : ' disabled') + ' title="' + NAMA_SIF[i] + '" aria-label="' + esc(r.nama) + ' sif ' + NAMA_SIF[i] + '">' + SIF[i] + '</button>';
      }
      h += '</div></div>';
    });
    if (q && !list.length) h += '<div class="kartu">' + UI.kosong('search', 'Alat tidak ditemukan', '') + '</div>';
    el.querySelector('#useIsi').innerHTML = h + '<p class="catatan">' + ik('info') + ' Tekan P / S / M untuk menandai alat dipakai pada sif itu. Tersimpan otomatis dan nama Anda tercatat di baris perawat.</p></div>';
  }

  /* ---------- Mode grid bulanan ---------- */
  function gambarGrid(g, el) {
    var hari = g.hari, n = hari * 3, kini = g.periode === U.periode() ? +g.hariIni.slice(8, 10) : 0, a = [];
    a.push('<div class="gw"><table class="g" aria-label="Catatan penggunaan ' + esc(U.namaPeriode(g.periode)) + '"><thead><tr><th class="nm" rowspan="2">Nama barang</th>');
    for (var d = 1; d <= hari; d++) a.push('<th colspan="3" class="dm' + (d === kini ? ' ini' : '') + '">' + d + '</th>');
    a.push('<th class="jml" rowspan="2">Jumlah</th><th class="ket" rowspan="2">Keterangan</th></tr><tr>');
    for (d = 1; d <= hari; d++) for (var i = 0; i < 3; i++) a.push('<th class="' + (i === 2 ? 'dm' : '') + (d === kini ? ' ini' : '') + '" title="' + NAMA_SIF[i] + '">' + SIF[i] + '</th>');
    a.push('</tr></thead><tbody>');
    g.baris.forEach(function (r) {
      a.push('<tr><th class="nm" scope="row"><b title="' + esc(r.nama) + '">' + esc(r.nama) + (r.pinjaman ? '<span class="tg">Pinjaman</span>' : '') + '</b><small>' + esc(r.noSeri) + '</small></th>');
      for (var x = 0; x < n; x++) {
        var c = r.sif.charAt(x), on = c && c !== '.', dd = Math.floor(x / 3) + 1, ok = bisa(g, x);
        a.push('<td class="sl' + (c === 'q' ? ' q' : '') + (x % 3 === 2 ? ' dm' : '') + (dd === kini ? ' ini' : '') + (!ok && kini && dd > kini ? ' nanti' : '') + '"' + (c === 'q' ? ' title="Dicentang lewat pindai QR"' : '') + '>' +
          '<input type="checkbox" data-b="' + esc(r.barangId) + '" data-x="' + x + '"' + (on ? ' checked' : '') + (ok ? '' : ' disabled') + ' aria-label="' + esc(r.nama) + ' ' + dd + ' ' + NAMA_SIF[x % 3] + '"></td>');
      }
      a.push('<td class="jml" data-jml="' + esc(r.barangId) + '">' + r.jumlah + '</td><td class="ket"><input data-ket="' + esc(r.barangId) + '" value="' + esc(r.ket) + '" maxlength="300" placeholder="—"' + (g.batas > 0 && !g.terkunci ? '' : ' disabled') + ' aria-label="Keterangan ' + esc(r.nama) + '"></td></tr>');
    });
    a.push('</tbody><tfoot><tr><th class="nm">Perawat (inisial)</th>');
    for (var y = 0; y < n; y++) { var nik = g.perawat[y], inf = nik && g.perawatInfo[nik]; a.push('<td class="nr' + (y % 3 === 2 ? ' dm' : '') + '" data-nr="' + y + '"' + (inf ? ' title="' + esc(inf.nama) + '"' : '') + '>' + (inf ? esc(inf.ini) : '') + '</td>'); }
    a.push('<td class="jml">' + g.baris.reduce(function (t, r) { return t + r.jumlah; }, 0) + '</td><td></td></tr></tfoot></table></div>');
    el.querySelector('#useIsi').innerHTML = '<section class="kartu">' + (g.baris.length ? a.join('') : UI.kosong('clip', 'Belum ada catatan', g.periode === U.periode() ? 'Belum ada alat di ruangan ini.' : 'Tidak ada catatan penggunaan pada bulan ini.')) + '</section>' +
      '<div class="legenda" style="border:0;padding-top:12px"><span style="--c:var(--acc)">Dicentang lewat pindai QR</span><span style="--c:var(--ln2)">Tanggal mendatang / terkunci</span><span style="--c:var(--peach2)">Hari ini</span></div>';
  }

  Router.daftar('use', {
    judul: 'Catatan Penggunaan',
    muat: function () { return [['use.grid', payload()]]; },
    bolehSegar: function () { return !sibuk(); },
    /* Grid bulan berjalan: gulir otomatis agar tanggal hari ini terlihat */
    sesudah: function (ctx) {
      if (ctx.diam) return;
      var gw = ctx.el.querySelector('.gw'), ini = gw && gw.querySelector('thead .ini');
      if (ini) gw.scrollLeft = Math.max(0, ini.offsetLeft - gw.querySelector('thead .nm').offsetWidth - 3 * ini.offsetWidth);
    },
    render: function (ctx) {
      var s = st(), p = payload(), admin = Sesi.admin(), karu = Sesi.karu();
      if (!s.ruang) { ctx.el.innerHTML = '<div class="kartu">' + UI.kosong('building', 'Belum ada ruangan', 'Admin perlu menambahkan ruangan di Pengaturan.') + '</div>'; return; }
      return Q('use.grid', p).then(function (g0) {
        if (ctx.basi()) return;
        var g = JSON.parse(JSON.stringify(g0)); P.g = g; P.p = p;
        var lalu = g.periode < U.periode(), h = '<div class="ph"><div><h1>Catatan Penggunaan</h1><p>' + esc(UI.namaRuang(g.ruangId)) + ' · ' + esc(U.namaPeriode(g.periode)) + ' · <span id="useSt" class="simpan-st">' + ik('cekBulat') + ' Tersimpan otomatis</span></p></div><div class="aksi">' +
          '<div class="seg" role="tablist"><button type="button" data-mode="hari" class="' + (s.mode === 'hari' ? 'on' : '') + '">Hari ini</button><button type="button" data-mode="grid" class="' + (s.mode === 'grid' ? 'on' : '') + '">Grid bulanan</button></div>';
        if (admin) h += '<select class="inp" id="useRuang" aria-label="Ruangan" style="width:auto;min-width:170px">' + UI.opsi(UI.opsiRuang(true), s.ruang) + '</select>';
        if (s.mode === 'grid') h += '<div class="blnav"><button type="button" class="ib kecil" data-bulan="-1" aria-label="Bulan sebelumnya">' + ik('kiri') + '</button><b>' + esc(U.namaPeriode(g.periode)) + '</b><button type="button" class="ib kecil" data-bulan="1" aria-label="Bulan berikutnya"' + (g.periode >= U.periode() ? ' disabled' : '') + '>' + ik('kanan') + '</button></div>';
        if (admin || karu) h += Aksi.tombolCetak('penggunaan', 'Cetak');
        if ((admin || karu) && lalu && s.mode === 'grid') h += g.terkunci ? (admin ? '<button type="button" class="btn" data-kunci="0">' + ik('gembok') + ' Buka kunci</button>' : '') : '<button type="button" class="btn" data-kunci="1">' + ik('gembok') + ' Kunci periode</button>';
        h += '</div></div>';
        if (g.terkunci) h += '<div class="banner wa">' + ik('gembok') + '<span>Periode ini sudah dikunci. Catatan hanya dapat dilihat dan dicetak.</span></div>';
        else if (lalu && g.batas === 0) h += '<div class="banner in">' + ik('info') + '<span>Bulan yang sudah lewat hanya dapat dikoreksi oleh Kepala Ruangan atau Admin.</span></div>';
        else if (lalu && g.mulai) h += '<div class="banner pe">' + ik('jam') + '<span>Sif malam tanggal ' + g.hari + ' masih dapat dicatat sampai sif pagi dimulai.</span></div>';
        else if (lalu && s.mode === 'grid') h += '<div class="banner in">' + ik('info') + '<span>Bulan lalu masih dapat dikoreksi. Kunci periode setelah diperiksa agar tidak berubah lagi.</span></div>';
        ctx.el.innerHTML = h + '<div id="useIsi"></div>';
        (s.mode === 'hari' ? gambarHari : gambarGrid)(g, ctx.el);

        ctx.on('click', 'button', function (e, t) {
          if (t.hasAttribute('data-mode')) { var m = t.getAttribute('data-mode'); if (m !== s.mode) { kirim(); s.mode = m; Router.muatUlang(); } }
          else if (t.hasAttribute('data-bulan')) { kirim(); s.periode = geserBulan(g.periode, +t.getAttribute('data-bulan')); if (s.periode > U.periode()) s.periode = U.periode(); Router.muatUlang(); }
          else if (t.hasAttribute('data-cetak')) { var f = t.getAttribute('data-format'); UI.proses(t, function () { return kirim().then(function () { return Aksi.cetak('penggunaan', { ruangId: g.ruangId, periode: g.periode }, f); }); }); }
          else if (t.hasAttribute('data-kunci')) {
            var kunci = t.getAttribute('data-kunci') === '1';
            UI.konfirmasi({ judul: kunci ? 'Kunci periode ' + U.namaPeriode(g.periode) + '?' : 'Buka kunci periode?', pesan: kunci ? 'Setelah dikunci, catatan bulan ini tidak dapat diubah lagi kecuali dibuka Admin.' : 'Catatan bulan ini dapat dikoreksi lagi oleh Kepala Ruangan dan Admin.', ya: kunci ? 'Kunci' : 'Buka kunci' })
              .then(function (ya) { if (ya) UI.proses(t, function () { return kirim().then(function () { return Aksi.tulis('use.kunci', { ruangId: g.ruangId, periode: g.periode, kunci: kunci }); }).then(function () { UI.toast(kunci ? 'Periode dikunci.' : 'Kunci periode dibuka.'); }); }); });
          }
          else if (t.hasAttribute('data-x') && s.mode === 'hari') {
            var b = t.getAttribute('data-b'), x = +t.getAttribute('data-x'), v = t.getAttribute('aria-pressed') !== 'true';
            if (!bisa(g, x)) return;
            setel(g, b, x, v); t.setAttribute('aria-pressed', v ? 'true' : 'false'); antre();
            var r = g.baris.filter(function (z) { return z.barangId === b; })[0], sm = t.closest('.hi-kartu').querySelector('small');
            if (sm) sm.innerHTML = esc(r.noSeri) + ' · ' + r.jumlah + ' sif bulan ini' + (r.keadaan && r.keadaan !== 'Baik' ? ' · ' + UI.bdKeadaan(r.keadaan) : '');
          }
        });
        ctx.on('change', 'input[type=checkbox][data-x], #useRuang', function (e, t) {
          if (t.id === 'useRuang') { kirim(); s.ruang = t.value; Router.muatUlang(); return; }
          var b = t.getAttribute('data-b'), x = +t.getAttribute('data-x');
          if (!bisa(g, x)) { t.checked = !t.checked; return; }
          var r = setel(g, b, x, t.checked); t.parentNode.classList.remove('q'); t.parentNode.removeAttribute('title');
          var j = ctx.el.querySelector('[data-jml="' + b + '"]'); if (j) j.textContent = r.jumlah;
          var nr = ctx.el.querySelector('[data-nr="' + x + '"]'), nik = g.perawat[x], inf = nik && g.perawatInfo[nik];
          if (nr) { nr.textContent = inf ? inf.ini : ''; nr.title = inf ? inf.nama : ''; }
          var tot = ctx.el.querySelector('tfoot .jml'); if (tot) tot.textContent = g.baris.reduce(function (a, z) { return a + z.jumlah; }, 0);
          antre();
        });
        ctx.on('change', 'input[data-ket]', function (e, t) {
          var b = t.getAttribute('data-ket'), r = g.baris.filter(function (z) { return z.barangId === b; })[0];
          if (r && r.ket !== t.value.trim()) { r.ket = t.value.trim(); P.ket[b] = r.ket; antre(); }
        });
        ctx.on('input', '#useCari', U.debounce(function (e, t) { s.cari = t.value; gambarHari(g, ctx.el); var c = ctx.el.querySelector('#useCari'); if (c) { c.focus(); c.setSelectionRange(c.value.length, c.value.length); } }, 160));
      });
    }
  });
})(window);
