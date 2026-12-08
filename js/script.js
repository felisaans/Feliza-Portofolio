// =========================================================
// Navigasi antar section seperti "halaman" (bukan scroll panjang):
// klik nav / Next / Back akan mengganti section yang tampil.
// Section navigation like separate "pages":
// clicking nav / Next / Back swaps which section is visible.
// =========================================================

document.addEventListener('DOMContentLoaded', () => {
  const sections = Array.from(document.querySelectorAll('main .section[id]'));
  const navLinks = document.querySelectorAll('.primary-nav a[data-nav]');
  const jumpLinks = document.querySelectorAll('a[href^="#"]'); // nav, Next/Back, skip-link
  const yearEl = document.getElementById('year');
  const header = document.querySelector('.site-header');

  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  // --- Ukur tinggi asli header (navbar), lalu simpan ke CSS variable ---
  // Ini penting karena tinggi navbar bisa berubah (misalnya saat font
  // Quicksand baru selesai dimuat) — jadi tidak boleh diasumsikan tetap,
  // atau konten section di bawahnya akan ketutup navbar. Footer tidak
  // perlu diukur karena posisinya statis (bukan fixed), ikut alur halaman.
  // --- Measure the real header (navbar) height and store it as a CSS
  // variable. This matters because the navbar's height can shift (e.g.
  // once the Quicksand webfont finishes loading) — assuming a fixed
  // height would let section content sit underneath the navbar. The
  // footer doesn't need this since it's static, not fixed, and just
  // follows the normal page flow. ---
  function syncChromeHeight() {
    if (header) {
      document.documentElement.style.setProperty('--header-h', header.offsetHeight + 'px');
    }
  }

  syncChromeHeight();
  window.addEventListener('resize', syncChromeHeight);
  window.addEventListener('orientationchange', syncChromeHeight);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(syncChromeHeight);
  }
  if ('ResizeObserver' in window && header) {
    new ResizeObserver(syncChromeHeight).observe(header);
  }

  // --- Animasi ngetik cepat buat isi clipboard-paper di #profile ---
  // Tiap kali #profile ditampilkan, teks di clipboard-paper "diketik ulang"
  // paragraf demi paragraf, dengan cursor berkedip di karakter terakhir.
  // --- Fast typewriter effect for the clipboard-paper content in #profile ---
  // Every time #profile is shown, the clipboard-paper text is "retyped"
  // paragraph by paragraph, with a blinking cursor after the last character.
  let clipboardTypeToken = 0;
  const TYPE_SPEED_MS = 22; // per kata / per word (2x lebih cepat)

  function typeClipboardParagraphs() {
    const paperSpans = document.querySelectorAll('.clipboard-paper > p > span[data-i18n]');
    if (!paperSpans.length) return;

    clipboardTypeToken += 1;
    const myToken = clipboardTypeToken;

    // Pecah tiap paragraf jadi array "kata" (kata + spasi setelahnya digabung
    // jadi satu potongan), supaya animasi maju per-kata, bukan per-huruf.
    // Split each paragraph into an array of "words" (each word plus its
    // trailing whitespace bundled together), so the animation advances
    // word-by-word instead of character-by-character.
    const fullWordChunks = Array.from(paperSpans).map((span) =>
      span.textContent.match(/\S+\s*/g) || []
    );
    paperSpans.forEach((span) => {
      span.textContent = '';
      span.classList.remove('is-typing');
    });

    function typeNext(pIndex, wIndex) {
      if (myToken !== clipboardTypeToken) return; // dibatalkan oleh trigger baru / cancelled by a newer trigger
      if (pIndex >= paperSpans.length) return;

      const span = paperSpans[pIndex];
      const chunks = fullWordChunks[pIndex];

      if (wIndex === 0) span.classList.add('is-typing');

      if (wIndex < chunks.length) {
        span.textContent = chunks.slice(0, wIndex + 1).join('');
        setTimeout(() => typeNext(pIndex, wIndex + 1), TYPE_SPEED_MS);
      } else {
        span.classList.remove('is-typing');
        typeNext(pIndex + 1, 0);
      }
    }

    typeNext(0, 0);
  }

  // Dipakai oleh blok EN/ID di bawah: kalau bahasa diganti saat teks masih
  // "diketik", animasinya dibatalkan dulu supaya tidak menimpa teks baru.
  // Used by the EN/ID block below: if the language is switched mid-typing,
  // cancel the animation first so it doesn't overwrite the new text.
  window.cancelClipboardTyping = () => {
    clipboardTypeToken += 1;
    document.querySelectorAll('.clipboard-paper > p > span[data-i18n]')
      .forEach((span) => span.classList.remove('is-typing'));
  };

  // Dipakai oleh blok EN/ID: setelah teks diganti ke bahasa baru, animasi
  // ketiknya diulang dari awal (bukan langsung nongol full text).
  // Used by the EN/ID block: after the text is swapped to the new language,
  // the typing animation restarts from scratch (instead of just appearing
  // as full text instantly).
  window.typeClipboardParagraphs = typeClipboardParagraphs;

  function showSection(id, { focus = false } = {}) {
    const target = document.getElementById(id);
    if (!target || !target.classList.contains('section')) return;

    sections.forEach((sec) => {
      sec.classList.toggle('is-active', sec === target);
    });

    navLinks.forEach((link) => {
      link.classList.toggle('is-active', link.dataset.nav === id);
    });

    history.replaceState(null, '', '#' + id);

    if (id === 'profile') {
      typeClipboardParagraphs();
    }

    if (focus) {
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }

    // Halaman baru selalu mulai dari atas (di bawah navbar).
    // Dijalankan lewat double requestAnimationFrame supaya scroll di-reset
    // SETELAH browser selesai layout ulang & fokus elemen baru — beberapa
    // browser (terutama Safari mobile) suka menggeser scroll sendiri saat
    // fokus berpindah walau preventScroll:true sudah dipakai.
    // Every "page" switch starts scrolled to the top (below the navbar).
    // Run via a double requestAnimationFrame so the reset happens AFTER
    // the browser finishes re-layout & focusing the new element — some
    // browsers (Safari on mobile especially) nudge the scroll position on
    // focus even with preventScroll:true.
    // Reset ke <html> DAN <body>: tergantung kombinasi overflow/height, salah
    // satu dari keduanya bisa jadi scroll container yang sebenarnya.
    // Reset both <html> and <body>: depending on the overflow/height combo,
    // either one can end up being the real scroll container.
    const resetScroll = () => {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };
    requestAnimationFrame(() => requestAnimationFrame(resetScroll));
  }

  // Pindah section dengan transisi pixel wipe (dilewati kalau reduce-motion).
  // Switch section with a pixel-wipe transition (skipped for reduce-motion).
  const wipe = document.getElementById('pixelWipe');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let wiping = false;
  function goTo(id) {
    const current = document.querySelector('main .section.is-active');
    if (!wipe || reduceMotion.matches || wiping || (current && current.id === id)) {
      showSection(id, { focus: true });
      return;
    }
    wiping = true;
    wipe.classList.remove('is-out');
    wipe.classList.add('is-in');
    setTimeout(() => {
      showSection(id, { focus: true });
      wipe.classList.remove('is-in');
      wipe.classList.add('is-out');
      setTimeout(() => {
        wipe.classList.remove('is-out');
        wiping = false;
      }, 250);
    }, 250);
  }

  // Cegat semua link internal (#id) supaya ganti section, bukan scroll browser
  // Intercept every internal (#id) link so it swaps sections instead of scrolling
  jumpLinks.forEach((link) => {
    const id = link.getAttribute('href').slice(1);
    if (!document.getElementById(id)) return; // biarkan link lain (kalau ada) jalan normal

    link.addEventListener('click', (e) => {
      e.preventDefault();
      goTo(id);
    });
  });

  // Section awal: ikuti #hash di URL kalau valid, kalau tidak default ke Home
  // Initial section: follow the URL hash if valid, otherwise default to Home
  const initialId = location.hash ? location.hash.slice(1) : 'home';
  showSection(document.getElementById(initialId) ? initialId : 'home');
});

