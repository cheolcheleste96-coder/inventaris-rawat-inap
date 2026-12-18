/* Jadwal kalibrasi dan pencatatan hasil kalibrasi (Admin) */
(function (W) {
  'use strict';
  var esc = U.esc, ik = W.ik, PER = 20;
  function st() { return HST.ambil('kal', { f: '', cari: '', hal: 1 }); }

  Router.daftar('kal', {
    judul: 'Kalibrasi',
    muat: function () { return [['kal.list', {}]]; },
    render: function (ctx) {
      var s = st(), admin = Sesi.admin();
      return Q('kal.list', {}).then(function (d) {
        if (ctx.basi()) return;
        var all = d.items, n = { lewat: 0, h7: 0, h30: 0, aman: 0 };
        all.forEach(function (b) { var x = b.sisa; if (x == null) return; if (x < 0) n.lewat++; else if (x <= 7) n.h7++; else if (x <= 30) n.h30++; else n.aman++; });
        var kp = function (i, c, cb, v, l, f) { return '<div class="kpi datar klik" data-f="' + f + '" style="--c:var(--' + c + ');--cb:var(--' + cb + ')"><span class="ki">' + ik(i) + '</span><div><div class="kv">' + v + '</div><div class="kl">' + l + '</div></div></div>'; };
        ctx.el.innerHTML = '<div class="ph"><div><h1>Jadwal Kalibrasi</h1><p>' + all.length + ' alat wajib kalibrasi. Pengingat otomatis H-30, H-7, H-0, dan setiap hari bila terlewat.</p></div></div>' +
          '<div class="kpis">' + kp('alert', 'er', 'erb', n.lewat, 'Terlewat', 'lewat') + kp('alarm', 'wa', 'wab', n.h7, 'Jatuh tempo ≤ 7 hari', 'h7') + kp('jam', 'pri', 'peach', n.h30, '8–30 hari lagi', 'h30') + kp('cekBulat', 'ok', 'okb', n.aman, 'Lebih dari 30 hari', 'aman') + '</div>' +
          '<div class="bar"><div class="pills">' + [['', 'Semua'], ['lewat', 'Terlewat'], ['h7', '≤ 7 hari'], ['h30', '≤ 30 hari'], ['aman', '> 30 hari']].map(function (p) { return '<button type="button" class="pill' + (s.f === p[0] ? ' on' : '') + '" data-st="' + p[0] + '">' + p[1] + '</button>'; }).join('') + '</div>' +
          '<div class="ctl"><label class="cari">' + ik('search') + '<input class="inp" id="kalCari" type="search" placeholder="Alat atau No. Seri…" value="' + esc(s.cari) + '"></label></div></div><section class="kartu" id="kalTabel"></section>';
        var gambar = function () {
          var q = s.cari.toLowerCase(), list = all.filter(function (b) {
            var x = b.sisa;
            if (s.f === 'lewat' && !(x < 0)) return false; if (s.f === 'h7' && !(x >= 0 && x <= 7)) return false;
            if (s.f === 'h30' && !(x >= 0 && x <= 30)) return false; if (s.f === 'aman' && !(x > 30)) return false;
            return !q || (b.nama + ' ' + b.noSeri + ' ' + b.lokasiNama).toLowerCase().indexOf(q) >= 0;
          });
          ctx.el.querySelector('#kalTabel').innerHTML = list.length ? '<div class="tw"><table class="t tumpuk"><thead><tr><th>Alat</th><th>Lokasi</th><th>Terakhir</th><th>Periode</th><th>Berikutnya</th><th>Sisa waktu</th><th class="ak"></th></tr></thead><tbody>' +
            UI.potong(list, s.hal, PER).map(function (b) {
              return '<tr class="klik" data-id="' + esc(b.id) + '"><td class="utama-sel">' + UI.nama(b.nama, b.noSeri + ' · ' + b.merk, 'alarm') + '</td><td data-l="Lokasi">' + esc(b.lokasiNama) + '</td>' +
                '<td data-l="Terakhir" class="nw">' + U.tgl(b.kalTerakhir) + '</td><td data-l="Periode">' + (b.periodeKal ? (b.periodeKal % 365 === 0 ? b.periodeKal / 365 + ' tahun' : b.periodeKal + ' hari') : '–') + '</td>' +
                '<td data-l="Berikutnya" class="nw">' + U.tgl(b.kalBerikut) + '</td><td data-l="Sisa">' + UI.bdSisa(b.sisa) + '</td>' +
                '<td class="ak">' + (admin ? '<button type="button" class="btn sm" data-catat="' + esc(b.id) + '">Catat</button>' : '') + '</td></tr>';
            }).join('') + '</tbody></table></div>' + UI.pager(list.length, s.hal, PER) : UI.kosong('alarm', all.length ? 'Tidak ada alat pada filter ini' : 'Belum ada alat wajib kalibrasi', all.length ? '' : (admin ? 'Aktifkan "Alat ini wajib dikalibrasi" pada formulir barang.' : ''));
        };
        gambar();
        ctx.on('input', '#kalCari', U.debounce(function (e, t) { s.cari = t.value; s.hal = 1; gambar(); }, 140));
        ctx.on('click', 'button, tr[data-id], .kpi[data-f]', function (e, t) {
          if (t.hasAttribute('data-st') || t.matches('.kpi')) { s.f = t.hasAttribute('data-st') ? t.getAttribute('data-st') : t.getAttribute('data-f'); s.hal = 1; ctx.el.querySelectorAll('[data-st]').forEach(function (p) { p.classList.toggle('on', p.getAttribute('data-st') === s.f); }); gambar(); }
          else if (t.hasAttribute('data-hal')) { s.hal = +t.getAttribute('data-hal'); gambar(); }
          else if (t.hasAttribute('data-catat')) { e.stopPropagation(); var id = t.getAttribute('data-catat'); Aksi.catatKal(all.filter(function (b) { return b.id === id; })[0]); }
          else if (t.matches('tr[data-id]')) Aksi.detailBarang(t.getAttribute('data-id'));
        });
      });
    }
  });

  Aksi.catatKal = function (b) {
    var d = UI.dialog({ judul: 'Catat kalibrasi', sub: esc(b.nama) + ' · ' + esc(b.noSeri), ukuran: 'kecil', tengah: true, tetap: true,
      isi: '<form id="fKal" class="fg">' + UI.f('tanggal', 'Tanggal kalibrasi', UI.inp('tanggal', U.iso(), { type: 'date', max: U.iso() }), { wajib: true }) +
        UI.f('hasil', 'Hasil', UI.seg('hasil', [['Laik', 'Laik pakai'], ['Tidak Laik', 'Tidak laik']], 'Laik'), { wajib: true }) +
        UI.f('pelaksana', 'Pelaksana', UI.inp('pelaksana', '', { maxlength: 150, placeholder: 'mis. BPFK / vendor' }), { penuh: true, wajib: true }) +
        UI.f('noSertifikat', 'No. sertifikat', UI.inp('noSertifikat', '', { maxlength: 100 }), { penuh: true, wajib: true }) +
        UI.f('berkas', 'Sertifikat (opsional)', UI.berkas('berkas', 'Pilih berkas sertifikat'), { penuh: true }) + '</form>' +
        '<p class="catatan">' + ik('info') + ' Jadwal berikutnya dihitung otomatis: tanggal kalibrasi + ' + (b.periodeKal || 365) + ' hari. Hasil "Tidak laik" mengubah keadaan alat menjadi Kurang baik.</p>',
      kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn pri" data-simpan>' + ik('cek') + ' Simpan</button>' });
    d.q('[data-simpan]').onclick = function (e) {
      var f = d.q('#fKal');
      UI.proses(e.currentTarget, function () {
        var v = UI.baca(f);
        return Aksi.unggah(v.berkas, 'sertifikat').then(function (u) {
          return Aksi.tulis('kal.catat', { barangId: b.id, tanggal: v.tanggal, hasil: v.hasil, pelaksana: v.pelaksana, noSertifikat: v.noSertifikat, fileId: u ? u.fileId : '' });
        }).then(function (r) { d.tutup(); UI.toast('Kalibrasi dicatat. Jadwal berikutnya ' + U.tgl(r.kalBerikut) + '.'); });
      }, f);
    };
  };
})(window);
