/* Pindai QR (kamera langsung / foto / manual), halaman aksi cepat #/alat/ID, cetak label QR */
(function (W) {
  'use strict';
  var esc = U.esc, ik = W.ik;

  /* ---------- Pemindai ---------- */
  var Pemindai = W.Pemindai = {
    aliran: null, raf: 0,
    siap: function () {
      if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && W.isSecureContext)) return Promise.resolve(false);
      if (W.jsQR) return Promise.resolve(true);
      if (!('BarcodeDetector' in W)) return Promise.resolve(false);
      return BarcodeDetector.getSupportedFormats().then(function (f) { return f.indexOf('qr_code') >= 0; }, function () { return false; });
    },
    detektor: function () { return 'BarcodeDetector' in W ? new BarcodeDetector({ formats: ['qr_code'] }) : null; },
    mulai: function (video, cb) {
      var self = this;
      return navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }).then(function (s) {
        self.aliran = s; video.srcObject = s; video.setAttribute('playsinline', ''); video.muted = true; video.hidden = false; return video.play();
      }).then(function () {
        var det = W.jsQR ? null : self.detektor(), cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true }), akhir = 0, sibuk = false;
        var putar = function (t) {
          if (!self.aliran) return;
          self.raf = requestAnimationFrame(putar);
          if (sibuk || t - akhir < 160 || video.readyState < 2) return;
          akhir = t; sibuk = true;
          var p;
          if (det) p = det.detect(video).then(function (h) { return h[0] && h[0].rawValue; });
          else { var k = Math.min(1, 720 / video.videoWidth); cv.width = video.videoWidth * k; cv.height = video.videoHeight * k; g.drawImage(video, 0, 0, cv.width, cv.height);
            var r = W.jsQR(g.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, { inversionAttempts: 'dontInvert' }); p = Promise.resolve(r && r.data); }
          p.then(function (teks) { sibuk = false; if (teks && self.aliran) cb(teks); }, function () { sibuk = false; });
        };
        self.raf = requestAnimationFrame(putar);
      });
    },
    henti: function () { cancelAnimationFrame(this.raf); if (this.aliran) this.aliran.getTracks().forEach(function (t) { t.stop(); }); this.aliran = null; },
    dariFoto: function (file) {
      return createImageBitmap(file).then(function (bmp) {
        if (!W.jsQR && 'BarcodeDetector' in W) return Pemindai.detektor().detect(bmp).then(function (h) { return h[0] && h[0].rawValue; });
        if (!W.jsQR) return null;
        var cv = document.createElement('canvas'), k = Math.min(1, 1400 / Math.max(bmp.width, bmp.height)), g = cv.getContext('2d');
        cv.width = bmp.width * k; cv.height = bmp.height * k; g.drawImage(bmp, 0, 0, cv.width, cv.height);
        var r = W.jsQR(g.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height); return r && r.data;
      });
    },
    /* Isi QR label: …#/alat/BRG-00001 (juga menerima ?alat=ID, ID polos, atau No. Seri yang diketik) */
    urai: function (teks) {
      teks = String(teks || '').trim();
      var m = teks.match(/#\/alat\/([^?&#\s]+)/) || teks.match(/[?&]alat=([^&#\s]+)/);
      if (m) return decodeURIComponent(m[1]);
      if (/^https?:/i.test(teks)) return null;
      return teks.length >= 2 && teks.length <= 60 ? teks : null;
    }
  };

  Aksi.pindai = function () {
    var d = UI.dialog({ judul: 'Pindai label QR', sub: 'Arahkan kamera ke label QR yang tertempel di alat.', tengah: true, ukuran: 'kecil', fokus: false,
      isi: '<div class="pindai-area" id="pArea"><video muted playsinline hidden></video><div class="bingkai-qr">' + ik('qr') + '</div><div class="pesan" id="pPesan">Menyiapkan kamera…</div></div>' +
        '<label class="btn penuh" id="pFoto" style="margin-top:12px" hidden>' + ik('kamera') + ' Ambil foto label<input type="file" accept="image/*" capture="environment" hidden></label>' +
        '<div class="atau" style="margin:16px 0">atau ketik manual</div>' +
        '<form id="fManual" style="display:flex;gap:10px"><input class="inp" name="kode" placeholder="No. Seri atau ID (BRG-00001)" autocomplete="off" aria-label="No. Seri atau ID barang"><button type="submit" class="btn pri">Cari</button></form>' +
        '<p class="catatan">Tanpa membuka aplikasi: arahkan kamera HP atau Google Lens ke label, lalu ketuk tautan yang muncul.</p>',
      onTutup: function () { Pemindai.henti(); } });
    var area = d.q('#pArea'), pesan = d.q('#pPesan'), video = d.q('video');
    var ke = function (teks) {
      var id = Pemindai.urai(teks);
      if (!id) { UI.toast('QR ini bukan label inventaris.', 'wa'); return; }
      if (navigator.vibrate) navigator.vibrate(60);
      d.tutup(); Router.ke('#/alat/' + encodeURIComponent(id));
    };
    Pemindai.siap().then(function (ok) {
      if (d.tertutup) return;
      if (!ok) { pesan.textContent = 'Browser ini belum mendukung pemindaian langsung. Gunakan kamera HP / Google Lens atau ketik No. Seri.'; return; }
      d.q('#pFoto').hidden = false;
      Pemindai.mulai(video, ke).then(function () { if (d.tertutup) return Pemindai.henti(); area.classList.add('live'); pesan.textContent = 'Arahkan ke label QR…'; },
        function (er) { pesan.textContent = er && er.name === 'NotAllowedError' ? 'Izin kamera ditolak. Izinkan kamera di pengaturan browser, atau ketik No. Seri.' : 'Kamera tidak dapat dibuka. Ketik No. Seri sebagai gantinya.'; });
    });
    d.q('#pFoto input').addEventListener('change', function (e) {
      var f = e.target.files[0]; if (!f) return;
      pesan.textContent = 'Membaca foto…';
      Pemindai.dariFoto(f).then(function (t) { if (t) ke(t); else pesan.textContent = 'QR tidak terbaca. Foto lebih dekat dan terang, atau ketik No. Seri.'; }, function () { pesan.textContent = 'Foto tidak dapat dibaca.'; });
    });
    d.q('#fManual').addEventListener('submit', function (e) { e.preventDefault(); var v = e.target.kode.value.trim(); if (v) ke(v); });
  };

  /* ---------- Aksi cepat setelah pindai ---------- */
  Router.daftar('alat', {
    judul: 'Aksi cepat',
    muat: function (q) { var r = Router.urai(); return r.id === 'alat' && r.param ? [['qr.lihat', { id: decodeURIComponent(r.param) }]] : []; },
    render: function (ctx) {
      var id = decodeURIComponent(ctx.param || '');
      if (!id) { location.replace('#/dash'); return; }
      return Q('qr.lihat', { id: id }).then(function (r) {
        if (ctx.basi()) return;
        var b = r.item, bo = r.boleh, sk = r.sif, h = '<div class="ac"><div class="ac-kembali"><button type="button" class="ib bingkai" data-kembali aria-label="Kembali">' + ik('panahKiri') + '</button><span>Hasil pindai label</span></div>';
        if (r.dikembalikan) h += '<div class="banner er">' + ik('alert') + '<span>Alat ini sudah dikembalikan ke manajemen dan tidak lagi tercatat di ruangan.</span></div>';
        else if (r.milikLain) h += '<div class="banner in">' + ik('info') + '<span>Alat milik <b>' + esc(r.ruangNama) + '</b>. Anda dapat meminjamnya ke ruangan Anda.</span></div>';
        h += '<div class="ac-kartu"><div class="dkepala"><span class="pi">' + ik(b.kategori === 'Medis' ? 'steth' : 'box') + '</span><div><h3>' + esc(b.nama) + '</h3><span class="mu">' + esc(b.merk || '') + ' · ' + esc(b.id) + '</span>' +
          '<div class="bds">' + UI.bdKeadaan(b.keadaan) + UI.bdStatus(b.status) + '</div></div></div>' +
          '<div class="ac-baris"><span>No. Seri</span><b>' + esc(b.noSeri) + '</b></div><div class="ac-baris"><span>Ruangan pemilik</span><b>' + esc(r.ruangNama) + '</b></div>' +
          (r.lokasiNama !== r.ruangNama ? '<div class="ac-baris"><span>Lokasi sekarang</span><b class="t-in">' + esc(r.lokasiNama) + '</b></div>' : '') +
          (r.pinjamAktif ? '<div class="ac-baris"><span>Rencana kembali</span><b>' + U.tgl(r.pinjamAktif.rencana) + '</b></div>' : '') +
          '<div class="ac-baris"><span>Pemakaian bulan ini</span><b>' + r.bulanIni + ' sif</b></div></div>';
        if (r.tercentang) h += '<div class="ac-ok">' + ik('cekBulat') + ' Sudah tercatat untuk sif ' + esc(sk.label) + '<small>' + esc(U.hariTgl(sk.tanggal)) + ' · nama Anda tercatat di baris perawat</small></div>';
        else if (bo.centang) h += '<div class="ac-sif">' + ik('jam') + '<span>Sif ' + esc(sk.label) + ' · ' + esc(U.hariTgl(sk.tanggal)) + '</span></div>';
        h += '<div class="ac-tbl">';
        if (bo.centang && !r.tercentang) h += '<button type="button" class="btn pri lg" data-centang>' + ik('cek') + ' Catat pemakaian sif ' + esc(sk.label) + '</button>';
        if (bo.centang && r.tercentang) h += '<button type="button" class="btn lg" data-batal>' + ik('x') + ' Batalkan catatan sif ini</button>';
        if (bo.pinjamKeSaya) h += '<button type="button" class="btn pri lg" data-pinjam-saya>' + ik('swap') + ' Pinjam ke ruangan saya</button>';
        if (bo.kembali) h += '<button type="button" class="btn lg" data-kembali-alat>' + ik('swap') + ' Kembalikan ke ' + esc(r.ruangNama) + '</button>';
        if (bo.pinjamKeLain) h += '<button type="button" class="btn lg" data-pinjam-lain>' + ik('swap') + ' Pinjamkan ke ruangan lain</button>';
        if (bo.lapor) h += '<button type="button" class="btn dan lg" data-lapor>' + ik('wrench') + ' Lapor kerusakan</button>';
        if (!r.milikLain) h += '<button type="button" class="btn hantu" data-detail>' + ik('info') + ' Detail & riwayat alat</button>';
        h += '<button type="button" class="btn hantu" data-lagi>' + ik('qr') + ' Pindai alat berikutnya</button></div></div>';
        ctx.el.innerHTML = h;
        ctx.on('click', 'button', function (e, t) {
          if (t.hasAttribute('data-kembali')) { if (history.length > 1) history.back(); else location.hash = '#/' + (Sesi.peran() === 'Perawat' ? 'use' : 'dash'); }
          else if (t.hasAttribute('data-centang') || t.hasAttribute('data-batal')) {
            var batal = t.hasAttribute('data-batal');
            UI.proses(t, function () {
              /* sekalian ambil grid Catatan Penggunaan (halaman yang biasanya dibuka berikutnya) dalam panggilan yang sama */
              return Aksi.tulis('qr.centang', { id: b.id, batal: batal }, { tanpaMuatUlang: true, sesudah: Halaman.use.muat() }).then(function (info) {
                Data.tanam('qr.lihat', { id: id }, info); Router.muatUlang();
                if (navigator.vibrate) navigator.vibrate(batal ? 30 : [40, 40, 40]);
                UI.toast(batal ? 'Catatan sif ' + sk.label + ' dibatalkan.' : 'Tercatat: ' + b.nama + ' · sif ' + sk.label + ' · ' + U.jamMenit() + ' WIB');
              });
            });
          }
          else if (t.hasAttribute('data-pinjam-saya')) Aksi.pinjam(b.id, Sesi.me.ruangId, b);
          else if (t.hasAttribute('data-pinjam-lain')) Aksi.pinjam(b.id, '', b);
          else if (t.hasAttribute('data-kembali-alat')) Aksi.kembali(r.pinjamAktif.id, b);
          else if (t.hasAttribute('data-lapor')) Aksi.lapor(b.id, b);
          else if (t.hasAttribute('data-detail')) Aksi.detailBarang(b.id);
          else if (t.hasAttribute('data-lagi')) Aksi.pindai();
        });
      });
    }
  });

  /* ---------- Label QR ---------- */
  var TATA = {
    '24': { judul: '24 per A4', sub: '3 × 8 · 64 × 34 mm', per: 24, w: 64, h: 34, kol: 3 },
    '36': { judul: '36 per A4', sub: '4 × 9 · 48 × 30 mm', per: 36, w: 48, h: 30, kol: 4 },
    thermal: { judul: 'Printer thermal', sub: 'Satu label 50 × 30 mm', per: 1e9, w: 50, h: 30, kol: 1 }
  };
  function labelHtml(b, o) {
    return '<div class="lbl">' + QRGen.svg(U.urlAlat(b.id), { tenang: 1, level: 'M' }) + '<div><b>' + esc(b.nama) + '</b><span>SN: ' + esc(b.noSeri) + '</span><span>' + esc(b.noKode || b.id) + '</span>' +
      '<small>' + esc([o.instansi ? (Sesi.boot.setelan.INSTANSI_SINGKAT || '') : '', UI.namaRuang(b.ruangId)].filter(String).join(' · ')) + '</small><small>' + esc(b.id) + '</small></div></div>';
  }
  function halaman(items, o) {
    var t = TATA[o.tata], h = '';
    if (o.tata === 'thermal') return '<div class="a4 termal">' + items.map(function (b) { return labelHtml(b, o); }).join('') + '</div>';
    for (var i = 0; i < items.length; i += t.per) h += '<div class="a4 g' + o.tata + '" style="margin-bottom:20px">' + items.slice(i, i + t.per).map(function (b) { return labelHtml(b, o); }).join('') + '</div>';
    return h;
  }
  /* Gambar ke canvas 300 dpi untuk unduh PNG */
  function pngLabel(items, o) {
    var t = TATA[o.tata], k = 11.811, termal = o.tata === 'thermal', n = termal ? Math.min(items.length, 40) : Math.min(items.length, t.per);
    var W2 = termal ? t.w : 210, H2 = termal ? (t.h + 4) * n : 297, cv = document.createElement('canvas'); cv.width = Math.round(W2 * k); cv.height = Math.round(H2 * k);
    var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
    var x0 = termal ? 0 : (210 - t.kol * t.w) / 2, y0 = termal ? 0 : 10;
    items.slice(0, n).forEach(function (b, i) {
      var cx = (x0 + (termal ? 0 : (i % t.kol) * t.w)) * k, cy = (y0 + (termal ? i * (t.h + 4) : Math.floor(i / t.kol) * t.h)) * k, w = t.w * k, h = t.h * k;
      g.strokeStyle = '#D0D0D0'; g.setLineDash([6, 6]); g.strokeRect(cx + 1, cy + 1, w - 2, h - 2); g.setLineDash([]);
      var q = (t.h - 6) * k, qc = QRGen.kanvas(U.urlAlat(b.id), q, { level: 'M' }); g.imageSmoothingEnabled = false; g.drawImage(qc, cx + 2.5 * k, cy + (h - q) / 2, q, q);
      var tx = cx + 2.5 * k + q + 2 * k, tw = w - (tx - cx) - 2 * k, y = cy + 6 * k;
      var tulis = function (s, px, tebal, warna) {
        g.font = (tebal ? 'bold ' : '') + Math.round(px * k / 2.835) + 'px Arial, Helvetica, sans-serif'; g.fillStyle = warna || '#000';
        while (s.length > 1 && g.measureText(s).width > tw) s = s.slice(0, -2) + '…';
        g.fillText(s, tx, y); y += px * k / 2.835 * 1.25;
      };
      tulis(String(b.nama).toUpperCase(), 8, true); tulis('SN: ' + b.noSeri, 7.5); tulis(String(b.noKode || b.id), 7.5);
      tulis([o.instansi ? (Sesi.boot.setelan.INSTANSI_SINGKAT || '') : '', UI.namaRuang(b.ruangId)].filter(String).join(' · '), 6, false, '#555'); tulis(b.id, 6, false, '#555');
    });
    cv.toBlob(function (blob) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'Label-QR_' + U.iso() + '.png'; document.body.appendChild(a); a.click(); a.remove(); }, 'image/png');
    return n < items.length;
  }

  Aksi.label = function (items) {
    if (!items || !items.length) { UI.toast('Pilih minimal satu barang.', 'wa'); return; }
    var s = Sesi.boot.setelan, o = { tata: TATA[s.LABEL_TATA] ? s.LABEL_TATA : '24', instansi: String(s.LABEL_INSTANSI).toLowerCase() !== 'tidak' };
    var d = UI.dialog({ judul: 'Cetak label QR', sub: items.length + ' label · QR membuka aksi cepat alat', ukuran: 'lebar', mentah: true,
      isi: '<div class="lbl-tata"><div class="lbl-kiri"><div role="radiogroup" aria-label="Tata letak" style="display:grid;gap:10px">' + Object.keys(TATA).map(function (k) {
          return '<label class="opsi' + (o.tata === k ? ' on' : '') + '"><input type="radio" name="tata" value="' + k + '"' + (o.tata === k ? ' checked' : '') + '><span><b>' + TATA[k].judul + '</b><small>' + TATA[k].sub + '</small></span></label>'; }).join('') + '</div>' +
        UI.sw('instansi', o.instansi, 'Tampilkan nama instansi') +
        (s.APP_URL ? '' : '<div class="banner wa" style="margin:0">' + ik('alert') + '<span>Alamat aplikasi belum disetel di Pengaturan → Instansi. QR memakai alamat halaman ini.</span></div>') +
        '<p class="catatan" style="margin:0">Saat mencetak pilih skala <b>100% / Actual size</b> dan margin <b>None</b>. Untuk thermal, atur ukuran kertas 50 × 30 mm.</p>' +
        '<button type="button" class="btn pri lg" data-cetak-lbl>' + ik('print') + ' Cetak ' + items.length + ' label</button><button type="button" class="btn" data-png>' + ik('unduh') + ' Unduh PNG</button></div>' +
        '<div class="lbl-kanan" id="lblPrev"></div></div>' });
    var prev = d.q('#lblPrev');
    var gambar = function () { prev.innerHTML = items.length > 120 ? halaman(items.slice(0, 120), o) + '<p class="mu" style="text-align:center">Pratinjau 120 label pertama dari ' + items.length + '.</p>' : halaman(items, o); };
    gambar();
    d.el.addEventListener('change', function (e) {
      if (e.target.name === 'tata') { o.tata = e.target.value; d.qa('.opsi').forEach(function (l) { l.classList.toggle('on', l.querySelector('input').checked); }); gambar(); }
      if (e.target.name === 'instansi') { o.instansi = e.target.checked; gambar(); }
    });
    d.el.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t) return;
      if (t.hasAttribute('data-png')) { if (pngLabel(items, o)) UI.toast('PNG berisi ' + (o.tata === 'thermal' ? 40 : TATA[o.tata].per) + ' label pertama. Gunakan Cetak untuk semua label.', 'in', 6000); }
      else if (t.hasAttribute('data-cetak-lbl')) {
        T('inv.label', { ids: items.map(function (b) { return b.id; }) }, { diam: true }).catch(function () { });
        var area = document.getElementById('area-cetak') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'area-cetak' }));
        var gaya = document.getElementById('gaya-cetak') || document.head.appendChild(Object.assign(document.createElement('style'), { id: 'gaya-cetak' }));
        if (o.tata === 'thermal') { gaya.textContent = '@media print{@page{size:50mm 30mm;margin:0}#area-cetak .lbl{width:50mm;height:30mm;page-break-after:always;border:0}}'; area.innerHTML = items.map(function (b) { return labelHtml(b, o); }).join(''); }
        else { gaya.textContent = '@media print{@page{size:A4;margin:0}#area-cetak .a4{page-break-after:always;margin:0!important}}'; area.innerHTML = halaman(items, o); }
        document.body.classList.add('cetak-label');
        var selesai = function () { document.body.classList.remove('cetak-label'); area.innerHTML = ''; W.removeEventListener('afterprint', selesai); };
        W.addEventListener('afterprint', selesai);
        setTimeout(function () { W.print(); }, 60);
      }
    });
  };
})(window);
