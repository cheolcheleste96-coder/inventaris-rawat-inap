/* KIR ruangan (pratinjau kertas + cetak templet) dan Rekap & Laporan bulanan/tahunan */
(function (W) {
  'use strict';
  var esc = U.esc, ik = W.ik;
  function ruangAwal() { return Sesi.me.ruangId || ((Sesi.boot.ruangan.filter(function (r) { return r.aktif; })[0] || {}).id) || ''; }
  function klikCetak(ctx, jenis, payload) {
    ctx.on('click', '[data-cetak]', function (e, t) { UI.proses(t, function () { return Aksi.cetak(jenis, payload(), t.getAttribute('data-format')); }); });
  }

  /* ---------- KIR ---------- */
  function stK() { return HST.ambil('kir', { ruang: ruangAwal() }); }
  function kertasKir(d) {
    var s = d.setelan, t = { j: 0, p: 0, h: 0, b: 0, k: 0, r: 0 }, kodeLok = (s.KODE_LOKASI ? s.KODE_LOKASI + '.' : '') + d.ruang.id;
    var rows = d.items.map(function (b, i) {
      t.j += b.jumlah; t.p += b.pindahan; t.h += b.harga * b.jumlah; t.b += b.keadaan === 'Baik'; t.k += b.keadaan === 'Kurang'; t.r += b.keadaan === 'Rusak';
      return '<tr><td class="c">' + (i + 1) + '</td><td>' + esc(b.nama) + '</td><td>' + esc(b.merk) + '</td><td>' + esc(b.noSeri) + '</td><td>' + esc(b.ukuran) + '</td><td>' + esc(b.bahan) + '</td>' +
        '<td class="c">' + esc(b.tahun) + '</td><td>' + esc(b.noKode) + '</td><td class="c">' + b.jumlah + '</td><td class="c">' + (b.pindahan || '–') + '</td><td class="r">' + U.angka(b.harga * b.jumlah) + '</td>' +
        '<td class="c">' + (b.keadaan === 'Baik' ? '✓' : '') + '</td><td class="c">' + (b.keadaan === 'Kurang' ? '✓' : '') + '</td><td class="c">' + (b.keadaan === 'Rusak' ? '✓' : '') + '</td>' +
        '<td>' + esc(b.lokasiId !== b.ruangId ? 'Dipinjam ke ' + b.lokasiNama : b.ket) + '</td></tr>';
    }).join('');
    var nomor = ''; for (var i = 1; i <= 15; i++) nomor += '<th style="font-weight:500">' + i + '</th>';
    return '<div class="kertas"><div class="kop"><b>' + esc(String(s.INSTANSI_PEMDA).toUpperCase()) + '</b><b>' + esc(String(s.INSTANSI_NAMA).toUpperCase()) + '</b><span>' + esc(s.INSTANSI_UNIT) + '</span><span>' + esc(s.INSTANSI_ALAMAT) + '</span></div>' +
      '<div class="kjudul">KARTU INVENTARIS RUANGAN (KIR)</div><div class="kmeta"><span>Unit kerja</span><span>: ' + esc(s.INSTANSI_UNIT) + '</span><span>Ruangan</span><span>: <b>' + esc(d.ruang.nama) + '</b></span><span>Kode lokasi</span><span>: ' + esc(kodeLok) + '</span></div>' +
      '<table class="kt"><thead><tr><th rowspan="2">No. Urut</th><th rowspan="2">Jenis Barang /<br>Nama Barang</th><th rowspan="2">Merk / Model</th><th rowspan="2">No. Seri<br>Pabrik</th><th rowspan="2">Ukuran</th><th rowspan="2">Bahan</th>' +
      '<th rowspan="2">Tahun Pembuatan /<br>Pembelian</th><th rowspan="2">No. Kode<br>Barang</th><th rowspan="2">Jumlah Barang<br>Register</th><th rowspan="2">Jumlah Barang<br>Pindahan</th><th rowspan="2">Harga Beli /<br>Perolehan (Rp)</th><th colspan="3">Keadaan Barang</th><th rowspan="2">Keterangan</th></tr>' +
      '<tr><th>B</th><th>KB</th><th>RB</th></tr><tr>' + nomor + '</tr></thead><tbody>' + (rows || '<tr><td colspan="15" class="c">Belum ada barang di ruangan ini.</td></tr>') + '</tbody>' +
      '<tfoot><tr><td colspan="8" class="c"><b>JUMLAH</b></td><td class="c"><b>' + t.j + '</b></td><td class="c"><b>' + t.p + '</b></td><td class="r"><b>' + U.angka(t.h) + '</b></td><td class="c"><b>' + t.b + '</b></td><td class="c"><b>' + t.k + '</b></td><td class="c"><b>' + t.r + '</b></td><td></td></tr></tfoot></table>' +
      '<div class="ttd"><div>Mengetahui,<br>Kepala Ruangan<div class="nm">' + esc(d.karu ? d.karu.nama : '(..............................)') + '</div>NIP ..............................</div>' +
      '<div>' + esc(s.INSTANSI_KOTA) + ', ' + U.tglPanjang(U.iso()) + '<br>Penanggung Jawab Alat<div class="nm">' + esc(s.PJ_NAMA || '(..............................)') + '</div>NIP ' + esc(s.PJ_NIP || '..............................') + '</div></div></div>';
  }
  Router.daftar('kir', {
    judul: 'KIR Ruangan', peran: ['Admin', 'Kepala Ruangan'],
    muat: function () { return [['kir.data', { ruangId: Sesi.admin() ? stK().ruang : Sesi.me.ruangId }]]; },
    render: function (ctx) {
      var s = stK(), p = this.muat()[0][1];
      return Q('kir.data', p).then(function (d) {
        if (ctx.basi()) return;
        var unit = d.items.reduce(function (a, b) { return a + b.jumlah; }, 0);
        ctx.el.innerHTML = '<div class="ph"><div><h1>Kartu Inventaris Ruangan</h1><p>' + esc(d.ruang.nama) + ' · ' + d.items.length + ' jenis barang · ' + unit + ' unit</p></div><div class="aksi">' +
          (Sesi.admin() ? '<select class="inp" id="kirRuang" aria-label="Ruangan" style="width:auto;min-width:180px">' + UI.opsi(UI.opsiRuang(true), s.ruang) + '</select>' : '') + Aksi.tombolCetak('kir') + '</div></div>' +
          '<div class="banner in">' + ik('info') + '<span>Pratinjau di layar. PDF/Excel resmi memakai templet Google Sheets (dapat diedit Admin di Pengaturan → Templet) dan memuat QR verifikasi.</span></div>' +
          '<section class="kartu"><div class="tw" style="padding:16px">' + kertasKir(d) + '</div></section>';
        ctx.on('change', '#kirRuang', function (e, t) { s.ruang = t.value; Router.muatUlang(); });
        klikCetak(ctx, 'kir', function () { return { ruangId: d.ruang.id }; });
      });
    }
  });

  /* ---------- Rekap & Laporan ---------- */
  var JENIS = [['inv', 'Inventaris'], ['use', 'Pemakaian barang'], ['rusak', 'Kerusakan'], ['pinjam', 'Peminjaman']];
  function stR() { var n = new Date(); return HST.ambil('rekap', { jenis: 'inv', mode: 'bulan', tahun: n.getFullYear(), bulan: n.getMonth() + 1, ruang: '' }); }
  function payloadR() { var s = stR(); return { jenis: s.jenis, mode: s.mode, tahun: s.tahun, bulan: s.bulan, ruangId: Sesi.admin() ? s.ruang : '' }; }
  function sel(k, v) {
    if (typeof v === 'number' && k.rp) return U.rp(v);
    if (typeof v === 'number') return U.angka(v);
    if (k.s) return UI.bdAuto(String(v));
    return esc(v);
  }
  Router.daftar('rekap', {
    judul: 'Rekap & Laporan', peran: ['Admin', 'Kepala Ruangan'],
    muat: function () { return [['rekap.data', payloadR()]]; },
    render: function (ctx) {
      var s = stR();
      if (!ctx.diam && ctx.q.jenis && JENIS.some(function (j) { return j[0] === ctx.q.jenis; })) s.jenis = ctx.q.jenis;   // dari sub menu
      Shell.tandaiSub();
      var p = payloadR(), thnKini = new Date().getFullYear();
      return Q('rekap.data', p).then(function (d) {
        if (ctx.basi()) return;
        var tahun = []; for (var y = thnKini; y >= thnKini - 5; y--) tahun.push(y);
        var subJudul = (JENIS.filter(function (j) { return j[0] === s.jenis; })[0] || JENIS[0])[1];
        var h = '<div class="ph"><div><h1>Rekap & Laporan <span class="h1-sub">/ ' + esc(subJudul) + '</span></h1><p>Laporan berbentuk tabel untuk atasan · ' + esc(d.periode) + ' · ' + esc(d.lingkup) + '</p></div><div class="aksi">' +
          '<button type="button" class="btn" data-csv>' + ik('unduh') + ' CSV</button>' + Aksi.tombolCetak('rekap') + '</div></div>' +
          '<div class="bar">' +
          '<div class="ctl"><div class="seg"><button type="button" data-mode="bulan" class="' + (s.mode === 'bulan' ? 'on' : '') + '">Bulanan</button><button type="button" data-mode="tahun" class="' + (s.mode === 'tahun' ? 'on' : '') + '">Tahunan</button></div>' +
          (s.mode === 'bulan' ? '<select class="inp" id="rkBulan" aria-label="Bulan">' + UI.opsi(U.BLN.map(function (b, i) { return [i + 1, b]; }), s.bulan) + '</select>' : '') +
          '<select class="inp" id="rkTahun" aria-label="Tahun" style="min-width:110px">' + UI.opsi(tahun, s.tahun) + '</select>' +
          (Sesi.admin() ? '<select class="inp" id="rkRuangR" aria-label="Ruangan">' + UI.opsi(UI.opsiRuang(true, 'Seluruh ruangan'), s.ruang) + '</select>' : '') + '</div></div>';
        h += '<section class="kartu"><div class="kartu-h"><div><h3>' + esc(d.judul) + '</h3><p>' + esc(d.periode) + ' · ' + esc(d.lingkup) + ' · ' + d.baris.length + ' baris</p></div></div>';
        if (d.catatan) h += '<div class="banner wa" style="margin:14px 20px 0">' + ik('info') + '<span>' + esc(d.catatan) + '</span></div>';
        if (!d.baris.length) h += UI.kosong('chart', 'Tidak ada data pada periode ini', 'Pilih periode atau ruangan lain.');
        else h += '<div class="tw"><table class="t tumpuk"><thead><tr>' + d.kolom.map(function (k) { return '<th' + (k.n ? ' class="num"' : '') + '>' + esc(k.t) + '</th>'; }).join('') + '</tr></thead><tbody>' +
          d.baris.map(function (r) { return '<tr>' + r.map(function (v, i) { var k = d.kolom[i]; return '<td' + (i === 0 ? ' class="utama-sel"' : ' data-l="' + esc(k.t) + '"') + (k.n && i ? ' class="num"' : '') + '>' + (i === 0 ? '<b>' + esc(v) + '</b>' : sel(k, v)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody>' +
          (d.total ? '<tfoot><tr>' + d.total.map(function (v, i) { var k = d.kolom[i]; return '<td' + (k.n ? ' class="num"' : '') + (i ? ' data-l="' + esc(k.t) + '"' : '') + '>' + (v === '' ? '' : sel(k, v)) + '</td>'; }).join('') + '</tr></tfoot>' : '') + '</table></div>';
        ctx.el.innerHTML = h + '</section>';
        ctx.on('click', 'button', function (e, t) {
          if (t.hasAttribute('data-mode')) { s.mode = t.getAttribute('data-mode'); Router.muatUlang(); }
          else if (t.hasAttribute('data-csv')) U.unduhTeks(d.judul.replace(/\s+/g, '') + '_' + d.periode.replace(/\s+/g, '-') + '.csv', 'text/csv;charset=utf-8',
            U.csv([[d.judul + ' · ' + d.periode + ' · ' + d.lingkup], d.kolom.map(function (k) { return k.t; })].concat(d.baris).concat(d.total ? [d.total] : [])));
        });
        ctx.on('change', 'select', function (e, t) { var k = { rkBulan: 'bulan', rkTahun: 'tahun', rkRuangR: 'ruang' }[t.id]; if (!k) return; s[k] = k === 'ruang' ? t.value : +t.value; Router.muatUlang(); });
        klikCetak(ctx, 'rekap', payloadR);
      });
    }
  });
})(window);
