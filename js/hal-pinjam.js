/* Peminjaman alat antarruangan (tanpa persetujuan) dan pengembalian */
(function (W) {
  'use strict';
  var esc = U.esc, ik = W.ik, PER = 20;
  function st() { return HST.ambil('pinjam', { status: 'aktif', cari: '', hal: 1 }); }

  Router.daftar('pinjam', {
    judul: 'Peminjaman',
    muat: function () { return [['pinjam.list', {}]]; },
    render: function (ctx) {
      var s = st();
      return Q('pinjam.list', {}).then(function (d) {
        if (ctx.basi()) return;
        var all = d.pinjam, bln = U.periode();
        var n = { aktif: 0, Terlambat: 0, kembali: 0 };
        all.forEach(function (x) { if (x.status !== 'Dikembalikan') n.aktif++; if (x.status === 'Terlambat') n.Terlambat++; if (x.status === 'Dikembalikan' && String(x.tglKembali).slice(0, 7) === bln) n.kembali++; });
        var kp = function (i, c, cb, v, l) { return '<div class="kpi datar" style="--c:var(--' + c + ');--cb:var(--' + cb + ')"><span class="ki">' + ik(i) + '</span><div><div class="kv">' + v + '</div><div class="kl">' + l + '</div></div></div>'; };
        ctx.el.innerHTML = '<div class="ph"><div><h1>Peminjaman Alat</h1><p>Pinjam antarruangan tanpa persetujuan Kepala Ruangan. Pengembalian dicatat oleh ruangan pemilik atau peminjam.</p></div>' +
          '<div class="aksi"><button type="button" class="btn" data-pindai>' + ik('qr') + ' Pinjam lewat QR</button><button type="button" class="btn pri" data-baru>' + ik('plus') + ' Pinjamkan alat</button></div></div>' +
          '<div class="kpis">' + kp('swap', 'in', 'inb', n.aktif, 'Sedang dipinjam') + kp('alarm', 'er', 'erb', n.Terlambat, 'Terlambat kembali') + kp('cekBulat', 'ok', 'okb', n.kembali, 'Dikembalikan bulan ini') + '</div>' +
          '<div class="bar"><div class="pills">' + [['aktif', 'Belum kembali'], ['Terlambat', 'Terlambat'], ['Dikembalikan', 'Dikembalikan'], ['', 'Semua']].map(function (p) { return '<button type="button" class="pill' + (s.status === p[0] ? ' on' : '') + '" data-st="' + p[0] + '">' + p[1] + '</button>'; }).join('') + '</div>' +
          '<div class="ctl"><label class="cari">' + ik('search') + '<input class="inp" id="pjCari" type="search" placeholder="Alat, ruangan, peminjam…" value="' + esc(s.cari) + '"></label></div></div><section class="kartu" id="pjTabel"></section>';
        var gambar = function () {
          var q = s.cari.toLowerCase(), list = all.filter(function (x) {
            if (s.status === 'aktif' && x.status === 'Dikembalikan') return false;
            if (s.status && s.status !== 'aktif' && x.status !== s.status) return false;
            return !q || (x.id + ' ' + x.nama + ' ' + x.noSeri + ' ' + x.dariNama + ' ' + x.keNama + ' ' + x.peminjam).toLowerCase().indexOf(q) >= 0;
          });
          ctx.el.querySelector('#pjTabel').innerHTML = list.length ? '<div class="tw"><table class="t tumpuk"><thead><tr><th>Alat</th><th>Dari → Ke</th><th>Peminjam</th><th>Tgl pinjam</th><th>Rencana kembali</th><th>Status</th><th class="ak"></th></tr></thead><tbody>' +
            UI.potong(list, s.hal, PER).map(function (x) {
              return '<tr' + (ctx.q.id === x.id ? ' class="pilih"' : '') + '><td class="utama-sel">' + UI.nama(x.nama, x.id + ' · ' + x.noSeri, 'swap') + '</td><td data-l="Dari → Ke">' + esc(x.dariNama) + ' → <b>' + esc(x.keNama) + '</b></td>' +
                '<td data-l="Peminjam">' + esc(x.peminjam) + (x.catatan ? '<small class="sub">' + esc(x.catatan) + '</small>' : '') + '</td><td data-l="Tgl pinjam" class="nw">' + U.tgl(x.tglPinjam) + '</td>' +
                '<td data-l="Rencana kembali" class="nw">' + U.tgl(x.rencana) + (x.tglKembali ? '<small class="sub">kembali ' + U.tgl(x.tglKembali) + ' · ' + esc(x.kondisi) + '</small>' : '') + '</td><td data-l="Status">' + UI.bdPinjam(x.status) + '</td>' +
                '<td class="ak">' + (x.status !== 'Dikembalikan' ? '<button type="button" class="btn sm" data-kembali="' + esc(x.id) + '">Kembalikan</button>' : '') + '</td></tr>';
            }).join('') + '</tbody></table></div>' + UI.pager(list.length, s.hal, PER) : UI.kosong('swap', 'Tidak ada data peminjaman', s.status === 'aktif' ? 'Semua alat sudah berada di ruangan pemiliknya.' : '');
        };
        gambar();
        ctx.on('input', '#pjCari', U.debounce(function (e, t) { s.cari = t.value; s.hal = 1; gambar(); }, 140));
        ctx.on('click', 'button', function (e, t) {
          if (t.hasAttribute('data-st')) { s.status = t.getAttribute('data-st'); s.hal = 1; ctx.el.querySelectorAll('[data-st]').forEach(function (p) { p.classList.toggle('on', p === t); }); gambar(); }
          else if (t.hasAttribute('data-hal')) { s.hal = +t.getAttribute('data-hal'); gambar(); }
          else if (t.hasAttribute('data-baru')) Aksi.pinjam();
          else if (t.hasAttribute('data-kembali')) { var id = t.getAttribute('data-kembali'); Aksi.kembali(id, all.filter(function (x) { return x.id === id; })[0]); }
        });
      });
    }
  });

  /* Formulir pinjamkan. ke: ruangan tujuan bawaan (mis. hasil pindai "pinjam ke ruangan saya") */
  Aksi.pinjam = function (barangId, ke, item) {
    var me = Sesi.me, admin = Sesi.admin();
    var d = UI.dialog({ judul: ke ? 'Pinjam ke ruangan saya' : 'Pinjamkan alat', sub: 'Tanpa persetujuan. Notifikasi dikirim ke ruangan pemilik dan peminjam.', ukuran: 'kecil', tengah: true, isi: UI.rangkaTabel(5), tetap: true });
    (item ? Promise.resolve({ items: [item] }) : Q('inv.list', {})).then(function (inv) {
      if (d.tertutup) return;
      var items = inv.items.filter(function (b) { return b.status === 'Aktif' && b.keadaan !== 'Rusak' && b.lokasiId === b.ruangId && (admin || ke || b.ruangId === me.ruangId); });
      if (!items.length) { d.b.innerHTML = UI.kosong('swap', 'Tidak ada alat yang dapat dipinjamkan', 'Alat harus berstatus Aktif, tidak rusak, dan berada di ruangan pemiliknya.'); return; }
      var pilih = barangId || items[0].id, b0 = items.filter(function (b) { return b.id === pilih; })[0] || items[0];
      var opsiKe = function (pemilik) { return UI.opsiRuang(false).filter(function (r) { return r[0] !== pemilik; }); };
      d.b.innerHTML = '<form id="fPinjam" class="fg">' +
        UI.f('barangId', 'Alat', UI.sel('barangId', Aksi.opsiBarang(items), b0.id, ke ? { disabled: true } : {}), { penuh: true, wajib: true }) +
        UI.f('ke', 'Dipinjam oleh ruangan', UI.sel('ke', opsiKe(b0.ruangId), ke || '', ke ? { disabled: true } : {}), { penuh: true, wajib: true }) +
        UI.f('peminjam', 'Nama peminjam', UI.inp('peminjam', ke ? me.nama : '', { maxlength: 120, placeholder: 'Perawat yang mengambil alat', autocomplete: 'name' }), { penuh: true, wajib: true }) +
        UI.f('tglPinjam', 'Tanggal pinjam', UI.inp('tglPinjam', U.iso(), { type: 'date', max: U.iso() }), { wajib: true }) +
        UI.f('rencana', 'Rencana kembali', UI.inp('rencana', U.iso(new Date(Date.now() + 3 * 864e5)), { type: 'date', min: U.iso() }), { wajib: true }) +
        UI.f('catatan', 'Catatan', UI.inp('catatan', '', { maxlength: 300, placeholder: 'mis. untuk pasien bed 4' }), { penuh: true }) + '</form>';
      d.f.innerHTML = '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn pri" data-simpan>' + ik('swap') + ' Catat peminjaman</button>';
      var f = d.q('#fPinjam');
      f.addEventListener('change', function (e) {
        if (e.target.name !== 'barangId') return;
        var b = items.filter(function (x) { return x.id === e.target.value; })[0]; if (b) f.querySelector('[name=ke]').innerHTML = UI.opsi(opsiKe(b.ruangId));
      });
      d.q('[data-simpan]').onclick = function (e) {
        UI.proses(e.currentTarget, function () {
          var v = UI.baca(f); if (ke) { v.barangId = b0.id; v.ke = ke; }
          return Aksi.tulis('pinjam.simpan', v).then(function (r) { d.tutup(); UI.toast('Peminjaman dicatat · ' + r.id); });
        }, f);
      };
    }, function (er) { d.b.innerHTML = UI.kosong('alert', 'Gagal memuat', esc(er.message)); });
  };

  Aksi.kembali = function (id, x) {
    var d = UI.dialog({ judul: 'Kembalikan alat', sub: x ? esc(x.nama) + ' · ' + esc(x.noSeri || '') : esc(id), ukuran: 'kecil', tengah: true, tetap: true,
      isi: '<form id="fKembali" class="fg">' + UI.f('tglKembali', 'Tanggal kembali', UI.inp('tglKembali', U.iso(), { type: 'date', max: U.iso() }), { penuh: true, wajib: true }) +
        UI.f('kondisi', 'Kondisi saat kembali', UI.seg('kondisi', [['Baik', 'Baik'], ['Kurang', 'Kurang baik'], ['Rusak', 'Rusak']], 'Baik'), { penuh: true, wajib: true }) +
        '<div class="banner er penuh" id="infoRusak" hidden>' + ik('alert') + '<span>Laporan kerusakan akan dibuat otomatis dan Admin (PJ Alat) mendapat notifikasi.</span></div>' +
        UI.f('catatan', 'Catatan', UI.ta('catatan', '', { maxlength: 300, rows: 2, placeholder: 'Kondisi atau kelengkapan alat' }), { penuh: true }) + '</form>',
      kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn pri" data-simpan>' + ik('cek') + ' Catat pengembalian</button>' });
    var f = d.q('#fKembali');
    f.addEventListener('change', function (e) { if (e.target.name === 'kondisi') d.q('#infoRusak').hidden = e.target.value !== 'Rusak'; });
    d.q('[data-simpan]').onclick = function (e) {
      UI.proses(e.currentTarget, function () {
        var v = UI.baca(f); v.id = id;
        return Aksi.tulis('pinjam.kembali', v).then(function (r) { d.tutup(); UI.toast(r.kerusakanId ? 'Pengembalian dicatat. Laporan kerusakan ' + r.kerusakanId + ' dibuat.' : 'Pengembalian dicatat.'); });
      }, f);
    };
  };
})(window);
