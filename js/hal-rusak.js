/* Laporan kerusakan, progres perbaikan (Admin), berita acara pengembalian alat ke manajemen */
(function (W) {
  'use strict';
  var esc = U.esc, ik = W.ik, PER = 20;
  var ALUR = { 'Dilaporkan': ['Sedang Diperbaiki', 'Selesai', 'Tidak Dapat Digunakan'], 'Sedang Diperbaiki': ['Selesai', 'Tidak Dapat Digunakan'], 'Tidak Dapat Digunakan': ['Sedang Diperbaiki'], 'Selesai': [] };
  function st() { return HST.ambil('rusak', { status: 'aktif', cari: '', ruang: '', hal: 1 }); }

  Router.daftar('rusak', {
    judul: 'Kerusakan',
    muat: function () { return [['rusak.list', {}]]; },
    render: function (ctx) {
      var s = st(), admin = Sesi.admin();
      return Q('rusak.list', {}).then(function (d) {
        if (ctx.basi()) return;
        var all = d.rusak, n = { Dilaporkan: 0, 'Sedang Diperbaiki': 0, ba: 0, Selesai: 0 };
        all.forEach(function (k) { if (n[k.status] != null) n[k.status]++; if (k.status === 'Tidak Dapat Digunakan' && !k.baId) n.ba++; });
        var kp = function (i, c, cb, v, l, f) { return '<div class="kpi datar klik" data-f="' + f + '" style="--c:var(--' + c + ');--cb:var(--' + cb + ')"><span class="ki">' + ik(i) + '</span><div><div class="kv">' + v + '</div><div class="kl">' + l + '</div></div></div>'; };
        ctx.el.innerHTML = '<div class="ph"><div><h1>Laporan Kerusakan</h1><p>Setiap laporan baru dikirim ke Admin (PJ Alat) lewat WhatsApp dan email. Progres perbaikan tampil di sini.</p></div><div class="aksi">' +
          (admin ? '<button type="button" class="btn" data-ba>' + ik('berkas') + ' Berita acara' + (n.ba ? ' (' + n.ba + ')' : '') + '</button>' : '') +
          '<button type="button" class="btn pri" data-lapor>' + ik('plus') + ' Lapor kerusakan</button></div></div>' +
          '<div class="kpis">' + kp('alert', 'er', 'erb', n.Dilaporkan, 'Dilaporkan', 'Dilaporkan') + kp('wrench', 'wa', 'wab', n['Sedang Diperbaiki'], 'Sedang diperbaiki', 'Sedang Diperbaiki') +
          kp('berkas', 'ne', 'neb', n.ba, 'Menunggu berita acara', 'ba') + kp('cekBulat', 'ok', 'okb', n.Selesai, 'Selesai diperbaiki', 'Selesai') + '</div>' +
          '<div class="bar"><div class="pills">' + [['aktif', 'Masih diproses'], ['Dilaporkan', 'Dilaporkan'], ['Sedang Diperbaiki', 'Diperbaiki'], ['ba', 'Menunggu BA'], ['Selesai', 'Selesai'], ['', 'Semua']].map(function (p) {
            return '<button type="button" class="pill' + (s.status === p[0] ? ' on' : '') + '" data-st="' + p[0] + '">' + p[1] + '</button>'; }).join('') + '</div>' +
          '<div class="ctl"><label class="cari">' + ik('search') + '<input class="inp" id="rkCari" type="search" placeholder="ID, alat, pelapor…" value="' + esc(s.cari) + '"></label>' +
          (admin ? '<select class="inp" id="rkRuang" aria-label="Ruangan">' + UI.opsi(UI.opsiRuang(true, 'Semua ruangan'), s.ruang) + '</select>' : '') + '</div></div><section class="kartu" id="rkTabel"></section>';
        var gambar = function () {
          var q = s.cari.toLowerCase(), list = all.filter(function (k) {
            if (s.status === 'aktif' && !(k.status === 'Dilaporkan' || k.status === 'Sedang Diperbaiki' || (k.status === 'Tidak Dapat Digunakan' && !k.baId))) return false;
            if (s.status === 'ba' && !(k.status === 'Tidak Dapat Digunakan' && !k.baId)) return false;
            if (s.status && s.status !== 'aktif' && s.status !== 'ba' && k.status !== s.status) return false;
            if (s.ruang && k.ruangId !== s.ruang) return false;
            return !q || (k.id + ' ' + k.nama + ' ' + k.noSeri + ' ' + k.pelapor + ' ' + k.deskripsi).toLowerCase().indexOf(q) >= 0;
          });
          ctx.el.querySelector('#rkTabel').innerHTML = list.length ? '<div class="tw"><table class="t tumpuk"><thead><tr><th>Alat</th><th>Tanggal</th><th>Ruangan</th><th>Pelapor</th><th>Uraian</th><th>Status</th><th class="ak"></th></tr></thead><tbody>' +
            UI.potong(list, s.hal, PER).map(function (k) {
              return '<tr class="klik" data-id="' + esc(k.id) + '"><td class="utama-sel">' + UI.nama(k.nama, k.id + ' · ' + k.noSeri, 'wrench') + '</td><td data-l="Tanggal" class="nw">' + U.tgl(k.tanggal) + '</td>' +
                '<td data-l="Ruangan">' + esc(k.ruangNama) + '</td><td data-l="Pelapor">' + esc(k.pelapor) + '</td><td data-l="Uraian" style="max-width:280px">' + esc(k.deskripsi.length > 90 ? k.deskripsi.slice(0, 90) + '…' : k.deskripsi) + '</td>' +
                '<td data-l="Status">' + UI.bdRusak(k.status) + (k.baId ? '<small class="sub">BA terbit</small>' : '') + '</td><td class="ak"><button type="button" class="ib kecil" data-detail="' + esc(k.id) + '" aria-label="Detail">' + ik('kanan') + '</button></td></tr>';
            }).join('') + '</tbody></table></div>' + UI.pager(list.length, s.hal, PER) : UI.kosong('cekBulat', 'Tidak ada laporan', s.status === 'aktif' ? 'Tidak ada kerusakan yang sedang diproses.' : '');
        };
        gambar();
        ctx.on('input', '#rkCari', U.debounce(function (e, t) { s.cari = t.value; s.hal = 1; gambar(); }, 140));
        ctx.on('change', '#rkRuang', function (e, t) { s.ruang = t.value; s.hal = 1; gambar(); });
        ctx.on('click', 'button, tr[data-id], .kpi[data-f]', function (e, t) {
          if (t.hasAttribute('data-st') || t.matches('.kpi')) { s.status = t.getAttribute('data-st') != null ? t.getAttribute('data-st') : t.getAttribute('data-f'); s.hal = 1; ctx.el.querySelectorAll('[data-st]').forEach(function (p) { p.classList.toggle('on', p.getAttribute('data-st') === s.status); }); gambar(); }
          else if (t.hasAttribute('data-hal')) { s.hal = +t.getAttribute('data-hal'); gambar(); }
          else if (t.hasAttribute('data-lapor')) Aksi.lapor();
          else if (t.hasAttribute('data-ba')) Aksi.beritaAcara(all, d.saranNoBA);
          else if (t.hasAttribute('data-detail')) Aksi.detailRusak(t.getAttribute('data-detail'));
          else if (t.matches('tr[data-id]')) Aksi.detailRusak(t.getAttribute('data-id'));
        });
      });
    },
    sesudah: function (ctx) { if (ctx.q.id) Aksi.detailRusak(ctx.q.id); }
  });

  Aksi.detailRusak = function (id) {
    var d = UI.dialog({ judul: 'Laporan kerusakan', sub: esc(id), isi: UI.rangkaTabel(5) });
    Q('rusak.detail', { id: id }).then(function (r) {
      if (d.tertutup) return;
      var k = r.laporan, admin = Sesi.admin(), lanjut = ALUR[k.status] || [];
      var tahap2 = k.status !== 'Dilaporkan', tahap3 = k.status === 'Selesai' || k.status === 'Tidak Dapat Digunakan', warna = k.status === 'Selesai' ? 'var(--ok)' : k.status === 'Tidak Dapat Digunakan' ? 'var(--er)' : 'var(--acc)';
      var dl = function (l, v) { return '<div><dt>' + esc(l) + '</dt><dd>' + (v || '–') + '</dd></div>'; };
      var h = '<div class="dkepala"><span class="pi">' + ik('wrench') + '</span><div><h3>' + esc(k.nama) + '</h3><span class="mu">' + esc(k.merk) + ' · ' + esc(k.noSeri) + '</span><div class="bds">' + UI.bdRusak(k.status) + '</div></div></div>' +
        '<div class="langkah" style="--c:' + warna + '"><i class="on"></i><i class="' + (tahap2 ? 'on' : '') + '"></i><i class="' + (tahap3 ? 'on' : '') + '"></i></div>' +
        '<div class="langkah-l"><span>Dilaporkan</span><span>Diperbaiki</span><span>' + (k.status === 'Tidak Dapat Digunakan' ? 'Tidak dapat digunakan' : 'Selesai') + '</span></div>' +
        '<dl class="dl">' + dl('Ruangan', esc(k.ruangNama)) + dl('Pelapor', esc(k.pelapor)) + dl('Tanggal lapor', U.tgl(k.tanggal)) + dl('Diperbarui', U.tgl(k.diperbarui)) +
        dl('No. Kode Barang', esc(k.noKode)) + dl('Tahun', esc(k.tahun)) + '</dl><h3 class="sek">Uraian kerusakan</h3><p style="margin:0;white-space:pre-wrap">' + esc(k.deskripsi) + '</p>' +
        (k.fotoId ? '<button type="button" class="btn sm" style="margin-top:10px" data-foto>' + ik('kamera') + ' Lihat foto</button>' : '');
      if (r.ba) h += '<div class="banner ne" style="margin-top:16px">' + ik('berkas') + '<span>Masuk berita acara <b>' + esc(r.ba.noSurat) + '</b> · ' + U.tgl(r.ba.tanggal) + '</span>' + (admin ? '<button type="button" class="btn sm" data-cetak-ba="' + esc(r.ba.id) + '">' + ik('print') + ' Cetak</button>' : '') + '</div>';
      h += '<h3 class="sek">Riwayat perbaikan</h3><ul class="tl">' + r.riwayat.map(function (x) {
        var c = { Dilaporkan: 'var(--er)', 'Sedang Diperbaiki': 'var(--wa)', Selesai: 'var(--ok)', 'Tidak Dapat Digunakan': 'var(--ne)' }[x.status];
        return '<li style="--c:' + (c || 'var(--ne)') + '"><span class="dt"></span><b>' + esc(x.status) + '</b><p>' + esc(x.catatan) + '</p><small>' + U.waktu(x.tanggal) + ' · ' + esc(x.oleh) + '</small></li>'; }).join('') + '</ul>';
      if (admin && lanjut.length && !k.baId) h += '<h3 class="sek">Perbarui progres</h3><form id="fProgres" class="fg">' +
        UI.f('status', 'Status baru', UI.sel('status', lanjut, lanjut[0]), { penuh: true, wajib: true }) +
        UI.f('catatan', 'Catatan progres', UI.ta('catatan', '', { rows: 3, maxlength: 500, placeholder: 'mis. Dikirim ke IPSRS, menunggu suku cadang' }), { penuh: true, wajib: true, bantu: 'Kepala Ruangan dan pelapor menerima notifikasi WhatsApp.' }) + '</form>';
      d.b.innerHTML = h;
      d.f.innerHTML = '<button type="button" class="btn" data-tutup>Tutup</button>' + (admin && lanjut.length && !k.baId ? '<button type="button" class="btn pri" data-progres>' + ik('cek') + ' Simpan progres</button>' : '');
      d.el.addEventListener('click', function (e) {
        var t = e.target.closest('button'); if (!t) return;
        if (t.hasAttribute('data-foto')) Aksi.lihatBerkas(k.fotoId, 'Foto kerusakan ' + k.id);
        else if (t.hasAttribute('data-cetak-ba')) UI.proses(t, function () { return Aksi.cetak('ba', { id: t.getAttribute('data-cetak-ba') }); });
        else if (t.hasAttribute('data-progres')) {
          var f = d.q('#fProgres');
          UI.proses(t, function () { var v = UI.baca(f); v.id = k.id; return Aksi.tulis('rusak.progres', v).then(function () { d.tutup(); UI.toast('Progres disimpan: ' + v.status); }); }, f);
        }
      });
    }, function (er) { d.b.innerHTML = UI.kosong('alert', 'Gagal memuat', esc(er.message)); });
  };

  Aksi.lapor = function (barangId, item) {
    var me = Sesi.me, admin = Sesi.admin();
    var d = UI.dialog({ judul: 'Lapor kerusakan', sub: 'Admin (PJ Alat) langsung menerima WhatsApp dan email.', ukuran: 'kecil', tengah: true, isi: UI.rangkaTabel(4), tetap: true });
    (item ? Promise.resolve({ items: [item] }) : Q('inv.list', {})).then(function (inv) {
      if (d.tertutup) return;
      var items = inv.items.filter(function (b) { return b.status !== 'Dikembalikan' && b.status !== 'Tidak Dapat Digunakan' && (admin || b.lokasiId === me.ruangId || item); });
      if (!items.length) { d.b.innerHTML = UI.kosong('box', 'Tidak ada alat di ruangan Anda', ''); return; }
      d.b.innerHTML = '<form id="fLapor" class="fg">' +
        UI.f('barangId', 'Alat yang rusak', UI.sel('barangId', Aksi.opsiBarang(items), barangId || items[0].id, item ? { disabled: true } : {}), { penuh: true, wajib: true }) +
        UI.f('deskripsi', 'Uraian kerusakan', UI.ta('deskripsi', '', { rows: 4, maxlength: 1000, placeholder: 'Jelaskan gejala, kapan terjadi, dan apakah alat masih bisa dipakai' }), { penuh: true, wajib: true, bantu: 'Minimal 10 karakter.' }) +
        UI.f('foto', 'Foto (opsional)', '<label class="unggah">' + ik('kamera') + '<span><b>Ambil atau pilih foto</b><br>Dikompres otomatis sebelum dikirim</span><span class="nama-berkas mu"></span><input type="file" name="foto" accept="image/*" capture="environment"></label>', { penuh: true }) + '</form>';
      d.f.innerHTML = '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn pri" data-kirim>' + ik('alert') + ' Kirim laporan</button>';
      d.q('[data-kirim]').onclick = function (e) {
        var f = d.q('#fLapor');
        UI.proses(e.currentTarget, function () {
          var v = UI.baca(f); if (item) v.barangId = barangId;
          if (v.deskripsi.length < 10) return Promise.reject(new ApiError('VALIDATION', 'Uraikan kerusakan minimal 10 karakter.', { deskripsi: 'Minimal 10 karakter.' }));
          return Aksi.unggah(v.foto, 'foto').then(function (u) {
            return Aksi.tulis('rusak.lapor', { barangId: v.barangId, deskripsi: v.deskripsi, fotoId: u ? u.fileId : '' });
          }).then(function (r) { d.tutup(); UI.toast('Laporan ' + r.id + ' terkirim. Admin sudah diberi tahu.'); });
        }, f);
      };
    }, function (er) { d.b.innerHTML = UI.kosong('alert', 'Gagal memuat', esc(er.message)); });
  };

  Aksi.beritaAcara = function (all, saranNo) {
    var calon = all.filter(function (k) { return k.status === 'Tidak Dapat Digunakan' && !k.baId; });
    var isi = calon.length ? '<form id="fBA"><div class="fg" style="margin-bottom:16px">' +
        UI.f('noSurat', 'Nomor berita acara', UI.inp('noSurat', saranNo, { maxlength: 120 }), { wajib: true }) +
        UI.f('tanggal', 'Tanggal', UI.inp('tanggal', U.iso(), { type: 'date', max: U.iso() }), { wajib: true }) + '</div>' +
        '<div class="kartu"><div class="tw"><table class="t tumpuk"><thead><tr><th class="cb"><input type="checkbox" data-semua checked aria-label="Pilih semua"></th><th>Alat</th><th>Ruangan</th><th>Hasil pemeriksaan</th></tr></thead><tbody>' +
        calon.map(function (k) { return '<tr><td class="cb"><input type="checkbox" name="pilih_' + esc(k.id) + '" checked aria-label="Pilih ' + esc(k.nama) + '"></td><td class="utama-sel">' + UI.nama(k.nama, k.id + ' · ' + k.noSeri, 'wrench') + '</td><td data-l="Ruangan">' + esc(k.ruangNama) + '</td>' +
          '<td data-l="Hasil"><input class="inp" name="hasil_' + esc(k.id) + '" maxlength="300" placeholder="mis. Tidak ekonomis diperbaiki"></td></tr>'; }).join('') +
        '</tbody></table></div></div><p class="catatan">Alat yang dipilih berstatus <b>Dikembalikan</b> ke manajemen dan keluar dari KIR ruangan.</p></form>'
      : UI.kosong('berkas', 'Tidak ada alat yang menunggu berita acara', 'Alat masuk daftar ini setelah progresnya ditetapkan "Tidak Dapat Digunakan".');
    var d = UI.dialog({ judul: 'Berita acara pengembalian alat', sub: 'Alat tidak dapat digunakan dikembalikan ke manajemen', ukuran: 'sedang', tetap: !!calon.length, isi: isi,
      kaki: '<button type="button" class="btn" data-tutup>Tutup</button>' + (calon.length ? '<button type="button" class="btn pri" data-terbit>' + ik('berkas') + ' Terbitkan</button>' : '') });
    if (!calon.length) return;
    var f = d.q('#fBA');
    f.addEventListener('change', function (e) { if (e.target.hasAttribute('data-semua')) f.querySelectorAll('[name^=pilih_]').forEach(function (c) { c.checked = e.target.checked; }); });
    d.q('[data-terbit]').onclick = function (e) {
      UI.proses(e.currentTarget, function () {
        var v = UI.baca(f), ids = calon.filter(function (k) { return v['pilih_' + k.id]; }).map(function (k) { return k.id; }), hasil = {};
        if (!ids.length) return Promise.reject(new ApiError('VALIDATION', 'Pilih minimal satu alat.'));
        ids.forEach(function (id) { hasil[id] = v['hasil_' + id] || ''; });
        return Aksi.tulis('ba.terbit', { noSurat: v.noSurat, tanggal: v.tanggal, ids: ids, hasil: hasil }).then(function (r) {
          d.tutup(); UI.toast('Berita acara ' + v.noSurat + ' terbit.');
          return UI.konfirmasi({ judul: 'Cetak berita acara sekarang?', pesan: 'PDF berisi QR verifikasi dan tempat tanda tangan.', ya: 'Cetak PDF' }).then(function (ya) { if (ya) return Aksi.cetak('ba', { id: r.id }).catch(function (er) { UI.toast(er.message, 'er'); }); });
        });
      }, f);
    };
  };
})(window);