// =========================================================
// EN / ID language switch
// =========================================================
const i18n = {
  "nav-home": "Beranda", "nav-profile": "Profil", "nav-contact": "Kontak",
  "nav-education": "Pendidikan", "nav-skills": "Keahlian", "nav-hobbies": "Hobi", "nav-projects": "Proyek",
  "skip": "Lewati ke konten",
  "lang-hint": "switch back to english",
  "home-cta": "TEKAN START", "home-caption": "PLAYER 1",
  "hud-stage": "PILIH STAGE", "here": "KAMU DI SINI",
  "home-major": "Mahasiswi Teknik Informatika",
  "home-univ": "Universitas Jabal Ghafur (UNIGHA)",
  "profile-kicker": "Profil", "profile-h2": "Tentang Saya",
  // Biodata (ID card di #profile) / Biodata (ID card in #profile)
  "bio-tag": "Biodata",
  "bio-pob-l": "Tempat lahir", "bio-dob-l": "Tanggal lahir", "bio-addr-l": "Alamat",
  "bio-dob": "17 Oktober 2005",
  "bio-addr": "Desa Jambee, Kec. Delima, Kab. Pidie, Aceh",
  "profile-p1": "Hai, saya Feliza!",
  "profile-p2": "Saya mahasiswa Informatika semester 5 di Universitas Jabal Ghafur. Saya suka mengeksplorasi teknologi, mempelajari hal baru, dan mengubah ide-ide acak menjadi sesuatu yang nyata.",
  "profile-p3": "Saya sangat tertarik pada pengembangan web, pemrograman, pemecahan masalah, dan sisi kreatif dari teknologi. Saya suka membangun proyek bukan cuma agar berfungsi, tapi juga untuk memahami cara kerjanya di balik layar dan bagaimana bisa dibuat lebih baik. Belakangan ini saya mulai menjelajahi lebih banyak bidang komputasi sambil mengerjakan proyek sendiri dan perlahan menemukan bagian teknologi mana yang paling saya sukai.",
  "profile-p5": "Saya masih terus belajar dan mencari arah untuk mengembangkan kemampuan saya, tapi saya tahu saya ingin terus berkarya, berkembang, dan menantang diri sendiri. Di luar coding, biasanya saya belajar hal baru, dengerin playlist favorit, atau merencanakan proyek kecil berikutnya. Halaman ini adalah rumah kecil untuk semua itu — jangan sungkan untuk lihat-lihat!",
  "profile-p4": "Saya juga sedang mengembangkan hal di luar coding: kemampuan bahasa Inggris saya. Saya ingin lebih baik dalam mendengar, berbicara, dan mengungkapkan pikiran secara alami. Bagi saya, belajar bahasa Inggris bukan cuma soal grammar atau kosakata — tapi soal bisa berkomunikasi dengan percaya diri, mengakses lebih banyak ilmu, dan terhubung dengan orang di luar lingkungan saya.",
  "contact-kicker": "Kontak", "contact-h2": "PLAYER 2 BERGABUNG!",
  "contact-lead": "Punya pertanyaan, ide proyek, atau cuma mau say hi? Hubungi saya di sini:",
  "back": "Kembali", "next": "Berikutnya",
  "edu-kicker": "Pendidikan", "edu-h2": "Perjalanan Pendidikan Saya",
  "edu-elementary": "Sekolah Dasar", "edu-junior": "Sekolah Menengah Pertama",
  "edu-vocational": "Sekolah Menengah Kejuruan", "edu-university": "Universitas",
  "edu-ongoing": "Semester 5 · Berlangsung",
  "skills-kicker": "Keahlian", "skills-h2": "Yang Saya Miliki",
  "skill1-t": "Pengembangan Web",
  "skill1-d": "Pengetahuan dasar HTML, CSS, dan JavaScript untuk membangun halaman web yang sederhana, responsif, dan interaktif.",
  "skill2-t": "Komunikasi",
  "skill2-d": "Kemampuan dasar berbahasa Inggris, mampu memahami informasi teknis dan menyampaikan ide secara jelas baik lisan maupun tulisan.",
  "skill3-t": "Microsoft Office / Google Workspace",
  "skill3-d": "Cukup mahir menggunakan Microsoft Office dan Google Workspace untuk membuat dokumen, presentasi, spreadsheet, dan mengelola file.",
  "skill4-t": "Git / Version Control",
  "skill4-d": "Pemahaman dasar Git dan GitHub untuk mengelola file proyek dan melacak perubahan.",
  "skill5-t": "Pemecahan Masalah",
  "skill5-d": "Mampu menganalisis masalah, berpikir logis, dan menemukan solusi praktis untuk berbagai tantangan.",
  "skill6-t": "Kemampuan Beradaptasi",
  "skill6-d": "Mau dan mampu mempelajari alat, teknologi, dan pendekatan baru saat menghadapi tantangan baru.",
  "hobbies-kicker": "Hobi", "hobbies-h2": "Minat Saya",
  "hobby1": "Membaca", "hobby2": "Musik", "hobby3": "Proyek Coding", "hobby4": "Sastra Inggris",
  "hobby5": "Bermain Game",
  "projects-kicker": "Proyek", "projects-h2": "Hal yang Telah Saya Buat",
  "projects-lead": "Ini sekilas dari sesuatu yang telah saya buat — lebih banyak lagi akan datang!",
  "proj2-d": "Website rental papan ucapan akrilik custom — pelanggan bisa memilih desain, mengubah tulisan dengan live preview, dan langsung booking lewat WhatsApp.",
  "proj3-d": "Sistem informasi pengajuan magang berbasis web untuk mahasiswa dan admin kampus, dari pengajuan sampai verifikasi dokumen.",
  "proj4-d": "Website eksplorasi pariwisata dan budaya Aceh yang menyediakan informasi tentang kuliner, budaya, destinasi wisata, serta berita dan cerita seputar Aceh.",
  "proj5-d": "Aplikasi presensi perkuliahan berbasis QR untuk Dosen dan Mahasiswa.",
  "proj6-d": "Jelajahi kuliner, budaya, dan destinasi Sumatera Utara.",
  "proj7-d": "Roadbook digital lima persinggahan di Sumatera Utara: Medan, Bukit Lawang, Tanah Karo, Danau Toba, dan Nias. Kuliner, budaya, cerita lokal, dan tips perjalanan.",
  "view-project": "MAINKAN", "visit-github": "KODE",
  "proj-soon": "??? TERKUNCI",
  "tp-reading-t": "Membaca", "tp-reading-d": "Big 3 Saya:",
  "see-projects": "lihat proyek →",
  "tp-english-t": "Sastra Inggris", "tp-english-d": "“The mind is its own place, and in itself can make a heaven of hell, a hell of heaven.”",
  "tp-gaming-t": "Bermain Game", "tp-gaming-d": "Game favorit: Minecraft",
  "footer-name": "Portofolio Feliza.", "footer-copy": "Portofolio Pribadi."
};

