/**
 * lessons.js
 * Pelajaran "Lab Imun" yang muncul setiap kali satu level dimenangkan.
 * Urutannya mengikuti urutan pertahanan tubuh yang sebenarnya:
 *   level 1-4  : benteng tubuh & penjaga pertama  (imunitas bawaan)
 *   level 5-8  : bala bantuan & pembawa pesan     (bawaan -> adaptif)
 *   level 9-12 : pasukan khusus & ingatan         (imunitas adaptif)
 *
 * Tiap langkah punya `actors` (gambar) dan `text`. Jenis gambar:
 *   { hero, frame } sprite sel imun | { germ } patogen | { icon } ikon pixel (lihat LESSON_ICONS)
 */

export const LESSON_STAGES = {
  1: 'BENTENG & PENJAGA PERTAMA',
  2: 'BALA BANTUAN DATANG',
  3: 'PASUKAN KHUSUS & INGATAN'
};

const hero = (h, frame, label) => ({ hero: h, frame, label });
const germ = (g, label) => ({ germ: g, label });
const icon = (i, label) => ({ icon: i, label });

export const LESSONS = {
  1: {
    title: 'Kulit, Benteng Pertama',
    steps: [
      { actors: [germ('staph_aureus', 'Bakteri'), icon('wall', 'Kulit')],
        text: 'Sebelum sel imun bertarung, tubuh sudah punya benteng: kulit. Lapisan luarnya kuat, kering, dan sedikit asam, jadi sulit ditembus bakteri.' },
      { actors: [germ('staph_aureus', 'Bakteri'), icon('wound', 'Luka')],
        text: 'Saat kulit tergores, benteng itu berlubang. Bakteri yang biasa hidup di permukaan kulit bisa masuk ke jaringan di bawahnya.' },
      { actors: [icon('platelet', 'Trombosit'), icon('wall', 'Luka tertutup')],
        text: 'Trombosit (keping darah) dan benang fibrin segera menyumbat luka. Sel imun di sekitar luka lalu membersihkan kuman yang terlanjur masuk.' }
    ],
    real: 'Karena itu luka perlu dicuci dengan air mengalir dan sabun: makin sedikit kuman yang masuk, makin ringan tugas sel imunmu.'
  },
  2: {
    title: 'Lendir, Silia & Alarm Virus',
    steps: [
      { actors: [germ('rhinovirus', 'Virus pilek'), icon('mucus', 'Lendir')],
        text: 'Saluran napas dilapisi lendir yang lengket. Debu, bakteri, dan virus yang terhirup banyak yang terjebak di sini.' },
      { actors: [icon('cilia', 'Silia'), icon('mucus', 'Lendir kotor')],
        text: 'Rambut-rambut sangat kecil bernama silia bergerak seperti eskalator, mendorong lendir ke tenggorokan. Batuk dan bersin membantu mengeluarkannya.' },
      { actors: [icon('infected', 'Sel terinfeksi'), icon('signal', 'Interferon'), icon('cell', 'Sel tetangga')],
        text: 'Kalau virus berhasil masuk ke sebuah sel, sel itu melepas sinyal bernama interferon. Sel tetangga jadi bersiap sehingga virus lebih sulit berkembang biak.' }
    ],
    real: 'Tutup mulut dengan siku saat bersin, supaya virus yang kamu keluarkan tidak masuk ke saluran napas orang lain.'
  },
  3: {
    title: 'Mengenali Musuh',
    steps: [
      { actors: [germ('escherichia_coli', 'Bakteri'), icon('acid', 'Asam lambung')],
        text: 'Asam lambung membunuh banyak kuman yang ikut tertelan. Tetapi sebagian bakteri bisa lolos, apalagi kalau jumlahnya sangat banyak.' },
      { actors: [hero('macrophage', 'normal', 'Makrofag'), icon('search', 'Reseptor'), germ('escherichia_coli', 'Ciri kuman')],
        text: 'Bagaimana sel imun tahu mana musuh? Di permukaannya ada reseptor yang mengenali ciri khas kuman, misalnya bahan dinding sel bakteri yang tidak dimiliki sel manusia.' },
      { actors: [hero('macrophage', 'skill', 'Makrofag'), icon('signal', 'Sitokin')],
        text: 'Begitu kuman dikenali, sel imun menyalakan alarm berupa zat kimia bernama sitokin untuk memanggil bantuan.' }
    ],
    real: 'Cuci tangan sebelum makan. Kuman yang tidak tertelan tidak perlu dilawan.'
  },
  4: {
    title: 'Makrofag, Si Pemakan Kuman',
    steps: [
      { actors: [hero('macrophage', 'attack', 'Makrofag'), germ('escherichia_coli', 'Bakteri')],
        text: 'Makrofag tinggal di jaringan tubuh sebagai penjaga. Saat bertemu kuman, ia memeluk lalu menelannya. Proses ini disebut fagositosis.' },
      { actors: [icon('bubble', 'Fagosom'), icon('acid', 'Lisosom')],
        text: 'Kuman terkurung dalam kantong bernama fagosom. Kantong ini bergabung dengan lisosom yang berisi enzim, lalu kuman dihancurkan.' },
      { actors: [hero('macrophage', 'happy', 'Makrofag'), icon('antigen', 'Antigen')],
        text: 'Potongan kuman yang disebut antigen dipajang di permukaan makrofag. Potongan ini akan membantu sel T mengenali musuh di tahap berikutnya.' }
    ],
    real: 'Makrofag juga petugas kebersihan: ia memakan sel tubuh yang sudah tua atau mati.'
  },
  5: {
    title: 'Neutrofil, Pasukan Tercepat',
    steps: [
      { actors: [hero('neutrophil', 'walk', 'Neutrofil'), hero('neutrophil', 'walk', 'Neutrofil'), germ('staph_aureus', 'Bakteri')],
        text: 'Neutrofil adalah sel darah putih yang paling banyak. Mengikuti jejak sinyal kimia, mereka berdatangan dari darah ke tempat infeksi dalam hitungan jam.' },
      { actors: [hero('neutrophil', 'attack', 'Neutrofil'), germ('staph_aureus', 'Bakteri')],
        text: 'Neutrofil menelan bakteri dan melepaskan butiran berisi zat pembunuh kuman.' },
      { actors: [hero('neutrophil', 'ult', 'Neutrofil'), icon('net', 'Jaring NET'), germ('staph_aureus', 'Terjebak')],
        text: 'Sebagian neutrofil menebar jaring dari DNA miliknya sendiri, disebut NET, untuk menjerat bakteri. Umur neutrofil pendek, dan banyak yang mati setelah bertarung.' }
    ],
    real: 'Nanah pada luka sebagian besar terdiri dari neutrofil yang mati, bakteri, dan sisa jaringan.'
  },
  6: {
    title: 'Peradangan: Jalan bagi Bantuan',
    steps: [
      { actors: [icon('signal', 'Sitokin'), icon('vessel', 'Pembuluh darah')],
        text: 'Sinyal alarm membuat pembuluh darah di dekat infeksi melebar. Darah mengalir lebih banyak, jadi daerah itu terlihat merah dan terasa hangat.' },
      { actors: [icon('vessel', 'Dinding pembuluh'), hero('neutrophil', 'walk', 'Neutrofil')],
        text: 'Dinding pembuluh menjadi lebih renggang. Neutrofil menempel, menggelinding, lalu menyelinap keluar menuju infeksi. Cairan ikut keluar, jadi bagian itu bengkak.' },
      { actors: [icon('fever', 'Demam'), germ('influenza', 'Virus')],
        text: 'Sitokin juga bisa memberi tahu otak untuk menaikkan suhu tubuh. Demam ringan membantu sel imun bekerja dan menghambat sebagian kuman.' }
    ],
    real: 'Demam tinggi atau yang tidak kunjung turun tetap berbahaya. Beri tahu orang tua dan periksa ke dokter.'
  },
  7: {
    title: 'Sel Dendritik, Pembawa Pesan',
    steps: [
      { actors: [icon('dendritic', 'Sel dendritik'), germ('streptococcus', 'Bakteri')],
        text: 'Kadang penjaga pertama tidak cukup. Sel dendritik mengambil contoh kuman, seperti detektif mengumpulkan barang bukti.' },
      { actors: [icon('dendritic', 'Sel dendritik'), icon('antigen', 'Antigen'), icon('node', 'Kelenjar getah bening')],
        text: 'Ia membawa potongan kuman (antigen) ke kelenjar getah bening, tempat berkumpulnya sel T dan sel B.' },
      { actors: [icon('dendritic', 'Sel dendritik'), icon('antigen', 'Antigen'), hero('t_cell', 'levelup', 'Sel T')],
        text: 'Di sana antigen ditunjukkan ke banyak sel T. Hanya sel T yang reseptornya cocok yang aktif, lalu ia memperbanyak diri menjadi pasukan besar.' }
    ],
    real: 'Kelenjar di leher bisa membengkak saat kamu sakit, karena sel-sel imun sedang sibuk memperbanyak diri di dalamnya.'
  },
  8: {
    title: 'Sel T Sitotoksik, Pemburu Virus',
    steps: [
      { actors: [germ('sars_cov_2', 'Virus'), icon('infected', 'Sel terinfeksi')],
        text: 'Virus tidak bisa berkembang biak sendiri. Ia masuk ke sel tubuh dan memakai sel itu sebagai pabrik virus baru. Di dalam sel, virus sulit dijangkau antibodi.' },
      { actors: [icon('infected', 'Sel terinfeksi'), icon('antigen', 'Potongan virus'), hero('t_cell', 'normal', 'Sel T CD8+')],
        text: 'Sel yang terinfeksi memajang potongan virus di permukaannya. Sel T sitotoksik (CD8+) memeriksa sel satu per satu dan mengenali tanda itu.' },
      { actors: [hero('t_cell', 'attack', 'Sel T CD8+'), icon('granule', 'Perforin & granzim'), icon('infected', 'Sel terinfeksi')],
        text: 'Sel T melepas perforin yang membuat lubang dan granzim yang masuk ke dalam. Sel terinfeksi lalu mati secara teratur (apoptosis) bersama pabrik virusnya.' }
    ],
    real: 'Di tubuh, sel T butuh beberapa hari untuk siap bertempur. Karena itu kita perlu istirahat saat sakit flu.'
  },
  9: {
    title: 'Sel T Helper, Sang Komandan',
    steps: [
      { actors: [icon('helper', 'Sel T helper'), icon('antigen', 'Antigen')],
        text: 'Sel T helper (CD4+) biasanya tidak membunuh kuman secara langsung. Setelah mengenali antigen, ia menjadi pengatur pasukan.' },
      { actors: [icon('helper', 'Sel T helper'), icon('signal', 'Sitokin'), hero('macrophage', 'levelup', 'Makrofag')],
        text: 'Lewat sitokin, sel T helper membuat makrofag lebih kuat menghancurkan kuman yang sudah ditelannya.' },
      { actors: [icon('helper', 'Sel T helper'), hero('b_cell', 'levelup', 'Sel B'), hero('t_cell', 'levelup', 'Sel T CD8+')],
        text: 'Ia juga membantu sel B membuat antibodi yang lebih cocok, dan mendukung sel T sitotoksik.' }
    ],
    real: 'Virus HIV menyerang sel T helper. Tanpa pengobatan, tubuh kehilangan komandannya dan jadi mudah terkena infeksi lain.'
  },
  10: {
    title: 'Sel B & Antibodi',
    steps: [
      { actors: [hero('b_cell', 'normal', 'Sel B'), icon('antigen', 'Antigen')],
        text: 'Setiap sel B punya reseptor dengan bentuk berbeda. Sel B yang cocok dengan antigen kuman akan aktif dan memperbanyak diri.' },
      { actors: [hero('b_cell', 'attack', 'Sel plasma'), icon('antibody', 'Antibodi'), icon('antibody', 'Antibodi')],
        text: 'Sebagian berubah menjadi sel plasma, pabrik yang bisa melepas ribuan antibodi per detik. Antibodi berbentuk seperti huruf Y.' },
      { actors: [icon('antibody', 'Antibodi'), germ('sars_cov_2', 'Virus'), icon('antibody', 'Antibodi')],
        text: 'Antibodi menempel pada virus sehingga virus tidak bisa masuk ke sel. Ini disebut netralisasi. Antibodi juga menandai kuman agar mudah dimakan.' }
    ],
    real: 'Pada infeksi pertama, antibodi baru banyak terbentuk setelah sekitar 1-2 minggu.'
  },
  11: {
    title: 'Kerja Sama Menembus Kapsul',
    steps: [
      { actors: [germ('streptococcus', 'Bakteri'), icon('wall', 'Sawar darah-otak')],
        text: 'Otak dilindungi sawar darah-otak, dinding pembuluh yang sangat rapat. Otak juga punya penjaga sendiri bernama mikroglia, kerabat makrofag.' },
      { actors: [icon('capsule', 'Bakteri berkapsul'), hero('macrophage', 'hurt', 'Makrofag')],
        text: 'Streptococcus pneumoniae memakai kapsul licin sehingga sulit ditelan makrofag dan neutrofil.' },
      { actors: [icon('antibody', 'Antibodi'), icon('complement', 'Komplemen'), icon('capsule', 'Tertandai'), hero('macrophage', 'attack', 'Makrofag')],
        text: 'Antibodi dan protein komplemen menempel pada kapsul seperti gagang pegangan. Kuman yang tertandai jadi mudah ditangkap. Proses ini disebut opsonisasi.' }
    ],
    real: 'Vaksin pneumokokus melatih tubuh membuat antibodi terhadap kapsul ini sebelum bakterinya datang.'
  },
  12: {
    title: 'Sel Memori & Kemenangan Akhir',
    steps: [
      { actors: [hero('macrophage', 'ult', 'Makrofag'), hero('neutrophil', 'ult', 'Neutrofil'), hero('t_cell', 'ult', 'Sel T'), hero('b_cell', 'ult', 'Sel B')],
        text: 'Tidak ada satu sel yang menang sendirian. Penjaga pertama menahan kuman, pembawa pesan memanggil bantuan, lalu pasukan khusus menyelesaikannya.' },
      { actors: [icon('calm', 'Sel T regulator'), hero('t_cell', 'idle', 'Sel T')],
        text: 'Setelah kuman hilang, sel T regulator membantu menenangkan pasukan. Kalau respons imun terlalu besar dan tidak terkendali, organ tubuh sendiri bisa rusak, seperti pada sepsis.' },
      { actors: [icon('memory', 'Sel memori'), germ('staph_aureus', 'Kuman yang sama')],
        text: 'Sebagian sel T dan sel B menjadi sel memori. Jika kuman yang dikenalnya datang lagi, tubuh bisa melawan lebih cepat dan lebih kuat. Vaksin melatih ingatan ini tanpa harus sakit dulu.' }
    ],
    real: 'MRSA kebal terhadap banyak antibiotik. Minum antibiotik hanya sesuai resep dokter, supaya tidak makin banyak bakteri yang kebal.'
  }
};

