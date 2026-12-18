/* Dashboard: KPI, kondisi barang, kalibrasi terdekat, kerusakan terbaru, peminjaman berjalan */
(function (W) {
  'use strict';
  var esc = U.esc, ik = W.ik;
  function st() { return HST.ambil('dash', { ruang: '' }); }

  function kpi(o) {
    return '<div class="kpi' + (o.ke ? ' klik' : '') + '"' + (o.ke ? ' data-ke="' + o.ke + '" role="link" tabindex="0"' : '') + ' style="--c:var(--' + o.c + ');--cb:var(--' + o.cb + ')">' +
      '<div class="atas"><span class="ki">' + ik(o.i) + '</span>' + (o.tren || '') + '</div><div class="kv">' + o.v + '</div><div><div class="kl">' + esc(o.l) + '</div>' + (o.s ? '<div class="ks">' + o.s + '</div>' : '') + '</div></div>';
  }

  function batang(bar) {
    if (!bar.length) return UI.kosong('chart', 'Belum ada barang', 'Tambahkan barang di menu Inventory.');
    return '<div class="batang">' + bar.map(function (b) {
      var t = b.total || 1, p = function (n) { return (n / t * 100).toFixed(1) + '%'; };
      return '<div><div class="bh"><b>' + esc(b.nama) + '</b><span class="mu">' + U.angka(b.total) + ' unit · ' + (b.total ? Math.round(b.baik / b.total * 100) : 0) + '% baik</span></div>' +
        '<div class="bt" role="img" aria-label="' + esc(b.nama) + ': baik ' + b.baik + ', kurang ' + b.kurang + ', rusak ' + b.rusak + '">' +
        '<i style="width:' + p(b.baik) + ';background:var(--okf)"></i><i style="width:' + p(b.kurang) + ';background:var(--waf)"></i><i style="width:' + p(b.rusak) + ';background:var(--erf)"></i></div></div>';
    }).join('') + '</div>';
  }

  function gambar(d) {
    var k = d.kpi, admin = Sesi.admin(), karu = Sesi.karu(), jam = U.jamMenit();
    var h = '<div class="ph"><div><h1>Dashboard</h1><p>' + esc(d.filterNama) + ' · diperbarui ' + jam + ' WIB</p></div><div class="aksi">';
    if (admin) h += '<select class="inp" id="dashRuang" aria-label="Filter ruangan" style="width:auto;min-width:200px">' + UI.opsi(UI.opsiRuang(false, 'Seluruh ruangan'), st().ruang) + '</select>';
    if (admin || karu) h += '<a class="btn" href="#/kir">' + ik('print') + ' Cetak KIR</a>';
    if (admin) h += '<button type="button" class="btn pri" data-tambah>' + ik('plus') + ' Tambah barang</button>';
    else h += '<button type="button" class="btn pri" data-pindai>' + ik('qr') + ' Pindai QR</button>';
    h += '</div></div>';

    h += '<div class="kpis k5">' +
      kpi({ i: 'box', c: 'pri', cb: 'peach', v: U.angka(k.jumlah), l: 'Jumlah barang (unit)', s: k.persenBaik + '% dalam keadaan baik', ke: '#/inv', tren: k.masukBaru ? '<span class="tren ok">+' + k.masukBaru + ' masuk 30 hari</span>' : '' }) +
      kpi({ i: 'steth', c: 'in', cb: 'inb', v: U.angka(k.medis), l: 'Barang medis', ke: '#/inv?kat=Medis' }) +
      kpi({ i: 'bed', c: 'ne', cb: 'neb', v: U.angka(k.nonMedis), l: 'Barang non medis', ke: '#/inv?kat=Non%20Medis' }) +
      kpi({ i: 'alert', c: 'er', cb: 'erb', v: U.angka(k.rusak), l: 'Unit rusak', ke: '#/rusak', tren: '<span class="tren ' + (k.rusakAktif ? 'er' : 'ok') + '">' + k.rusakAktif + ' laporan aktif</span>' }) +
      kpi({ i: 'alarm', c: 'wa', cb: 'wab', v: U.angka(k.kal), l: 'Kalibrasi ≤ 30 hari', ke: '#/kal', tren: k.kalLewat ? '<span class="tren er">' + k.kalLewat + ' terlewat</span>' : '<span class="tren ok">Tidak ada terlewat</span>' }) +
      '</div>';

    h += '<div class="dua"><section class="kartu"><div class="kartu-h"><div><h3>Kondisi barang ' + (d.filter ? 'per kategori' : 'per ruangan') + '</h3><p>Jumlah unit menurut keadaan (B / KB / RB)</p></div><a class="btn sm" href="#/inv">Lihat inventory</a></div>' +
      '<div class="kartu-b">' + batang(d.bar) +
      '<div class="legenda" style="margin-top:14px"><span style="--c:var(--okf)">Baik</span><span style="--c:var(--waf)">Kurang baik</span><span style="--c:var(--erf)">Rusak</span></div>' +
      '<div class="mini"><div><small>Sedang dipinjam</small><b>' + k.dipinjam + '</b></div><div><small>Dalam perbaikan</small><b>' + k.perbaikan + '</b></div>' +
      '<div><small>Menunggu berita acara</small><b>' + k.menungguBA + '</b></div><div><small>Belum berlabel QR</small><b>' + k.belumLabel + '</b></div></div></div></section>';

    h += '<section class="kartu"><div class="kartu-h"><div><h3>Kalibrasi terdekat</h3><p>Jatuh tempo ≤ 30 hari dan terlewat</p></div><a class="btn sm" href="#/kal">Semua jadwal</a></div>' +
      (d.kalibrasi.length ? '<div class="tw"><table class="t tumpuk"><thead><tr><th>Alat</th><th>Ruangan</th><th>Jatuh tempo</th><th>Sisa</th></tr></thead><tbody>' +
        d.kalibrasi.map(function (x) { return '<tr class="klik" data-barang="' + esc(x.id) + '"><td class="utama-sel">' + UI.nama(x.nama, x.noSeri, 'alarm') + '</td><td data-l="Ruangan">' + esc(x.ruangNama) + '</td><td data-l="Jatuh tempo" class="nw">' + U.tgl(x.kalBerikut) + '</td><td data-l="Sisa">' + UI.bdSisa(x.sisa) + '</td></tr>'; }).join('') +
        '</tbody></table></div>' : UI.kosong('cekBulat', 'Semua kalibrasi aman', 'Tidak ada alat yang jatuh tempo dalam 30 hari.')) + '</section></div>';

    h += '<div class="dua"><section class="kartu"><div class="kartu-h"><div><h3>Laporan kerusakan terbaru</h3><p>Progres perbaikan dari PJ Alat</p></div><a class="btn sm" href="#/rusak">Semua laporan</a></div>' +
      (d.rusakTerbaru.length ? '<div class="tw"><table class="t tumpuk"><thead><tr><th>Alat</th><th>Ruangan</th><th>Status</th><th>Diperbarui</th></tr></thead><tbody>' +
        d.rusakTerbaru.map(function (x) { return '<tr class="klik" data-rusak="' + esc(x.id) + '"><td class="utama-sel">' + UI.nama(x.nama, x.id + ' · ' + x.noSeri, 'wrench') + '</td><td data-l="Ruangan">' + esc(x.ruangNama) + '</td><td data-l="Status">' + UI.bdRusak(x.status) + '</td><td data-l="Diperbarui" class="nw">' + U.tgl(x.diperbarui) + '</td></tr>'; }).join('') +
        '</tbody></table></div>' : UI.kosong('cekBulat', 'Tidak ada laporan kerusakan', '')) + '</section>';

    h += '<section class="kartu"><div class="kartu-h"><div><h3>Peminjaman berjalan</h3><p>Alat yang belum kembali ke ruangan pemilik</p></div><a class="btn sm" href="#/pinjam">Peminjaman</a></div>' +
      (d.pinjam.length ? '<div class="tw"><table class="t tumpuk"><thead><tr><th>Alat</th><th>Dari → Ke</th><th>Rencana kembali</th><th>Status</th></tr></thead><tbody>' +
        d.pinjam.slice(0, 6).map(function (x) { return '<tr class="klik" data-pinjam="' + esc(x.id) + '"><td class="utama-sel">' + UI.nama(x.nama, x.noSeri, 'swap') + '</td><td data-l="Dari → Ke">' + esc(x.dariNama) + ' → ' + esc(x.keNama) + '</td><td data-l="Rencana" class="nw">' + U.tgl(x.rencana) + '</td><td data-l="Status">' + UI.bdPinjam(x.status) + '</td></tr>'; }).join('') +
        '</tbody></table></div>' : UI.kosong('swap', 'Tidak ada peminjaman berjalan', '')) + '</section></div>';
    return h;
  }

  Router.daftar('dash', {
    judul: 'Dashboard',
    muat: function () { return [['dash.data', { ruangId: Sesi.admin() ? st().ruang : '' }]]; },
    render: function (ctx) {
      var m = this.muat()[0];
      return Q(m[0], m[1]).then(function (d) {
        if (ctx.basi()) return;
        ctx.el.innerHTML = gambar(d);
        ctx.on('change', '#dashRuang', function (e, t) { st().ruang = t.value; Router.muatUlang(); });
        ctx.on('click', '[data-ke], [data-barang], [data-rusak], [data-pinjam], [data-tambah]', function (e, t) {
          if (t.hasAttribute('data-ke')) location.hash = t.getAttribute('data-ke');
          else if (t.hasAttribute('data-barang')) Aksi.detailBarang(t.getAttribute('data-barang'));
          else if (t.hasAttribute('data-rusak')) Aksi.detailRusak(t.getAttribute('data-rusak'));
          else if (t.hasAttribute('data-pinjam')) location.hash = '#/pinjam?id=' + t.getAttribute('data-pinjam');
          else if (t.hasAttribute('data-tambah')) Aksi.formBarang();
        });
        ctx.on('keydown', '[data-ke]', function (e, t) { if (e.key === 'Enter') location.hash = t.getAttribute('data-ke'); });
      });
    }
  });
})(window);