// Teks asli (EN) direkam LANGSUNG saat script di-parse, bukan di dalam
// DOMContentLoaded. Alasannya: listener navigasi di atas juga jalan saat
// DOMContentLoaded, dan kalau halaman dibuka di #profile listener itu memulai
// efek ketik yang langsung mengosongkan isi <span> — kalau perekaman ini
// menunggu DOMContentLoaded, yang terekam adalah string kosong, sehingga teks
// profil hilang saat bahasa dikembalikan ke EN. <script> berada di akhir
// <body>, jadi semua elemen sudah pasti ada di titik ini.
//
// The original (EN) text is captured RIGHT as the script is parsed, not inside
// DOMContentLoaded. The navigation listener above also runs on DOMContentLoaded
// and, if the page opens on #profile, immediately blanks those <span>s for the
// typewriter effect — so a deferred capture would record empty strings and the
// profile text would vanish when switching back to EN. The <script> sits at the
// end of <body>, so every element already exists here.
const i18nOriginals = new Map();
document.querySelectorAll('[data-i18n]').forEach(el => {
  i18nOriginals.set(el, el.textContent);
});

document.addEventListener('DOMContentLoaded', () => {
  const toggleBtn = document.getElementById('langToggle');
  if (!toggleBtn) return;

  let lang = 'en';
  toggleBtn.addEventListener('click', () => {
    lang = lang === 'en' ? 'id' : 'en';
    document.documentElement.lang = lang;
    toggleBtn.textContent = lang === 'en' ? 'EN' : 'ID';

    // Hentikan efek ketik yang mungkin masih jalan di #profile
    // Stop any typewriter animation still running in #profile
    if (typeof window.cancelClipboardTyping === 'function') {
      window.cancelClipboardTyping();
    }

    i18nOriginals.forEach((enText, el) => {
      const key = el.getAttribute('data-i18n');
      el.textContent = lang === 'en' ? enText : (i18n[key] || enText);
    });

    // Kalau lagi di #profile, teks clipboard-paper yang baru saja diganti
    // bahasanya langsung "diketik ulang" dari awal.
    // If currently on #profile, the clipboard-paper text that was just
    // swapped to the new language is retyped from the start right away.
    const profileSection = document.getElementById('profile');
    if (profileSection && profileSection.classList.contains('is-active') &&
        typeof window.typeClipboardParagraphs === 'function') {
      window.typeClipboardParagraphs();
    }
  });
});

