/**
 * skills.js
 * Skill tambahan tiap sel imun, melengkapi serangan biasa, skill Spasi, dan jurus Q di cells.js:
 *   support : skill pendukung (tombol E), memakai ATP + waktu tunggu
 *   super   : ULTIMATE (tombol R), berubah wujud menjadi versi terkuat. Tanpa biaya, hanya waktu tunggu.
 *   short   : nama pendek untuk tombol skill di layar
 *
 * Wujud super meniru perubahan yang benar-benar dialami sel imun saat diaktifkan.
 */

const svg = (body) => `<svg class="inline-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="16" height="16">${body}</svg>`;

export const SUPER_ICON = svg('<path d="M3 8l4.5 4L12 4l4.5 8L21 8l-2 11H5z" fill="currentColor"/>');

/** Waktu tunggu ultimate (detik): dihitung dari awal level dan setelah wujud super habis */
export const SUPER_COOLDOWN = 20;

export const CELL_SKILLS = {
  macrophage: {
    short: { basic: 'Telan Kuman', tactical: 'Kenali Kuman', ultimate: 'Ledak Enzim' },
    support: {
      id: 'repair', name: 'Bersihkan & Pulihkan', short: 'Pulihkan', atpCost: 35, cooldown: 14,
      icon: svg('<path d="M12 5v14M5 12h14"/>'),
      description: 'Makrofag membersihkan sisa sel mati dan membantu jaringan sembuh: pulih 30% HP dan +8% kesehatan organ.'
    },
    super: {
      name: 'Makrofag Teraktivasi', duration: 12, color: '#ffd23f',
      damage: 2, speed: 1.2, armor: 30, attackRate: 1.3, reach: 1.7, spread: [0, Math.PI],
      description: 'Menelan kuman di segala arah dengan jangkauan lebih jauh, serangan 2x lipat, dan tubuh lebih kebal.',
      fact: 'Di tubuh asli, sinyal interferon-gamma dari sel T mengubah makrofag menjadi makrofag teraktivasi yang jauh lebih kuat menghancurkan kuman.'
    }
  },
  neutrophil: {
    short: { basic: 'Tembak Butir', tactical: 'Jaring NET', ultimate: 'Bom Oksigen' },
    support: {
      id: 'haste', name: 'Lari Kemotaksis', short: 'Lari Cepat', atpCost: 30, cooldown: 11, duration: 4,
      icon: svg('<path d="M4 5l7 7-7 7M12 5l7 7-7 7"/>'),
      description: 'Mengikuti jejak sinyal kimia kuman: gerak 60% dan tembakan 40% lebih cepat selama 4 detik.'
    },
    super: {
      name: 'Neutrofil Siaga Penuh', duration: 12, color: '#2ff3a0',
      damage: 1.5, speed: 1.3, armor: 20, attackRate: 1.3, reach: 1.2, spread: [0, -0.2, 0.2],
      description: 'Menembakkan tiga butir sekaligus, bergerak lebih cepat, dan lebih kebal.',
      fact: 'Di tubuh asli, sitokin membuat neutrofil masuk keadaan siaga (priming) sehingga ledakan zat pembunuh kumannya jauh lebih kuat.'
    }
  },
  b_cell: {
    short: { basic: 'Antibodi', tactical: 'Tandai Kuman', ultimate: 'Gumpalkan' },
    support: {
      id: 'shield', name: 'Perisai Antibodi', short: 'Perisai', atpCost: 35, cooldown: 14, amount: 180,
      icon: svg('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>'),
      description: 'Antibodi mengelilingi sel dan menetralkan serangan: perisai yang menyerap 180 kerusakan.'
    },
    super: {
      name: 'Sel Plasma', duration: 12, color: '#ff7ad1',
      damage: 1.4, speed: 1.1, armor: 25, attackRate: 1.4, reach: 1.2, spread: [0, -0.25, 0.25, -0.5, 0.5],
      description: 'Menjadi pabrik antibodi: menembakkan lima antibodi pengejar sekaligus.',
      fact: 'Di tubuh asli, sel B yang aktif bisa berubah menjadi sel plasma, pabrik yang melepas ribuan antibodi per detik.'
    }
  },
  t_cell: {
    short: { basic: 'Perforin', tactical: 'Lari Kilat', ultimate: 'Perintah Hancur' },
    support: {
      id: 'signal', name: 'Sinyal Interferon-Gamma', short: 'Sinyal IFN', atpCost: 35, cooldown: 12, radius: 280, damage: 90,
      icon: svg('<circle cx="12" cy="12" r="3"/><path d="M6 18a8.5 8.5 0 0 1 0-12M18 6a8.5 8.5 0 0 1 0 12"/>'),
      description: 'Melepas sinyal kimia yang melukai, memperlambat, dan menandai kuman di sekitar.'
    },
    super: {
      name: 'Sel T Efektor Super', duration: 12, color: '#ffaa00',
      damage: 1.8, speed: 1.25, armor: 25, attackRate: 1.3, reach: 1.3, spread: [0, -0.18, 0.18],
      description: 'Melepas tiga tombak perforin sekaligus yang menembus banyak kuman.',
      fact: 'Di tubuh asli, sel T naif yang mengenali antigen memperbanyak diri dan berubah menjadi sel T efektor yang siap membunuh sel terinfeksi.'
    }
  }
};