/* Ikon pixel 12x12: tiap huruf = satu warna, titik = kosong */
export const LESSON_PALETTE = {
  k: '#0b0524', w: '#ffffff', r: '#ff4f7e', p: '#ff9dbc', y: '#ffd23f', o: '#f08a2c',
  g: '#2ff3a0', d: '#1d8f53', b: '#5fbcf3', n: '#2069b3', v: '#a98bff', u: '#5d39b8', s: '#f2b48c', t: '#c97a52'
};
export const LESSON_ICONS = {
  wall: ['ssstsssstsss', 'ssstsssstsss', 'tttttttttttt', 'stsssstsssst', 'stsssstsssst', 'tttttttttttt', 'ssstsssstsss', 'ssstsssstsss', 'tttttttttttt', 'stsssstsssst', 'stsssstsssst', 'tttttttttttt'],
  wound: ['ssstr..rtsss', 'ssstr..rtsss', 'ttttr..rtttt', 'stssr..rssst', 'stsssr..rsst', 'ttttr..rtttt', 'ssstr..rtsss', 'sssr..rstsss', 'tttr..rttttt', 'stssr..rssst', 'stssrrrrssst', 'tttttttttttt'],
  platelet: ['............', '.yy......yy.', '.yyyy..yyyy.', '..yyooooyy..', '..yowwooyy..', '.yyowooooyy.', '.yyooooooyy.', '..yyooooyy..', '..yyyyyyyy..', '.yyy.yy.yyy.', '.yy......yy.', '............'],
  mucus: ['............', '..gggggggg..', '.gggggggggg.', 'gggwwggggggg', 'ggwwgggkgggg', 'gggggggggggg', 'ggkggggggggg', 'gggggggggwgg', 'gggdgggdgggg', '.gg.dgg.dgg.', '.g...g...g..', '.....g......'],
  cilia: ['.p..p..p..p.', '..p..p..p..p', '..p..p..p..p', '.p..p..p..p.', '.p..p..p..p.', 'p..p..p..p..', 'p..p..p..p..', 'rrrrrrrrrrrr', 'rpprpprpprpp', 'rpkrpkrpkrpk', 'rpprpprpprpp', 'rrrrrrrrrrrr'],
  signal: ['............', '.y.......y..', '.....yy.....', '.....yy...y.', '..yy........', '..yy..oo.yy.', '......oo.yy.', '.y..........', '....yy...y..', '....yy......', '.y.....yy...', '.......yy...'],
  cell: ['............', '...bbbbbb...', '..bbbbbbbb..', '.bbwbbbbbbb.', '.bwbbnnbbbb.', '.bbbnnnnbbb.', '.bbbnnnnbbb.', '.bbbbnnbbbb.', '.bbbbbbbbbb.', '..bbbbbbbb..', '...bbbbbb...', '............'],
  infected: ['............', '...bbbbbb...', '..bbbbbrbb..', '.bbrbbrrrbb.', '.brrrbbrbbb.', '.bbrbnnbbbb.', '.bbbnnnnbrb.', '.bbbbnnbrrr.', '.bbbrbbbbrb.', '..brrrbbbb..', '...brbbbb...', '............'],
  acid: ['.....gg.....', '.....gg.....', '....gggg....', '....gggg....', '...gggggg...', '..gggggggg..', '..gwgggggg..', '.ggwggggggg.', '.gggwgggggg.', '..ggggggdg..', '...ggggdg...', '....gggg....'],
  search: ['...bbbb.....', '..bwwwwb....', '.bwwwwwwb...', '.bwwrwwwb...', '.bwrrrwwb...', '.bwwrwwwb...', '..bwwwwb....', '...bbbbyy...', '.......yyy..', '........yyy.', '.........yy.', '............'],
  bubble: ['............', '...vvvvvv...', '..v......v..', '.v..dddd..v.', '.v.dggggd.v.', '.v.dgkggd.v.', '.v.dggkgd.v.', '.v..dddd..v.', '.v........v.', '..v......v..', '...vvvvvv...', '............'],
  antigen: ['............', '............', '....rrrr....', '...rrpprr...', '...rprrpr...', '...rrpprr...', '....rrrr....', '.....yy.....', '.....yy.....', '....yyyy....', '...yy..yy...', '............'],
  net: ['v...v...v..v', '.v.v.v.v.vv.', '..v...v...v.', '.v.v.v.v.v.v', 'v...v...v...', '.v.v.v.v.v.v', '..v...v...v.', '.v.v.v.v.v.v', 'v...v...v...', '.v.v.v.v.v.v', '..v...v...v.', '.v.v.v.v.v.v'],
  vessel: ['rrrrrrrrrrrr', 'pppppppppppp', '............', '..rr....rr..', '.rppr..rppr.', '..rr....rr..', '.....rr.....', '....rppr....', '.....rr.....', '............', 'pppppppppppp', 'rrrrrrrrrrrr'],
  fever: ['.....ww.....', '....w..w....', '....w..ww...', '....wrrw....', '....wrrww...', '....wrrw....', '....wrrww...', '....wrrw....', '...wrrrrw...', '...wrrrrw...', '...wrrrrw...', '....wwww....'],
  dendritic: ['y....y....y.', '.y...y...y..', '..y.yyy.y...', '...yyyyy....', '..yyoooyy...', 'yyyookooyyyy', '..yyoooyy...', '...yyyyy....', '..y.yyy.y...', '.y...y...y..', 'y....y....y.', '............'],
  node: ['............', '...gggggg...', '..gddddddg..', '.gdbbddvvdg.', '.gdbbddvvdg.', '.gddddddddg.', '.gdvvddbbdg.', '.gdvvddbbdg.', '..gddddddg..', '...gggggg...', '.....gg.....', '.....gg.....'],
  granule: ['............', '..oo........', '.oyyo...oo..', '.oyyo..oyyo.', '..oo...oyyo.', '........oo..', '....oo......', '...oyyo.....', '...oyyo..oo.', '....oo..oyyo', '........oyyo', '.........oo.'],
  helper: ['.....y......', '....yyy.....', '..yyyyyyy...', '...gggggg...', '..gggggggg..', '.gggkggkggg.', '.gggkggkggg.', '.gggggggggg.', '.ggggkkgggg.', '..gggggggg..', '...gggggg...', '............'],
  antibody: ['pp........pp', 'rpp......ppr', '.rpp....ppr.', '..rpp..ppr..', '...rppppr...', '....rppr....', '.....rp.....', '.....rp.....', '.....rp.....', '.....rp.....', '.....rp.....', '............'],
  capsule: ['............', '..wwwwwwww..', '.w........w.', 'w..vv..vv..w', 'w.vuuvvuuv.w', 'w.vuuvvuuv.w', 'w.vuuvvuuv.w', 'w..vv..vv..w', '.w........w.', '..wwwwwwww..', '............', '............'],
  complement: ['............', '...bb..bb...', '..bnnbbnnb..', '..bnnbbnnb..', '...bb..bb...', '.bb......bb.', 'bnnb....bnnb', 'bnnb....bnnb', '.bb......bb.', '....bbbb....', '....bnnb....', '.....bb.....'],
  calm: ['............', '...bbbbbb...', '..bbbbbbbb..', '.bbbbbbbbbb.', '.bkkbbbbkkb.', '.bbbbbbbbbb.', '.bbbbbbbbbb.', '.bbkbbbbkbb.', '.bbbkkkkbbb.', '..bbbbbbbb..', '...bbbbbb...', '............'],
  memory: ['............', '.yyyyyyyyyy.', '.yvvvvvvvvy.', '.yvvwwwwvvy.', '.yvvwvvwvvy.', '.yvvvvwwvvy.', '.yvvvwwvvvy.', '..yvvvvvvy..', '..yvvwwvvy..', '...yvvvvy...', '....yyyy....', '............']
};