// =========================================================
// MUSIC WIDGET — Spotify Embed (iframe) di index.html. Tidak ada JS di sini:
// play/pause, next/prev, progress, judul & artis semuanya dikelola Spotify.
// MUSIC WIDGET — Spotify Embed (iframe) in index.html. No JS here:
// play/pause, next/prev, progress, title & artist are all handled by Spotify.
// =========================================================

// =========================================================
// PHOTO WIDGET — slider foto vertikal, bergeser ke bawah otomatis & terus-menerus (tidak berhenti saat di-hover).
// OTOMATIS: foto pertama = assets/widget.jpg (di index.html), lalu JS mencari assets/widget-2, widget-3, widget-4, ...
// sampai nomor yang tidak ada. Jadi cukup taruh file baru di folder assets/, tanpa edit HTML.
// PHOTO WIDGET — vertical photo slider, slides downward automatically & non-stop (does not pause on hover).
// AUTOMATIC: photo 1 = assets/widget.jpg (in index.html), then JS looks for assets/widget-2, widget-3, widget-4, ...
// until a number is missing. So just drop new files into assets/, no HTML edit needed.
// =========================================================
document.addEventListener('DOMContentLoaded', async () => {
  const track = document.getElementById('photoSlider');
  if (!track) return;

  const HOLD_MS    = 3200;  // GANTI DI SINI: lama tiap foto tampil / how long each photo stays (ms)
  const SLIDE_MS   = 900;   // GANTI DI SINI: lama animasi geser / slide animation duration (ms)
  const EXTS       = ['jpg', 'jpeg', 'png', 'webp'];  // GANTI DI SINI: ekstensi yang dicari / extensions to look for
  const MAX_PHOTOS = 40;    // batas aman pencarian / safety cap for the search

  // Cek apakah sebuah file gambar ada / Check whether an image file exists
  const probe = (src) => new Promise((resolve) => {
    const im = new Image();
    im.onload = () => resolve(src);
    im.onerror = () => resolve(null);
    im.src = src;
  });

  // Foto 1 dari HTML, lalu cari widget-2, widget-3, ... berurutan; berhenti di nomor pertama yang tidak ada
  // (nomor harus berurutan, tidak boleh bolong)
  // Photo 1 from the HTML, then look for widget-2, widget-3, ... in order; stop at the first missing number
  // (numbers must be consecutive, no gaps)
  const photos = Array.from(track.querySelectorAll('img'));
  const known = new Set(photos.map((p) => p.getAttribute('src')));
  for (let i = 2; i <= MAX_PHOTOS; i++) {
    const results = await Promise.all(EXTS.map((ext) => probe(`assets/widget-${i}.${ext}`)));
    const found = results.find(Boolean);
    if (!found) break;
    if (known.has(found)) continue;
    const img = document.createElement('img');
    img.src = found;
    img.alt = `Widget photo ${i}`;
    photos.push(img);
  }

  const n = photos.length;
  if (n < 2) return; // 1 foto saja = tidak perlu slider / a single photo needs no slider

  // Susunan dari atas ke bawah: [salinan foto 1, foto n, ..., foto 2, foto 1]
  // Track digeser ke bawah, jadi foto baru selalu masuk dari atas. Salinan foto 1 dipakai agar loop mulus.
  // Top-to-bottom order: [copy of photo 1, photo n, ..., photo 2, photo 1]
  // The track moves downward so a new photo always enters from the top. The copy of photo 1 makes the loop seamless.
  const first = photos[0].cloneNode(true);
  first.alt = '';
  first.setAttribute('aria-hidden', 'true');
  track.innerHTML = '';
  track.appendChild(first);
  for (let i = n - 1; i >= 0; i--) track.appendChild(photos[i]);
  track.style.setProperty('--slides', n + 1);

  const unit = 100 / (n + 1);  // tinggi satu foto dalam % dari track / one photo's height as % of the track
  let step = 0;                // 0 = foto 1 ... n = salinan foto 1 / 0 = photo 1 ... n = copy of photo 1

  const place = (animate) => {
    track.style.transition = animate ? `transform ${SLIDE_MS}ms cubic-bezier(0.65, 0, 0.35, 1)` : 'none';
    track.style.transform = `translateY(${-(n - step) * unit}%)`;
  };
  place(false);

  // Hormati pengaturan "reduce motion" milik pengunjung: tampilkan foto pertama saja
  // Respect the visitor's "reduce motion" setting: just show the first photo
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  setInterval(() => {
    // Lewati kalau widget tidak terlihat (mis. tampilan HP) / Skip when the widget is not visible (e.g. phone layout)
    if (!track.offsetParent) return;

    step += 1;
    place(true);

    if (step === n) {
      // Sudah sampai salinan foto 1 -> loncat balik ke foto 1 tanpa animasi (tampilannya identik)
      // Reached the copy of photo 1 -> jump back to photo 1 without animation (looks identical)
      setTimeout(() => {
        step = 0;
        place(false);
      }, SLIDE_MS + 60);
    }
  }, HOLD_MS + SLIDE_MS);
});

