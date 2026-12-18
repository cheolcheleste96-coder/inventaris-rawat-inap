/* =====================================================================
 * aksi.js — Aksi bersama lintas halaman: tulis + segarkan (1 panggilan),
 *           cetak dokumen, berkas Drive, profil & password, keluar
 * ===================================================================== */
(function (W) {
  'use strict';
  var esc = U.esc, ik = W.ik;
  var Aksi = W.Aksi = W.Aksi || {};

  /* Tulis lalu ambil boot + data halaman aktif DALAM eksekusi yang sama (_sesudah). Layar terbarui tanpa panggilan kedua. */
  Aksi.tulis = function (a, p, o) {
    o = o || {};
    var k = Router.kini, seg = (!o.tanpaMuatUlang && k && k.def.muat) ? k.def.muat(k.ctx.q || {}) : [];
    var sesudah = [['auth.boot', {}]].concat(o.sesudah || [], seg).slice(0, 6);
    return T(a, p, { sesudah: sesudah, lengkap: true, batasMs: o.batasMs }).then(function (res) {
      var b = res.sesudah && res.sesudah[0];
      if (b && b.ok) { Sesi.terapkanBoot(b.data); Shell.gambarMenu(); }
      if (!o.tanpaMuatUlang) Router.muatUlang();
      return res.data;
    });
  };

  /* Ubah & hapus surat dan hapus barang butuh backend 1.1.0 ke atas. Backend lama menolak dengan "Aksi tidak dikenal"
   * (dan ubah surat akan meminta berkas baru), jadi dicegah di sini dengan pesan yang menjelaskan cara memperbaikinya. */
  var PESAN_BACKEND_LAMA = 'Backend Apps Script masih versi lama. Ganti isi 9 berkas backend versi 1.1.0, lalu Deploy → Kelola deployment → ✏ → Versi: Versi baru → Deploy.';
  Aksi.backendBaru = function () {
    var v = String((Sesi.boot && Sesi.boot.versi) || '0').split('.').map(Number);
    if (v[0] > 1 || (v[0] === 1 && (v[1] || 0) >= 1)) return true;
    UI.toast(PESAN_BACKEND_LAMA, 'er', 12000); return false;
  };
  Aksi.pesanGalat = function (er) { var m = (er && er.message) || 'Gagal.'; return /Aksi tidak dikenal/.test(m) ? PESAN_BACKEND_LAMA : m; };

  /* Cetak dokumen resmi dari templet Google Sheets → PDF (dibuka) atau XLSX (diunduh) */
  Aksi.cetak = function (jenis, p, format) {
    format = format === 'xlsx' ? 'xlsx' : 'pdf';
    UI.toast('Menyiapkan ' + (format === 'pdf' ? 'PDF' : 'Excel') + '… biasanya 5–15 detik.', 'in', 5000);
    return T('dok.cetak', Object.assign({ jenis: jenis, format: format }, p || {}), { batasMs: 150000 }).then(function (r) {
      U.unduhB64(r.nama, r.mime, r.b64, format === 'pdf');
      UI.toast('Dokumen siap · kode verifikasi ' + r.kode, 'ok', 7000);
      return r;
    });
  };
  Aksi.tombolCetak = function (jenis, label) {
    return '<button type="button" class="btn" data-cetak="' + jenis + '" data-format="pdf">' + ik('print') + ' ' + (label || 'Cetak PDF') + '</button>' +
      '<button type="button" class="btn" data-cetak="' + jenis + '" data-format="xlsx">' + ik('unduh') + ' Excel</button>';
  };

  /* Berkas Drive */
  Aksi.unggah = function (file, jenis) {
    if (!file) return Promise.resolve(null);
    if (!/^(application\/pdf|image\/(jpeg|png|webp))$/.test(file.type)) return Promise.reject(new ApiError('VALIDATION', 'Format berkas harus PDF, JPG, PNG, atau WEBP.'));
    return (/^image\//.test(file.type) ? U.kompres(file, 1800) : U.bacaBerkas(file)).then(function (b) {
      if (b.b64.length * 0.75 > 5 * 1048576) throw new ApiError('VALIDATION', 'Berkas lebih dari 5 MB.');
      return T('berkas.unggah', { jenis: jenis, nama: b.nama, mime: b.mime, b64: b.b64 }, { batasMs: 120000 });
    });
  };
  Aksi.lihatBerkas = function (fileId, judul) {
    if (!fileId) return;
    UI.toast('Membuka berkas…', 'in', 2500);
    return T('berkas.lihat', { fileId: fileId }, { batasMs: 90000 }).then(function (r) {
      if (/^image\//.test(r.mime)) UI.dialog({ judul: judul || r.nama, tengah: true, ukuran: 'sedang', isi: '<img class="pratinjau" style="max-height:70vh;margin:auto" alt="' + esc(judul || r.nama) + '" src="data:' + r.mime + ';base64,' + r.b64 + '">' });
      else U.unduhB64(r.nama, r.mime, r.b64, true);
    }, function (er) { UI.toast(er.message, 'er'); });
  };

  /* Pilihan barang untuk formulir (dikelompokkan per ruangan) */
  Aksi.opsiBarang = function (items, saring) {
    var g = {};
    items.filter(saring || function () { return true; }).forEach(function (b) { (g[b.ruangId] = g[b.ruangId] || []).push([b.id, b.nama + ' · ' + b.noSeri]); });
    return Object.keys(g).sort().map(function (r) { return { grup: UI.namaRuang(r), opsi: g[r].sort(function (a, b) { return a[1].localeCompare(b[1]); }) }; });
  };

  /* ---------- Password ---------- */
  Aksi.formSandi = function () {
    return '<div class="fg">' +
      UI.f('lama', 'Password lama', UI.inp('lama', '', { type: 'password', autocomplete: 'current-password' }), { penuh: true, wajib: true }) +
      UI.f('baru', 'Password baru', UI.inp('baru', '', { type: 'password', autocomplete: 'new-password', minlength: 8 }), { penuh: true, wajib: true, bantu: 'Minimal 8 karakter, berisi huruf dan angka.' }) +
      UI.f('ulang', 'Ulangi password baru', UI.inp('ulang', '', { type: 'password', autocomplete: 'new-password' }), { penuh: true, wajib: true }) + '</div>';
  };
  Aksi.kirimSandi = function (w) {
    var v = UI.baca(w);
    if (v.baru !== v.ulang) return Promise.reject(new ApiError('VALIDATION', 'Ulangi password baru dengan benar.', { ulang: 'Tidak sama dengan password baru.' }));
    if (!(v.baru.length >= 8 && /[A-Za-z]/.test(v.baru) && /\d/.test(v.baru))) return Promise.reject(new ApiError('VALIDATION', 'Password baru belum cukup kuat.', { baru: 'Minimal 8 karakter, berisi huruf dan angka.' }));
    return T('auth.ganti', { lama: v.lama, baru: v.baru }, { tanpaSegar: true }).then(function (r) { Sesi.simpan(r.token, Sesi.me); return r; });
  };

  Aksi.profil = function () {
    var me = Sesi.me, gelap = document.documentElement.getAttribute('data-theme') === 'dark';
    var d = UI.dialog({
      judul: 'Profil saya', sub: esc(me.peran) + ' · ' + esc(me.ruangNama), ukuran: 'sedang',
      isi: '<div class="dkepala"><span class="av" style="width:52px;height:52px;font-size:17px">' + esc(me.ini) + '</span><div><h3>' + esc(me.nama) + '</h3><span class="mu">No. induk ' + esc(me.darurat ? 'darurat' : String(me.nik).replace(/^(\d{4})\d{8}(\d{4})$/, '$1••••••••$2')) + '</span></div></div>' +
        '<div class="kartu" style="margin-bottom:16px"><div class="kartu-b ctl" style="justify-content:space-between">' + UI.sw('gelap', gelap, 'Tema gelap') + '<span class="mu" style="font-size:13px">Versi ' + esc(Sesi.boot.versi) + ' · server ' + (API.lastMs || 0) + ' ms</span></div></div>' +
        '<h3 class="sek">Ganti password</h3><form id="fSandi" autocomplete="on">' + Aksi.formSandi() + '</form>',
      kaki: '<button type="button" class="btn" data-tutup>Tutup</button><button type="button" class="btn pri" data-simpan>Simpan password</button>'
    });
    d.q('[name=gelap]').addEventListener('change', function (e) { Shell.tema(e.target.checked ? 'dark' : 'light'); });
    d.q('[data-simpan]').onclick = function (e) {
      UI.proses(e.currentTarget, function () { return Aksi.kirimSandi(d.q('#fSandi')).then(function () { d.tutup(); UI.toast('Password diganti. Sesi di perangkat lain telah diakhiri.'); }); }, d.q('#fSandi'));
    };
  };

  Aksi.keluar = function () {
    UI.konfirmasi({ judul: 'Keluar dari aplikasi?', pesan: 'Anda perlu memasukkan nomor induk karyawan dan password lagi untuk masuk.', ya: 'Keluar' }).then(function (ya) {
      if (!ya) return;
      T('auth.keluar', {}, { diam: true, tanpaSegar: true }).catch(function () { });
      setTimeout(function () { UI.tutupSemua(); Sesi.hapus(); location.hash = '#/masuk'; }, 60);
    });
  };
})(window);
