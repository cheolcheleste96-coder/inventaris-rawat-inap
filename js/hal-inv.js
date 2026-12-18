/* Inventory barang (kolom KIR), detail + riwayat, formulir tambah/ubah, surat manajemen */
(function (W) {
  'use strict';
  var esc = U.esc, ik = W.ik, PER = 20;
  var LABEL_KEADAAN = [['Baik', 'Baik (B)'], ['Kurang', 'Kurang baik (KB)'], ['Rusak', 'Rusak berat (RB)']];
  function st() { return HST.ambil('inv', { kat: '', cari: '', ruang: '', keadaan: '', status: '', urut: 'nama', arah: 'naik', hal: 1, pilih: {} }); }

  function saring(items) {
    var s = st(), q = s.cari.toLowerCase();
    return items.filter(function (b) {
      if (s.kat && b.kategori !== s.kat) return false;
      if (s.ruang && b.ruangId !== s.ruang && b.lokasiId !== s.ruang) return false;
      if (s.keadaan && b.keadaan !== s.keadaan) return false;
      if (s.status === 'semua') { } else if (s.status) { if (b.status !== s.status) return false; } else if (b.status === 'Dikembalikan') return false;
      if (s.label === 'belum' && b.labelCetak > 0) return false;
      if (q && (b.nama + ' ' + b.merk + ' ' + b.noSeri + ' ' + b.noKode + ' ' + b.id).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }

  function baris(b, s) {
    var lok = b.lokasiId !== b.ruangId ? '<small class="sub t-in">di ' + esc(UI.namaRuang(b.lokasiId)) + '</small>' : '';
    return '<tr class="klik' + (s.pilih[b.id] ? ' pilih' : '') + '" data-id="' + esc(b.id) + '">' +
      '<td class="cb"><input type="checkbox" data-pilih="' + esc(b.id) + '"' + (s.pilih[b.id] ? ' checked' : '') + ' aria-label="Pilih ' + esc(b.nama) + '"></td>' +
      '<td class="utama-sel">' + UI.nama(b.nama, (b.merk && b.merk !== '–' ? b.merk + ' · ' : '') + b.kategori, b.kategori === 'Medis' ? 'steth' : 'box') + '</td>' +
      '<td data-l="No. Seri / Kode" class="nw">' + esc(b.noSeri) + '<small class="sub">' + esc(b.noKode) + '</small></td>' +
      '<td data-l="Tahun">' + esc(b.tahun) + '</td><td data-l="Jumlah" class="num">' + b.jumlah + (b.pindahan ? '<small class="sub">+' + b.pindahan + ' pindahan</small>' : '') + '</td>' +
      '<td data-l="Harga" class="num">' + U.rp(b.harga) + '</td><td data-l="Keadaan">' + UI.bdKeadaan(b.keadaan) + '</td><td data-l="Status">' + UI.bdStatus(b.status) + '</td>' +
      '<td data-l="Ruangan" class="nw">' + esc(UI.namaRuang(b.ruangId)) + lok + '</td>' +
      (Sesi.admin() ? '<td class="ak ak3"><div class="ak-btn"><button type="button" class="ib kecil" data-ubah-brg="' + esc(b.id) + '" title="Ubah" aria-label="Ubah ' + esc(b.nama) + '">' + ik('pensil') + '</button>' +
        '<button type="button" class="ib kecil hapus" data-hapus-brg="' + esc(b.id) + '" title="Hapus" aria-label="Hapus ' + esc(b.nama) + '">' + ik('sampah') + '</button>' +
        '<button type="button" class="ib kecil" data-detail="' + esc(b.id) + '" title="Detail" aria-label="Detail ' + esc(b.nama) + '">' + ik('kanan') + '</button></div></td></tr>'
      : '<td class="ak"><button type="button" class="ib kecil" data-detail="' + esc(b.id) + '" aria-label="Detail ' + esc(b.nama) + '">' + ik('kanan') + '</button></td></tr>');
  }

  function isiTabel(el, items) {
    var s = st(), list = UI.urut(saring(items), s.urut, s.arah), n = Object.keys(s.pilih).length;
    var maks = Math.max(1, Math.ceil(list.length / PER)); if (s.hal > maks) s.hal = maks;
    var unit = list.reduce(function (a, b) { return a + b.jumlah; }, 0), nilai = list.reduce(function (a, b) { return a + b.harga * b.jumlah; }, 0);
    el.querySelector('#invRingkas').textContent = U.angka(list.length) + ' barang · ' + U.angka(unit) + ' unit · nilai ' + U.rpS(nilai);
    var h = (n ? '<div class="pilihbar">' + n + ' barang dipilih<span class="sp" style="flex:1"></span>' +
      (Sesi.admin() || Sesi.karu() ? '<button type="button" class="btn sm" data-label-pilih>' + ik('qr') + ' Cetak label</button>' : '') +
      '<button type="button" class="btn sm hantu" data-batal-pilih>Batal pilih</button></div>' : '');
    if (!list.length) h += UI.kosong('search', items.length ? 'Tidak ada barang yang cocok' : 'Belum ada barang', items.length ? 'Ubah kata kunci atau filter.' : (Sesi.admin() ? 'Tambahkan barang atau impor dari KIR lama di Pengaturan → Impor data.' : 'Barang ruangan Anda belum didaftarkan Admin.'),
      items.length ? '<button type="button" class="btn" data-reset>Hapus filter</button>' : (Sesi.admin() ? '<button type="button" class="btn pri" data-tambah>' + ik('plus') + ' Tambah barang</button>' : ''));
    else {
      var semua = UI.potong(list, s.hal, PER).every(function (b) { return s.pilih[b.id]; });
      h += '<div class="tw"><table class="t tumpuk' + (Sesi.admin() ? ' rapat' : '') + '"><thead><tr><th class="cb"><input type="checkbox" data-pilih-hal' + (semua ? ' checked' : '') + ' aria-label="Pilih semua di halaman ini"></th>' +
        UI.th('Barang', 'nama', s) + UI.th('No. Seri / Kode', 'noSeri', s) + UI.th('Tahun', 'tahun', s) + UI.th('Jumlah', 'jumlah', s, 'num') +
        UI.th('Harga', 'harga', s, 'num') + UI.th('Keadaan', 'keadaan', s) + UI.th('Status', 'status', s) + UI.th('Ruangan', 'ruangId', s) + '<th class="ak"></th></tr></thead><tbody>' +
        UI.potong(list, s.hal, PER).map(function (b) { return baris(b, s); }).join('') + '</tbody></table></div>' + UI.pager(list.length, s.hal, PER);
    }
    el.querySelector('#invTabel').innerHTML = h;
    return list;
  }

  function csv(list) {
    var rows = [['ID', 'Jenis/Nama Barang', 'Kategori', 'Merk/Model', 'No. Seri Pabrik', 'Ukuran', 'Bahan', 'Tahun', 'No. Kode Barang', 'Jumlah Register', 'Jumlah Pindahan', 'Harga Perolehan', 'Keadaan', 'Status', 'Ruangan', 'Lokasi', 'Wajib Kalibrasi', 'Kalibrasi Berikut', 'Keterangan']];
    list.forEach(function (b) { rows.push([b.id, b.nama, b.kategori, b.merk, b.noSeri, b.ukuran, b.bahan, b.tahun, b.noKode, b.jumlah, b.pindahan, b.harga, b.keadaan, b.status, UI.namaRuang(b.ruangId), UI.namaRuang(b.lokasiId), b.wajibKal ? 'ya' : 'tidak', b.kalBerikut, b.ket]); });
    U.unduhTeks('Inventaris_' + U.iso() + '.csv', 'text/csv;charset=utf-8', U.csv(rows));
  }

  Router.daftar('inv', {
    judul: 'Inventory Barang',
    muat: function () { return [['inv.list', {}]]; },
    render: function (ctx) {
      var s = st();
      if (!ctx.diam) {
        if (ctx.q.q != null) { s.cari = ctx.q.q; s.hal = 1; }
        if (ctx.q.kat != null) { s.kat = ctx.q.kat; s.hal = 1; }
        if (ctx.q.label) { s.label = 'belum'; s.hal = 1; }
      }
      Shell.tandaiSub();
      return Q('inv.list', {}).then(function (d) {
        if (ctx.basi()) return;
        var items = d.items, admin = Sesi.admin(), lihatRuang = admin || items.some(function (b) { return b.ruangId !== Sesi.me.ruangId; });
        var subJudul = s.kat === 'Medis' ? 'Medis' : s.kat === 'Non Medis' ? 'Non medis' : 'Semua barang';
        var h = '<div class="ph"><div><h1>Inventory Barang <span class="h1-sub">/ ' + subJudul + '</span></h1><p id="invRingkas"></p></div><div class="aksi">' +
          '<button type="button" class="btn" data-csv>' + ik('unduh') + ' Ekspor CSV</button>' +
          (admin || Sesi.karu() ? '<button type="button" class="btn" data-label-semua>' + ik('qr') + ' Cetak label</button>' : '') +
          (admin ? '<button type="button" class="btn pri" data-tambah>' + ik('plus') + ' Tambah barang</button>' : '') + '</div></div>';
        if (s.label === 'belum') h += '<div class="banner pe">' + ik('qr') + '<span>Menampilkan barang yang <b>belum pernah dicetak labelnya</b>.</span><button type="button" class="btn sm" data-semua-label>Tampilkan semua</button></div>';
        h += '<div class="bar"><div class="ctl"><label class="cari">' + ik('search') + '<input class="inp" id="invCari" type="search" placeholder="Nama, No. Seri, No. Kode…" value="' + esc(s.cari) + '" aria-label="Cari barang"></label>' +
          (lihatRuang ? '<select class="inp" id="invRuang" aria-label="Ruangan">' + UI.opsi(UI.opsiRuang(true, 'Semua ruangan'), s.ruang) + '</select>' : '') +
          '<select class="inp" id="invKeadaan" aria-label="Keadaan">' + UI.opsi([['', 'Semua keadaan']].concat(LABEL_KEADAAN), s.keadaan) + '</select>' +
          '<select class="inp" id="invStatus" aria-label="Status">' + UI.opsi([['', 'Masih di ruangan'], ['Aktif', 'Aktif'], ['Dipinjam', 'Dipinjam'], ['Dalam Perbaikan', 'Dalam perbaikan'], ['Tidak Dapat Digunakan', 'Tidak dapat digunakan'], ['Dikembalikan', 'Dikembalikan ke manajemen'], ['semua', 'Semua status']], s.status) + '</select></div></div>' +
          '<section class="kartu" id="invTabel"></section>';
        ctx.el.innerHTML = h;
        var list = isiTabel(ctx.el, items);
        var gambar = function () { list = isiTabel(ctx.el, items); };
        var cari = U.debounce(function (v) { s.cari = v; s.hal = 1; gambar(); }, 140);
        ctx.on('input', '#invCari', function (e, t) { cari(t.value); });
        var niat = {}, tunda, ambil = function (id) { if (niat[id]) return; niat[id] = 1; Data.prefetch([['inv.detail', { id: id }]], true); };
        ctx.on('mouseover', 'tr[data-id]', function (e, t) { clearTimeout(tunda); var id = t.getAttribute('data-id'); tunda = setTimeout(function () { ambil(id); }, 120); });   // kursor berhenti di baris
        ctx.on('touchstart', 'tr[data-id]', function (e, t) { ambil(t.getAttribute('data-id')); });
        ctx.on('change', 'select', function (e, t) { var k = { invRuang: 'ruang', invKeadaan: 'keadaan', invStatus: 'status' }[t.id]; if (!k) return; s[k] = t.value; s.hal = 1; gambar(); });
        ctx.on('click', 'button, tr[data-id], input[type=checkbox]', function (e, t) {
          if (t.matches('input[data-pilih]')) { e.stopPropagation(); var id = t.getAttribute('data-pilih'); if (t.checked) s.pilih[id] = 1; else delete s.pilih[id]; gambar(); return; }
          if (t.matches('input[data-pilih-hal]')) { UI.potong(list, s.hal, PER).forEach(function (b) { if (t.checked) s.pilih[b.id] = 1; else delete s.pilih[b.id]; }); gambar(); return; }
          if (t.matches('input')) return;
          if (t.hasAttribute('data-urut')) { var u = t.getAttribute('data-urut'); s.arah = s.urut === u && s.arah === 'naik' ? 'turun' : 'naik'; s.urut = u; gambar(); }
          else if (t.hasAttribute('data-hal')) { s.hal = +t.getAttribute('data-hal'); gambar(); ctx.el.querySelector('#invTabel').scrollIntoView({ block: 'start', behavior: 'smooth' }); }
          else if (t.hasAttribute('data-tambah')) Aksi.formBarang();
          else if (t.hasAttribute('data-csv')) csv(list);
          else if (t.hasAttribute('data-reset')) { s.kat = ''; s.cari = ''; s.ruang = ''; s.keadaan = ''; s.status = ''; s.label = ''; s.hal = 1; Router.muatUlang(); }
          else if (t.hasAttribute('data-semua-label')) { s.label = ''; location.hash = '#/inv'; }
          else if (t.hasAttribute('data-batal-pilih')) { s.pilih = {}; gambar(); }
          else if (t.hasAttribute('data-label-pilih')) Aksi.label(items.filter(function (b) { return s.pilih[b.id]; }));
          else if (t.hasAttribute('data-label-semua')) Aksi.label(list.filter(function (b) { return b.status !== 'Dikembalikan'; }));
          else if (t.hasAttribute('data-ubah-brg')) Aksi.formBarang(t.getAttribute('data-ubah-brg'));
          else if (t.hasAttribute('data-hapus-brg')) Aksi.hapusBarang(items.filter(function (b) { return b.id === t.getAttribute('data-hapus-brg'); })[0]);
          else if (t.hasAttribute('data-detail')) Aksi.detailBarang(t.getAttribute('data-detail'));
          else if (t.matches('tr[data-id]')) Aksi.detailBarang(t.getAttribute('data-id'));
        });
      });
    },
    sesudah: function (ctx) { if (ctx.q.id) Aksi.detailBarang(ctx.q.id); }
  });

  /* ---------- Detail barang ---------- */
  var WARNA_RIW = { mutasi: 'var(--in)', pinjam: 'var(--acc)', rusak: 'var(--er)', kal: 'var(--ok)' };
  Aksi.detailBarang = function (id) {
    var d = UI.dialog({ judul: 'Detail barang', sub: esc(id), isi: UI.rangkaTabel(5) });
    var daftar = Data.ada('inv.list', {}), awal = daftar && daftar.items.filter(function (b) { return b.id === id; })[0];
    if (awal && !Data.ada('inv.detail', { id: id })) gambarDetail(d, { item: awal, surat: null, riwayat: null, pinjamAktif: '', sementara: true });
    Q('inv.detail', { id: id }).then(function (r) { if (!d.tertutup) gambarDetail(d, r); }, function (er) { if (!d.tertutup) d.b.innerHTML = UI.kosong('alert', 'Gagal memuat', esc(er.message)); });
  };
  function gambarDetail(d, r) {
      var muatRiw = r.sementara;
      var b = r.item, admin = Sesi.admin(), lok = b.lokasiId !== b.ruangId;
      var dl = function (l, v) { return '<div><dt>' + esc(l) + '</dt><dd>' + (v === '' || v == null ? '–' : v) + '</dd></div>'; };
      var h = '<div class="dkepala"><span class="pi">' + ik(b.kategori === 'Medis' ? 'steth' : 'box') + '</span><div><h3>' + esc(b.nama) + '</h3><span class="mu">' + esc(b.merk) + ' · ' + esc(b.id) + '</span>' +
        '<div class="bds">' + UI.bdKeadaan(b.keadaan) + UI.bdStatus(b.status) + UI.bd(b.kategori, 'ne') + '</div></div>' +
        '<div class="qr-mini">' + QRGen.svg(U.urlAlat(b.id), { tenang: 2 }) + '<div>Label QR</div></div></div>';
      if (lok) h += '<div class="banner in">' + ik('swap') + '<span>Sedang dipinjam dan berada di <b>' + esc(UI.namaRuang(b.lokasiId)) + '</b>.</span></div>';
      h += '<dl class="dl">' + dl('No. Seri Pabrik', esc(b.noSeri)) + dl('No. Kode Barang', esc(b.noKode)) + dl('Ukuran', esc(b.ukuran)) + dl('Bahan', esc(b.bahan)) +
        dl('Tahun pembuatan/pembelian', esc(b.tahun)) + dl('Jumlah register', b.jumlah + ' unit') + dl('Jumlah pindahan', b.pindahan || '–') + dl('Harga perolehan', U.rp(b.harga)) +
        dl('Ruangan pemilik', esc(UI.namaRuang(b.ruangId))) + dl('Lokasi sekarang', esc(UI.namaRuang(b.lokasiId))) + dl('Penanggung jawab', esc(b.pj)) +
        dl('Label QR', b.labelCetak ? 'Dicetak ' + b.labelCetak + '× · terakhir ' + U.tgl(b.labelTerakhir) : '<span class="t-wa">Belum dicetak</span>') + '</dl>';
      if (b.ket) h += '<p class="catatan">' + esc(b.ket) + '</p>';
      if (b.wajibKal) h += '<h3 class="sek">Kalibrasi</h3><dl class="dl">' + dl('Terakhir', U.tgl(b.kalTerakhir)) + dl('Periode', b.periodeKal + ' hari') + dl('Berikutnya', U.tgl(b.kalBerikut)) +
        dl('Sisa waktu', b.kalBerikut ? UI.bdSisa(U.selisih(Sesi.boot.hariIni, b.kalBerikut)) : '–') + '</dl>';
      if (r.surat) h += '<h3 class="sek">Surat manajemen</h3><div class="kartu"><div class="kartu-b" style="display:flex;gap:12px;align-items:center"><span class="pi" style="width:40px;height:40px;border-radius:10px;background:var(--sf3);display:grid;place-items:center">' + ik('mail') + '</span>' +
        '<div style="flex:1"><b>' + esc(r.surat.noSurat) + '</b><span class="sub">' + U.tgl(r.surat.tanggal) + ' · ' + esc(r.surat.perihal) + '</span></div><button type="button" class="btn sm" data-berkas="' + esc(r.surat.fileId) + '">' + ik('mata') + ' Lihat</button></div></div>';
      h += '<h3 class="sek">Riwayat</h3>' + (muatRiw ? UI.rangkaTabel(3) : r.riwayat.length ? '<ul class="tl">' + r.riwayat.map(function (e) {
        return '<li style="--c:' + (WARNA_RIW[e.j] || 'var(--ne)') + '"><span class="dt"></span><b>' + esc(e.judul) + '</b><p>' + esc(e.isi) + '</p><small>' + U.waktu(e.t) + '</small></li>'; }).join('') + '</ul>' : '<p class="mu">Belum ada riwayat.</p>');
      d.b.innerHTML = h;
      if (muatRiw) { d.f.innerHTML = ''; return; }
      var aktif = b.status !== 'Dikembalikan' && b.status !== 'Tidak Dapat Digunakan';
      d.f.innerHTML = (aktif ? '<button type="button" class="btn dan kiri" data-lapor>' + ik('wrench') + ' Lapor rusak</button>' : '') +
        (r.pinjamAktif ? '<button type="button" class="btn" data-kembali>' + ik('swap') + ' Kembalikan</button>' : (aktif && b.status === 'Aktif' && b.keadaan !== 'Rusak' && (admin || b.ruangId === Sesi.me.ruangId) ? '<button type="button" class="btn" data-pinjam>' + ik('swap') + ' Pinjamkan</button>' : '')) +
        (admin || Sesi.karu() ? '<button type="button" class="btn" data-label>' + ik('qr') + ' Label</button>' : '') +
        (admin ? '<button type="button" class="btn pri" data-ubah>' + ik('pensil') + ' Ubah</button>' : '');
      d.el.onclick = function (e) {
        var t = e.target.closest('button'); if (!t) return;
        if (t.hasAttribute('data-berkas')) Aksi.lihatBerkas(t.getAttribute('data-berkas'), 'Surat ' + r.surat.noSurat);
        else if (t.hasAttribute('data-lapor')) { d.tutup(); Aksi.lapor(b.id); }
        else if (t.hasAttribute('data-pinjam')) { d.tutup(); Aksi.pinjam(b.id); }
        else if (t.hasAttribute('data-kembali')) { d.tutup(); Aksi.kembali(r.pinjamAktif, b); }
        else if (t.hasAttribute('data-label')) Aksi.label([b]);
        else if (t.hasAttribute('data-ubah')) { d.tutup(); Aksi.formBarang(b.id); }
        else if (t.hasAttribute('data-tutup')) d.tutup();
      };
  }

  /* ---------- Hapus barang (Admin): disembunyikan dari semua daftar, riwayat tetap tersimpan ---------- */
  Aksi.hapusBarang = function (b) {
    if (!b || !Aksi.backendBaru()) return;
    UI.konfirmasi({ judul: 'Hapus ' + b.nama + '?', bahaya: true, ya: 'Hapus barang',
      pesan: 'No. Seri <b>' + esc(b.noSeri) + '</b> · ' + esc(UI.namaRuang(b.ruangId)) + '.<br><br>Barang hilang dari Inventory, KIR, rekap, dashboard, dan catatan penggunaan. Riwayat pemakaian, peminjaman, kerusakan, dan kalibrasi yang lama tetap tersimpan. No. Seri ini dapat dipakai lagi.' })
      .then(function (ya) {
        if (!ya) return;
        return Aksi.tulis('inv.hapus', { id: b.id }).then(function () { delete st().pilih[b.id]; UI.toast(b.nama + ' dihapus dari inventaris.'); }, function (er) { UI.toast(Aksi.pesanGalat(er), 'er', 9000); });
      });
  };

  /* ---------- Formulir barang (Admin) ---------- */
  Aksi.formBarang = function (id) {
    var d = UI.dialog({ judul: id ? 'Ubah barang' : 'Tambah barang', sub: id ? esc(id) : 'Kolom mengikuti Kartu Inventaris Ruangan (KIR)', ukuran: 'sedang', isi: UI.rangkaTabel(8), tetap: true });
    Promise.all([id ? Q('inv.detail', { id: id }) : null, Q('surat.list', {})]).then(function (h) {
      if (d.tertutup) return;
      var b = h[0] ? h[0].item : { kategori: 'Medis', keadaan: 'Baik', tahun: new Date().getFullYear(), jumlah: 1, pindahan: 0, ruangId: (Sesi.boot.ruangan.filter(function (r) { return r.aktif; })[0] || {}).id, wajibKal: false, periodeKal: 365 };
      var surat = h[1].surat, opsiSurat = [['', '— Tanpa surat —']].concat(surat.map(function (s) { return [s.id, s.noSurat + ' · ' + s.perihal]; })).concat([['__baru', '+ Unggah surat baru…']]);
      var thn = new Date().getFullYear();
      d.b.innerHTML = '<form id="fBarang" class="fg" novalidate>' +
        '<div class="fs">Identitas barang</div>' +
        UI.f('nama', 'Jenis / Nama Barang', UI.inp('nama', b.nama, { maxlength: 150, placeholder: 'mis. Tensimeter digital' }), { penuh: true, wajib: true }) +
        UI.f('kategori', 'Kategori', UI.seg('kategori', [['Medis', 'Medis'], ['Non Medis', 'Non medis']], b.kategori), { wajib: true }) +
        UI.f('merk', 'Merk / Model', UI.inp('merk', b.merk === '–' ? '' : b.merk, { maxlength: 150 })) +
        UI.f('noSeri', 'No. Seri Pabrik', UI.inp('noSeri', b.noSeri, { maxlength: 80, autocomplete: 'off' }), { wajib: true }) +
        UI.f('noKode', 'No. Kode Barang', UI.inp('noKode', b.noKode, { maxlength: 80, autocomplete: 'off', placeholder: 'mis. 02.06.01.05.008' }), { wajib: true }) +
        UI.f('ukuran', 'Ukuran', UI.inp('ukuran', b.ukuran === '–' ? '' : b.ukuran, { maxlength: 80 })) +
        UI.f('bahan', 'Bahan', UI.inp('bahan', b.bahan === '–' ? '' : b.bahan, { maxlength: 80 })) +
        UI.f('tahun', 'Tahun pembuatan / pembelian', UI.inp('tahun', b.tahun, { type: 'number', inputmode: 'numeric', min: 1980, max: thn }), { wajib: true }) +
        UI.f('harga', 'Harga beli / perolehan (Rp per unit)', UI.inp('harga', b.harga, { type: 'number', inputmode: 'numeric', min: 0, step: 1 }), { wajib: true }) +
        UI.f('jumlah', 'Jumlah barang register', UI.inp('jumlah', b.jumlah, { type: 'number', inputmode: 'numeric', min: 1, step: 1 }), { wajib: true }) +
        UI.f('pindahan', 'Jumlah barang pindahan', UI.inp('pindahan', b.pindahan, { type: 'number', inputmode: 'numeric', min: 0, step: 1 })) +
        UI.f('keadaan', 'Keadaan barang', UI.seg('keadaan', LABEL_KEADAAN, b.keadaan), { penuh: true, wajib: true }) +
        '<div class="fs">Penempatan</div>' +
        UI.f('ruangId', 'Ruangan pemilik', UI.sel('ruangId', UI.opsiRuang(false), b.ruangId), { wajib: true, bantu: id ? 'Mengubah ruangan mencatat mutasi pindah keluar/masuk.' : '' }) +
        UI.f('pj', 'Penanggung jawab', UI.inp('pj', b.pj, { maxlength: 120, placeholder: 'Nama PJ di ruangan' })) +
        UI.f('ket', 'Keterangan', UI.ta('ket', b.ket, { maxlength: 500, rows: 2 }), { penuh: true }) +
        '<div class="fs">Surat manajemen</div>' +
        UI.f('suratId', 'Surat dari manajemen', UI.sel('suratId', opsiSurat, b.suratId || ''), { penuh: true, bantu: id ? '' : 'Untuk barang baru, unggah surat dari manajemen (pengadaan/hibah/mutasi).' }) +
        '<div class="fg penuh" id="suratBaru" hidden>' +
          UI.f('sNo', 'Nomor surat', UI.inp('sNo', '', { maxlength: 120 }), { wajib: true }) +
          UI.f('sTgl', 'Tanggal surat', UI.inp('sTgl', U.iso(), { type: 'date', max: U.iso() }), { wajib: true }) +
          UI.f('sPerihal', 'Perihal', UI.inp('sPerihal', '', { maxlength: 300 }), { penuh: true, wajib: true }) +
          UI.f('sBerkas', '', UI.berkas('sBerkas', 'Pilih berkas surat'), { penuh: true }) + '</div>' +
        '<div class="fs">Kalibrasi</div>' +
        UI.f('wajibKal', '', UI.sw('wajibKal', b.wajibKal, 'Alat ini wajib dikalibrasi berkala'), { penuh: true }) +
        UI.f('kalTerakhir', 'Tanggal kalibrasi terakhir', UI.inp('kalTerakhir', b.kalTerakhir, { type: 'date', max: U.iso() }), { sembunyi: !b.wajibKal, wajib: true }) +
        UI.f('periodeKal', 'Periode kalibrasi', UI.sel('periodeKal', [[90, 'Setiap 3 bulan'], [180, 'Setiap 6 bulan'], [365, 'Setiap 1 tahun'], [730, 'Setiap 2 tahun']], b.periodeKal || 365), { sembunyi: !b.wajibKal, wajib: true }) +
        '</form>';
      d.f.innerHTML = '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn pri" data-simpan>' + ik('cek') + ' Simpan barang</button>';
      var f = d.q('#fBarang');
      f.addEventListener('change', function (e) {
        if (e.target.name === 'suratId') d.q('#suratBaru').hidden = e.target.value !== '__baru';
        if (e.target.name === 'wajibKal') ['kalTerakhir', 'periodeKal'].forEach(function (k) { f.querySelector('[data-f=' + k + ']').hidden = !e.target.checked; });
      });
      d.q('[data-simpan]').onclick = function (e) {
        UI.proses(e.currentTarget, function () {
          var v = UI.baca(f), langkah = Promise.resolve(v.suratId);
          if (v.suratId === '__baru') {
            var fl = {}; if (!v.sNo) fl.sNo = 'Nomor surat wajib diisi.'; if (!v.sTgl) fl.sTgl = 'Tanggal wajib diisi.'; if (!v.sPerihal) fl.sPerihal = 'Perihal wajib diisi.'; if (!v.sBerkas) fl.sBerkas = 'Pilih berkas surat.';
            if (Object.keys(fl).length) return Promise.reject(new ApiError('VALIDATION', 'Lengkapi data surat manajemen.', fl));
            langkah = Aksi.unggah(v.sBerkas, 'surat').then(function (u) {
              return T('surat.simpan', { noSurat: v.sNo, tanggal: v.sTgl, perihal: v.sPerihal, fileId: u.fileId, fileNama: u.nama, mime: u.mime }).then(function (s) { return s.id; });
            });
          }
          return langkah.then(function (suratId) {
            var data = { nama: v.nama, kategori: v.kategori, merk: v.merk, noSeri: v.noSeri, noKode: v.noKode, ukuran: v.ukuran, bahan: v.bahan, tahun: v.tahun, harga: v.harga,
              jumlah: v.jumlah, pindahan: v.pindahan || 0, keadaan: v.keadaan, ruangId: v.ruangId, pj: v.pj, ket: v.ket, suratId: suratId || '', wajibKal: v.wajibKal, kalTerakhir: v.kalTerakhir, periodeKal: v.periodeKal };
            return Aksi.tulis('inv.simpan', { id: id || '', data: data }).then(function (r) {
              d.tutup(); UI.toast((id ? 'Perubahan disimpan · ' : 'Barang ditambahkan · ') + r.id);
            });
          });
        }, f);
      };
    }, function (er) { d.b.innerHTML = UI.kosong('alert', 'Gagal memuat', esc(er.message)); });
  };

  /* ---------- Surat manajemen ---------- */
  Router.daftar('surat', {
    judul: 'Surat Manajemen', peran: ['Admin', 'Kepala Ruangan'],
    muat: function () { return [['surat.list', {}]]; },
    render: function (ctx) {
      var s = HST.ambil('surat', { cari: '' });
      return Q('surat.list', {}).then(function (d) {
        if (ctx.basi()) return;
        var gambar = function () {
          var q = s.cari.toLowerCase(), list = d.surat.filter(function (x) { return !q || (x.noSurat + ' ' + x.perihal + ' ' + x.barang.map(function (b) { return b.nama; }).join(' ')).toLowerCase().indexOf(q) >= 0; });
          ctx.el.querySelector('#suratTabel').innerHTML = list.length ? '<div class="tw"><table class="t tumpuk"><thead><tr><th>Nomor surat</th><th>Tanggal</th><th>Perihal</th><th>Barang terkait</th><th class="ak"></th></tr></thead><tbody>' +
            list.map(function (x) {
              return '<tr><td class="utama-sel">' + UI.nama(x.noSurat, x.fileNama, 'mail') + '</td><td data-l="Tanggal" class="nw">' + U.tgl(x.tanggal) + '</td><td data-l="Perihal">' + esc(x.perihal) + '</td>' +
                '<td data-l="Barang">' + (x.barang.length ? x.barang.slice(0, 3).map(function (b) { return '<a href="#/inv?id=' + esc(b.id) + '" class="tautan" style="display:block">' + esc(b.nama) + ' <span class="mu">· ' + esc(b.noSeri) + '</span></a>'; }).join('') + (x.barang.length > 3 ? '<span class="mu">+' + (x.barang.length - 3) + ' lainnya</span>' : '') : '<span class="mu">Belum dikaitkan</span>') + '</td>' +
                '<td class="ak' + (Sesi.admin() ? ' ak3' : '') + '"><div class="ak-btn"><button type="button" class="btn sm" data-berkas="' + esc(x.fileId) + '" data-judul="' + esc(x.noSurat) + '">' + ik('mata') + ' Lihat</button>' +
                (Sesi.admin() ? '<button type="button" class="ib kecil" data-ubah-surat="' + esc(x.id) + '" title="Ubah" aria-label="Ubah surat ' + esc(x.noSurat) + '">' + ik('pensil') + '</button>' +
                  '<button type="button" class="ib kecil hapus" data-hapus-surat="' + esc(x.id) + '" title="Hapus" aria-label="Hapus surat ' + esc(x.noSurat) + '">' + ik('sampah') + '</button>' : '') + '</div></td></tr>';
            }).join('') + '</tbody></table></div>' : UI.kosong('mail', 'Belum ada surat', Sesi.admin() ? 'Unggah surat dari manajemen setiap ada barang baru.' : 'Surat untuk barang ruangan Anda akan tampil di sini.');
        };
        ctx.el.innerHTML = '<div class="ph"><div><h1>Surat Manajemen</h1><p>Surat dari manajemen untuk barang baru (pengadaan, hibah, mutasi). ' + d.surat.length + ' surat.</p></div><div class="aksi">' +
          (Sesi.admin() ? '<button type="button" class="btn pri" data-unggah>' + ik('unggah') + ' Unggah surat</button>' : '') + '</div></div>' +
          '<div class="bar"><div class="ctl"><label class="cari">' + ik('search') + '<input class="inp" id="suratCari" type="search" placeholder="Nomor, perihal, atau barang…" value="' + esc(s.cari) + '"></label></div></div><section class="kartu" id="suratTabel"></section>';
        gambar();
        ctx.on('input', '#suratCari', U.debounce(function (e, t) { s.cari = t.value; gambar(); }, 140));
        ctx.on('click', 'button', function (e, t) {
          if (t.hasAttribute('data-berkas')) Aksi.lihatBerkas(t.getAttribute('data-berkas'), 'Surat ' + t.getAttribute('data-judul'));
          else if (t.hasAttribute('data-unggah')) Aksi.formSurat();
          else if (t.hasAttribute('data-ubah-surat')) Aksi.formSurat(d.surat.filter(function (x) { return x.id === t.getAttribute('data-ubah-surat'); })[0]);
          else if (t.hasAttribute('data-hapus-surat')) Aksi.hapusSurat(d.surat.filter(function (x) { return x.id === t.getAttribute('data-hapus-surat'); })[0]);
        });
      });
    }
  });
  /* Unggah surat baru, atau ubah surat (x) — berkas hanya diganti bila dipilih berkas baru */
  Aksi.formSurat = function (x) {
    if (x && !Aksi.backendBaru()) return;
    var ubah = !!x; x = x || { noSurat: '', tanggal: U.iso(), perihal: '' };
    var d = UI.dialog({ judul: ubah ? 'Ubah surat manajemen' : 'Unggah surat manajemen', sub: ubah ? 'Berkas saat ini: ' + esc(x.fileNama || '–') : 'Surat dapat dikaitkan ke barang saat menambah atau mengubah barang.', ukuran: 'kecil', tengah: true,
      isi: '<form id="fSurat" class="fg">' + UI.f('noSurat', 'Nomor surat', UI.inp('noSurat', x.noSurat, { maxlength: 120 }), { penuh: true, wajib: true }) +
        UI.f('tanggal', 'Tanggal surat', UI.inp('tanggal', x.tanggal, { type: 'date', max: U.iso() }), { penuh: true, wajib: true }) +
        UI.f('perihal', 'Perihal', UI.inp('perihal', x.perihal, { maxlength: 300 }), { penuh: true, wajib: true }) +
        UI.f('fileId', ubah ? 'Ganti berkas (opsional)' : '', UI.berkas('berkas', ubah ? 'Pilih berkas pengganti' : 'Pilih berkas surat'), { penuh: true, bantu: ubah ? 'Kosongkan bila berkas tidak diganti. Berkas lama dipindah ke Sampah Google Drive.' : '' }) + '</form>',
      kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn pri" data-simpan>' + ik(ubah ? 'cek' : 'unggah') + (ubah ? ' Simpan' : ' Unggah') + '</button>' });
    d.q('[data-simpan]').onclick = function (e) {
      var f = d.q('#fSurat');
      UI.proses(e.currentTarget, function () {
        var v = UI.baca(f);
        if (!v.berkas && !ubah) return Promise.reject(new ApiError('VALIDATION', 'Pilih berkas surat.', { fileId: 'Pilih berkas PDF atau foto surat.' }));
        return Aksi.unggah(v.berkas, 'surat').then(function (u) {
          var p = { noSurat: v.noSurat, tanggal: v.tanggal, perihal: v.perihal };
          if (ubah) p.id = x.id;
          if (u) { p.fileId = u.fileId; p.fileNama = u.nama; p.mime = u.mime; }
          return Aksi.tulis('surat.simpan', p);
        }).then(function () { d.tutup(); UI.toast(ubah ? 'Perubahan surat disimpan.' : 'Surat tersimpan.'); });
      }, f);
    };
  };
  Aksi.hapusSurat = function (x) {
    if (!x || !Aksi.backendBaru()) return;
    var n = x.barang.length;
    UI.konfirmasi({ judul: 'Hapus surat ' + x.noSurat + '?', bahaya: true, ya: 'Hapus surat',
      pesan: esc(x.perihal) + ' · ' + U.tgl(x.tanggal) + '.<br><br>' + (n ? '<b>' + n + ' barang</b> yang memakai surat ini akan dilepas dari surat (barangnya tidak terhapus). ' : '') + 'Berkas surat dipindah ke Sampah Google Drive dan masih dapat dipulihkan dari sana selama 30 hari.' })
      .then(function (ya) {
        if (!ya) return;
        return Aksi.tulis('surat.hapus', { id: x.id }).then(function () { UI.toast('Surat ' + x.noSurat + ' dihapus.'); }, function (er) { UI.toast(Aksi.pesanGalat(er), 'er', 9000); });
      });
  };
})(window);