// =========================================================
// Banner sapaan buat tamu, menunjuk ke tombol ganti bahasa.
// Cuma tampil di #home, dan tetap ada sampai diklik (tidak ada auto-hide).
// Guest-greeting banner pointing at the language-switch button.
// Only shown on #home, and stays until clicked (no auto-hide timer).
// =========================================================
document.addEventListener('DOMContentLoaded', () => {
  const langToggle = document.getElementById('langToggle');
  const langHint = document.getElementById('langHint');
  if (!langToggle || !langHint) return;

  let dismissed = false;

  function positionHint() {
    const rect = langToggle.getBoundingClientRect();
    const buttonCenterX = rect.left + rect.width / 2;
    const margin = 12; // jarak minimum ke tepi layar / min gap from the screen edge

    // Reset dulu biar lebar bubble kebaca apa adanya (mengikuti max-width di
    // CSS), baru dihitung ulang posisinya — supaya di layar sempit teksnya
    // wrap dan bubble-nya tidak nongol keluar viewport.
    // Reset first so the bubble's width reads naturally (per the CSS
    // max-width), then recompute its position — so on narrow screens the
    // text wraps and the bubble never pokes outside the viewport.
    langHint.style.left = '0px';
    const hintWidth = langHint.getBoundingClientRect().width;

    const maxLeft = Math.max(margin, window.innerWidth - hintWidth - margin);
    const clampedLeft = Math.min(Math.max(buttonCenterX - hintWidth / 2, margin), maxLeft);

    langHint.style.left = clampedLeft + 'px';
    langHint.style.top = (rect.bottom + 12) + 'px';

    // Panah tetap mengarah persis ke tengah tombol, walau bubble-nya
    // sendiri harus digeser biar tidak kepotong di tepi layar.
    // The arrow still points exactly at the button's center, even when the
    // bubble itself had to shift to avoid being clipped by the edge.
    const arrowLeft = Math.min(Math.max(buttonCenterX - clampedLeft, 16), hintWidth - 16);
    langHint.style.setProperty('--arrow-left', arrowLeft + 'px');
  }

  function refreshHintVisibility() {
    if (dismissed) return;
    const home = document.getElementById('home');
    const onHome = home && home.classList.contains('is-active');
    if (onHome) {
      positionHint();
      langHint.classList.add('is-visible');
    } else {
      langHint.classList.remove('is-visible');
    }
  }

  function dismissHint() {
    dismissed = true;
    langHint.classList.remove('is-visible');
  }

  langHint.addEventListener('click', dismissHint);
  window.addEventListener('resize', () => { if (langHint.classList.contains('is-visible')) positionHint(); });

  // showSection() (didefinisikan lebih atas) ganti class is-active tiap
  // navigasi; kita cukup cek ulang tiap ada perubahan section lewat
  // MutationObserver, biar tidak perlu utak-atik fungsi showSection itu sendiri.
  // showSection() (defined above) toggles the is-active class on every
  // navigation; we just recheck on every section change via a
  // MutationObserver, so showSection itself doesn't need to be touched.
  const homeSection = document.getElementById('home');
  if (homeSection) {
    new MutationObserver(refreshHintVisibility).observe(homeSection, {
      attributes: true,
      attributeFilter: ['class'],
    });
  }

  refreshHintVisibility();
});


// =========================================================
// HOBBIES (desktop) — jendela retro dengan tab. Klik tab = ganti isi panel.
// Cuma ada satu iframe Spotify di halaman, jadi tidak ada audio yang bentrok.
// Di HP (Game Boy) CSS menyembunyikan panel tab, jadi blok ini tidak terlihat efeknya.
// HOBBIES (desktop) — retro window with tabs. Clicking a tab swaps the panel.
// There is only one Spotify iframe on the page, so audio can never clash.
// On phones (Game Boy) CSS hides the tab panels, so this block has no visible effect.
// =========================================================
document.addEventListener('DOMContentLoaded', () => {
  const tabs = Array.from(document.querySelectorAll('.section--hobbies .app-icon[data-tab]'));
  const musicPanel = document.querySelector('.section--hobbies .phone-widgets');
  const panels = Array.from(document.querySelectorAll('.section--hobbies .tab-panel'));
  if (!tabs.length || !musicPanel) return;

  function selectTab(name) {
    tabs.forEach((t) => {
      const on = t.dataset.tab === name;
      t.classList.toggle('is-tab-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    musicPanel.classList.toggle('is-tab-hidden', name !== 'music');
    panels.forEach((p) => p.classList.toggle('is-active', p.dataset.panel === name));
  }

  // Di HP (Game Boy) panel tab disembunyikan, jadi ikon Coding Projects langsung membuka #projects.
  // On phones (Game Boy) the tab panels are hidden, so the Coding Projects icon opens #projects directly.
  const phoneLayout = window.matchMedia('(max-width: 859.98px)');
  function activate(t) {
    if (t.dataset.tab === 'coding' && phoneLayout.matches) {
      const navLink = document.querySelector('.primary-nav a[data-nav="projects"]');
      if (navLink) navLink.click();
      return;
    }
    selectTab(t.dataset.tab);
  }

  tabs.forEach((t) => {
    t.addEventListener('click', () => activate(t));
    t.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(t); }
    });
  });
  selectTab('music'); // tab awal / default tab
});

// =========================================================
// DUA KUCING PIXEL — hitam & putih, bisa di-drag & drop ke mana saja di layar.
// Sprite digambar dari peta karakter 16x16 (3 frame: idle, kedip + ekor, diangkat).
// Posisi terakhir disimpan di localStorage (kalau tersedia).
// Keyboard: fokus ke kucing, lalu tekan tombol panah untuk menggeser.
// TWO PIXEL CATS — black & white, drag & drop anywhere on screen.
// Sprites are drawn from 16x16 character maps (3 frames: idle, blink + tail, held).
// The last position is kept in localStorage (when available).
// Keyboard: focus a cat, then use the arrow keys to move it.
// =========================================================
document.addEventListener('DOMContentLoaded', () => {
  // . = kosong, O = garis tepi, F = badan, P = telinga dalam, E = mata, N = hidung, M = mulut
  const FRAMES = [
    [ // 0 idle, ekor naik / idle, tail up
      '................',
      '..OO........OO..',
      '..OPO......OPO..',
      '..OPPOOOOOOPPO..',
      '..OFFFFFFFFFFO..',
      '.OFFFFFFFFFFFFO.',
      '.OFFEEFFFFEEFFO.',
      '.OFFEEFFFFEEFFO.',
      '.OFFFFFNNFFFFFO.',
      '.OFFFFFFFFFFFFO.',
      '..OFFFFFFFFFFO..',
      '..OOFFFFFFFFOO.O',
      '..OFFFFFFFFFFO.O',
      '..OFFFFFFFFFFOOO',
      '..OFFOFFFFOFFO..',
      '..OOOOOOOOOOOO..'
    ],
    [ // 1 kedip, ekor turun / blink, tail down
      '................',
      '..OO........OO..',
      '..OPO......OPO..',
      '..OPPOOOOOOPPO..',
      '..OFFFFFFFFFFO..',
      '.OFFFFFFFFFFFFO.',
      '.OFFFFFFFFFFFFO.',
      '.OFFOOFFFFOOFFO.',
      '.OFFFFFNNFFFFFO.',
      '.OFFFFFFFFFFFFO.',
      '..OFFFFFFFFFFO..',
      '..OOFFFFFFFFOO..',
      '..OFFFFFFFFFFO..',
      '..OFFFFFFFFFFOO.',
      '..OFFOFFFFOFFO.O',
      '..OOOOOOOOOOOOOO'
    ],
    [ // 2 diangkat: mata lebar, mulut, kaki menggantung / held: wide eyes, mouth, dangling paws
      '................',
      '..OO........OO..',
      '..OPO......OPO..',
      '..OPPOOOOOOPPO..',
      '..OFFFFFFFFFFO..',
      '.OFFFFFFFFFFFFO.',
      '.OFEEFFFFFFEEFO.',
      '.OFEEFFFFFFEEFO.',
      '.OFFFFFNNFFFFFO.',
      '.OFFFFFMMFFFFFO.',
      '..OFFFFFFFFFFO..',
      '..OOFFFFFFFFOO..',
      '..OFFFFFFFFFFO..',
      '..OFFFFFFFFFFO..',
      '..OFFOFFFFOFFO..',
      '..OO.OO..OO.OO..'
    ]
  ];
  const PALETTES = {
    black: { O: '#14101a', F: '#2d2735', P: '#ff9fc0', E: '#ffe27a', N: '#ff9fc0', M: '#ff6f9c' },
    white: { O: '#4a3f55', F: '#ffffff', P: '#ffc6da', E: '#4a3f55', N: '#ff9fc0', M: '#ff6f9c' }
  };

  function spriteSheet(pal) {
    let rects = '';
    FRAMES.forEach((rows, f) => {
      rows.forEach((row, y) => {
        let x = 0;
        while (x < 16) {
          const c = row[x];
          if (c === '.') { x++; continue; }
          let e = x;
          while (e < 16 && row[e] === c) e++;
          rects += `<rect x="${f * 16 + x}" y="${y}" width="${e - x}" height="1" fill="${pal[c]}"/>`;
          x = e;
        }
      });
    });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 16" shape-rendering="crispEdges">${rects}</svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  }

  const SIZE = 64;
  const clamp = (v, min, max) => Math.min(Math.max(v, min), max);
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* abaikan / ignore */ } }
  };

  document.querySelectorAll('.cat').forEach((cat, i) => {
    const kind = cat.dataset.cat;
    const key = 'cat-pos-' + kind;
    cat.style.backgroundImage = spriteSheet(PALETTES[kind]);
    cat.dataset.say = kind === 'black' ? 'meow!' : 'mew~';
    cat.tabIndex = 0;

    const maxX = () => Math.max(0, window.innerWidth - SIZE);
    const maxY = () => Math.max(0, window.innerHeight - SIZE);
    const place = (x, y) => {
      cat.style.left = clamp(x, 0, maxX()) + 'px';
      cat.style.top = clamp(y, 0, maxY()) + 'px';
    };
    const pos = () => ({ x: parseFloat(cat.style.left) || 0, y: parseFloat(cat.style.top) || 0 });

    // Posisi awal: pojok bawah (hitam kiri, putih kanan), atau posisi tersimpan
    // Initial spot: bottom corners (black left, white right), or the saved spot
    const saved = store.get(key);
    if (saved && typeof saved.rx === 'number') place(saved.rx * maxX(), saved.ry * maxY());
    else place(kind === 'black' ? 16 : window.innerWidth - SIZE - 16, window.innerHeight - SIZE - 24 - i * 0);

    const save = () => {
      const p = pos();
      store.set(key, { rx: maxX() ? p.x / maxX() : 0, ry: maxY() ? p.y / maxY() : 0 }); // relatif, tahan resize / relative, survives resize
    };

    let drag = null;
    let meowTimer = 0;

    cat.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      e.preventDefault();
      const p = pos();
      drag = { id: e.pointerId, dx: e.clientX - p.x, dy: e.clientY - p.y, sx: e.clientX, sy: e.clientY, moved: false };
      cat.setPointerCapture(e.pointerId);
      cat.classList.remove('is-drop');
      cat.classList.add('is-dragging');
    });
    cat.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) > 4) drag.moved = true;
      place(e.clientX - drag.dx, e.clientY - drag.dy);
    });
    const end = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      cat.releasePointerCapture(e.pointerId);
      cat.classList.remove('is-dragging');
      void cat.offsetWidth; // restart animasi jatuh / restart the drop animation
      cat.classList.add('is-drop');
      if (!drag.moved) {
        // Tap tanpa geser = kucing mengeong / a tap without moving = the cat meows
        cat.classList.add('is-meow');
        clearTimeout(meowTimer);
        meowTimer = setTimeout(() => cat.classList.remove('is-meow'), 900);
      } else {
        save();
      }
      drag = null;
    };
    cat.addEventListener('pointerup', end);
    cat.addEventListener('pointercancel', end);
    cat.addEventListener('animationend', (e) => { if (e.animationName === 'catDrop') cat.classList.remove('is-drop'); });

    // Keyboard
    cat.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 64 : 16;
      const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
      if (moves[e.key]) {
        e.preventDefault();
        const p = pos();
        place(p.x + moves[e.key][0], p.y + moves[e.key][1]);
        save();
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        cat.classList.add('is-meow');
        clearTimeout(meowTimer);
        meowTimer = setTimeout(() => cat.classList.remove('is-meow'), 900);
      }
    });

    // Jaga kucing tetap di dalam layar saat ukuran jendela berubah
    // Keep the cat on screen when the window is resized
    window.addEventListener('resize', () => {
      const s = store.get(key);
      if (s && typeof s.rx === 'number') place(s.rx * maxX(), s.ry * maxY());
      else { const p = pos(); place(p.x, p.y); }
    });

    // ---------------------------------------------------------
    // JALAN-JALAN SENDIRI: kucing berjalan bebas atas/bawah/kiri/kanan,
    // sesekali berhenti & duduk diam. Diam saat diangkat (drag).
    // WANDERING: the cat walks freely up/down/left/right and sometimes
    // stops to sit still. Pauses while being dragged.
    // ---------------------------------------------------------
    const SPEED = 58;          // GANTI DI SINI: kecepatan jalan / walking speed (px per detik)
    const WALK_S = [1.5, 4];   // lama sekali jalan / one walk (s)
    const SIT_S = [2.5, 6];    // lama duduk / one sit (s)
    const SIT_CHANCE = 0.4;    // peluang duduk setelah jalan / chance to sit after a walk
    const DIRS = { right: [1, 0], left: [-1, 0], down: [0, 1], up: [0, -1] };
    const rand = (a, b) => a + Math.random() * (b - a);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let mode = 'sit', dir = 'right', timeLeft = rand(1, 3) + i * 1.5, wasDrag = false, last = performance.now();

    const startWalk = () => {
      const p = pos();
      const room = { right: maxX() - p.x, left: p.x, down: maxY() - p.y, up: p.y };
      const open = Object.keys(DIRS).filter((d) => room[d] > 80);
      const pool = open.length ? open : Object.keys(DIRS);
      dir = pool[Math.floor(Math.random() * pool.length)];
      // Kadang sengaja menghampiri kucing satu lagi / sometimes head for the other cat on purpose
      const other = document.getElementById(cat.id === 'catBlack' ? 'catWhite' : 'catBlack');
      if (other && Math.random() < 0.3) {
        const dx = (parseFloat(other.style.left) || 0) - p.x, dy = (parseFloat(other.style.top) || 0) - p.y;
        dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      }
      mode = 'walk';
      timeLeft = rand(WALK_S[0], WALK_S[1]);
    };
    const startSit = () => { mode = 'sit'; timeLeft = rand(SIT_S[0], SIT_S[1]); };

    const wander = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (drag) {
        wasDrag = true;
        cat.classList.remove('is-walking');
      } else {
        if (wasDrag) { wasDrag = false; startSit(); } // habis dijatuhkan: duduk sebentar / after a drop: sit a moment
        if (cat._hold > 0) {
          // Lagi "bermesraan" dengan kucing lain: diam di tempat, lalu pergi menjauh
          // Busy being cute with the other cat: stay put, then wander off
          cat._hold -= dt;
          if (cat._hold <= 0) {
            cat.classList.remove('is-happy');
            if (cat._away) { dir = cat._away; cat._away = null; mode = 'walk'; timeLeft = rand(2, 3.5); }
            else startSit();
          }
        } else if (!reduce.matches) {
          timeLeft -= dt;
          if (mode === 'walk') {
            const p = pos(), [dx, dy] = DIRS[dir];
            const nx = p.x + dx * SPEED * dt, ny = p.y + dy * SPEED * dt;
            const hitEdge = nx <= 0 || nx >= maxX() || ny <= 0 || ny >= maxY();
            place(nx, ny);
            if (hitEdge || timeLeft <= 0) { if (Math.random() < SIT_CHANCE) startSit(); else startWalk(); }
          } else if (timeLeft <= 0) {
            startWalk();
          }
        }
        cat.classList.toggle('is-walking', mode === 'walk' && !(cat._hold > 0) && !reduce.matches && !cat.classList.contains('is-drop'));
      }
      requestAnimationFrame(wander);
    };
    requestAnimationFrame(wander);
  });
});

// =========================================================
// GAMING — skin Minecraft muncul / sembunyi saat ikon Minecraft diklik
// GAMING — the Minecraft skin shows / hides when the Minecraft icon is clicked
// =========================================================
document.addEventListener('DOMContentLoaded', () => {
  const btn = document.getElementById('mcToggle');
  const skin = document.getElementById('mcSkin');
  if (!btn || !skin) return;
  btn.addEventListener('click', () => {
    const show = skin.hidden;
    skin.hidden = !show;
    btn.setAttribute('aria-expanded', show ? 'true' : 'false');
    skin.classList.remove('is-pop');
    if (show) { void skin.offsetWidth; skin.classList.add('is-pop'); }
  });
});

// =========================================================
// DUA KUCING BERTEMU — kalau saling dekat: berhenti, loncat-loncat senang,
// mengeong bareng, hati-hati pixel melayang, lalu pergi ke arah berlawanan.
// TWO CATS MEET — when they get close: stop, hop happily, meow together,
// pixel hearts float up, then wander off in opposite directions.
// =========================================================
document.addEventListener('DOMContentLoaded', () => {
  const a = document.getElementById('catBlack');
  const b = document.getElementById('catWhite');
  if (!a || !b) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const NEAR = 78;         // GANTI DI SINI: jarak "dekat" / "close" distance (px, antar titik tengah)
  const COOLDOWN_MS = 9000; // jeda sebelum bisa bermesraan lagi / pause before they can do it again
  const HOLD_S = 2.8;      // lama bermesraan / how long it lasts (s)
  let cooldownUntil = performance.now() + 4000;

  const heartSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 7 6" shape-rendering="crispEdges">' +
    '<path fill="#14101a" d="M1 0h2v1h1V0h2v1h1v2H6v1H5v1H4v1H3V5H2V4H1V3H0V1h1z"/>' +
    '<path fill="#ff6f9c" d="M1 1h1v1h1V1h1v1h1V1h1v1H5v1H4v1H3V3H2V2H1z"/></svg>';
  const heartUrl = `url("data:image/svg+xml,${encodeURIComponent(heartSvg)}")`;

  function popHeart(x, y, delay) {
    const h = document.createElement('i');
    h.className = 'cat-heart';
    h.style.left = x + 'px';
    h.style.top = y + 'px';
    h.style.backgroundImage = heartUrl;
    h.style.animationDelay = delay + 's';
    document.body.appendChild(h);
    setTimeout(() => h.remove(), 1700 + delay * 1000);
  }

  const center = (el) => ({
    x: (parseFloat(el.style.left) || 0) + 32,
    y: (parseFloat(el.style.top) || 0) + 32
  });
  const busy = (el) => el.classList.contains('is-dragging') || el._hold > 0;

  function check(now) {
    if (now > cooldownUntil && !busy(a) && !busy(b)) {
      const ca = center(a), cb = center(b);
      if (Math.hypot(ca.x - cb.x, ca.y - cb.y) < NEAR) {
        cooldownUntil = now + COOLDOWN_MS;
        const leftOne = ca.x <= cb.x ? a : b, rightOne = leftOne === a ? b : a;
        [a, b].forEach((c) => {
          c._hold = HOLD_S;
          c.classList.remove('is-walking');
          c.classList.add('is-happy');
        });
        leftOne._away = 'left';
        rightOne._away = 'right';
        a.dataset.say = 'meow!'; b.dataset.say = 'mew~';
        [a, b].forEach((c) => c.classList.add('is-meow'));
        setTimeout(() => [a, b].forEach((c) => c.classList.remove('is-meow')), 1400);
        const mx = (ca.x + cb.x) / 2 - 12, my = Math.min(ca.y, cb.y) - 70; // di atas balon "meow" / above the meow bubbles
        popHeart(mx - 14, my, 0);
        popHeart(mx + 10, my - 6, 0.45);
        popHeart(mx - 2, my - 2, 0.9);
        popHeart(mx + 18, my + 4, 1.4);
      }
    }
    requestAnimationFrame(check);
  }
  requestAnimationFrame(check);
});
