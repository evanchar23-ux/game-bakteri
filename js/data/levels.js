/**
 * levels.js
 * Daftar level Mode Arcade: 3 dunia x 4 level. Level ke-4 tiap dunia selalu melawan bos.
 *
 * Tiap level memakai arena & hazard organ dari organs.js, tetapi punya gelombang sendiri.
 *   power     : pengali darah kuman biasa
 *   bossPower : pengali darah bos (bos di level awal lebih lemah)
 *   noSwarm   : true = tidak ada serbuan mendadak (untuk level pengenalan)
 * Tingkat kesulitan (Mudah/Sedang/Sulit) tetap berlaku di atas angka-angka ini.
 */

export const WORLDS = [
  { id: 1, name: 'GERBANG TUBUH', color: '#2ff3a0' },
  { id: 2, name: 'JALUR DALAM', color: '#ffd23f' },
  { id: 3, name: 'MARKAS KUMAN', color: '#ff4f9a' }
];

const e = (type, count) => ({ type, count });

export const LEVELS = [
  // --- DUNIA 1 ---
  {
    id: 1, world: 1, organ: 'skin', title: 'Luka Kecil', noSwarm: true, power: 0.8,
    desc: 'Lutut tergores! Bakteri kulit mencoba masuk lewat luka. Level pemanasan.',
    waves: [
      { title: 'Kuman di Permukaan Luka', enemies: [e('staph_aureus', 6)], spawnInterval: 1.4 },
      { title: 'Bakteri Mulai Masuk', enemies: [e('staph_aureus', 7), e('rhinovirus', 3)], spawnInterval: 1.2 }
    ]
  },
  {
    id: 2, world: 1, organ: 'lungs', title: 'Bersin Pertama', noSwarm: true, power: 0.9,
    desc: 'Virus pilek masuk lewat hidung. Kecil, tapi gerakannya cepat!',
    waves: [
      { title: 'Virus Pilek Datang', enemies: [e('rhinovirus', 9)], spawnInterval: 1.2 },
      { title: 'Pilek Bertambah Parah', enemies: [e('rhinovirus', 7), e('influenza', 5)], spawnInterval: 1.1 }
    ]
  },
  {
    id: 3, world: 1, organ: 'stomach', title: 'Salah Makan', power: 0.95,
    desc: 'Jajanan kotor membawa bakteri ke lambung. Awas serbuan mendadak!',
    waves: [
      { title: 'Makanan Tercemar', enemies: [e('staph_aureus', 6), e('escherichia_coli', 4)], spawnInterval: 1.2 },
      { title: 'Perut Mulai Mulas', enemies: [e('escherichia_coli', 8), e('staph_aureus', 5)], spawnInterval: 1.1 }
    ]
  },
  {
    id: 4, world: 1, organ: 'gut', title: 'Raksasa Usus', power: 1, bossPower: 0.45,
    desc: 'BOS PERTAMA! E. coli raksasa menguasai usus. Kalahkan pasukannya dulu.',
    waves: [
      { title: 'Pasukan E. coli', enemies: [e('escherichia_coli', 7), e('rhinovirus', 5)], spawnInterval: 1.1 },
      { title: 'Bos E. coli', enemies: [e('escherichia_coli', 6), e('staph_aureus', 3)], boss: 'boss_e_coli', spawnInterval: 1.1 }
    ]
  },

  // --- DUNIA 2 ---
  {
    id: 5, world: 2, organ: 'skin', title: 'Koloni Anggur', power: 1.05,
    desc: 'Staphylococcus berkumpul seperti buah anggur. Hancurkan sebelum menyebar.',
    waves: [
      { title: 'Koloni Pertama', enemies: [e('staph_aureus', 9), e('streptococcus', 3)], spawnInterval: 1.1 },
      { title: 'Koloni Membesar', enemies: [e('staph_aureus', 11), e('streptococcus', 5)], spawnInterval: 1 }
    ]
  },
  {
    id: 6, world: 2, organ: 'bloodstream', title: 'Arus Deras', power: 1.05,
    desc: 'Kuman menumpang aliran darah. Arusnya ikut mendorong mereka!',
    waves: [
      { title: 'Kuman di Aliran Darah', enemies: [e('influenza', 10), e('streptococcus', 4)], spawnInterval: 1.1 },
      { title: 'Virus Berduri', enemies: [e('influenza', 8), e('sars_cov_2', 5)], spawnInterval: 1 }
    ]
  },
  {
    id: 7, world: 2, organ: 'stomach', title: 'Hujan Asam', power: 1.1,
    desc: 'Bakteri tahan banting bertahan di lautan asam. Tiga gelombang berturut-turut!',
    waves: [
      { title: 'Penyusup Lambung', enemies: [e('escherichia_coli', 8), e('staph_aureus', 4)], spawnInterval: 1.1 },
      { title: 'Bertahan dari Asam', enemies: [e('escherichia_coli', 9), e('streptococcus', 5)], spawnInterval: 1 },
      { title: 'Serangan Terakhir', enemies: [e('escherichia_coli', 9), e('streptococcus', 7)], spawnInterval: 0.95 }
    ]
  },
  {
    id: 8, world: 2, organ: 'lungs', title: 'Raja Berduri', power: 1.1, bossPower: 0.7,
    desc: 'BOS KEDUA! SARS-CoV-2 raksasa menembakkan duri ke segala arah.',
    waves: [
      { title: 'Pengawal Virus', enemies: [e('influenza', 9), e('sars_cov_2', 4)], spawnInterval: 1.05 },
      { title: 'Kabut Virus', enemies: [e('influenza', 9), e('sars_cov_2', 6)], spawnInterval: 1 },
      { title: 'Raja Berduri', enemies: [e('influenza', 6), e('sars_cov_2', 5)], boss: 'boss_sars_cov_2', spawnInterval: 1 }
    ]
  },

  // --- DUNIA 3 ---
  {
    id: 9, world: 3, organ: 'gut', title: 'Usus Berontak', power: 1.15,
    desc: 'Tiga jenis bakteri menyerang bersamaan. Pakai skill di saat yang tepat.',
    waves: [
      { title: 'Bakteri Campuran', enemies: [e('escherichia_coli', 9), e('staph_aureus', 6)], spawnInterval: 1 },
      { title: 'Makin Ramai', enemies: [e('escherichia_coli', 11), e('streptococcus', 6)], spawnInterval: 0.95 },
      { title: 'Usus Penuh Kuman', enemies: [e('escherichia_coli', 11), e('staph_aureus', 7), e('streptococcus', 5)], spawnInterval: 0.9 }
    ]
  },
  {
    id: 10, world: 3, organ: 'lungs', title: 'Napas Terakhir', power: 1.2,
    desc: 'Virus dan bakteri bekerja sama menyerang paru-paru. Jangan sampai terkepung!',
    waves: [
      { title: 'Virus Menyerbu', enemies: [e('influenza', 11), e('sars_cov_2', 5)], spawnInterval: 1 },
      { title: 'Bakteri Menyusul', enemies: [e('streptococcus', 9), e('influenza', 9)], spawnInterval: 0.9 },
      { title: 'Serangan Gabungan', enemies: [e('sars_cov_2', 8), e('streptococcus', 9), e('rhinovirus', 6)], spawnInterval: 0.85 }
    ]
  },
  {
    id: 11, world: 3, organ: 'brain', title: 'Benteng Otak', power: 1.25,
    desc: 'Bakteri menembus benteng terakhir tubuh. Lindungi otak!',
    waves: [
      { title: 'Benteng Ditembus', enemies: [e('streptococcus', 11), e('influenza', 6)], spawnInterval: 1 },
      { title: 'Kuman di Cairan Otak', enemies: [e('streptococcus', 13), e('staph_aureus', 7)], spawnInterval: 0.9 },
      { title: 'Pertahanan Terakhir', enemies: [e('streptococcus', 14), e('sars_cov_2', 7)], spawnInterval: 0.85 }
    ]
  },
  {
    id: 12, world: 3, organ: 'bloodstream', title: 'Bos Terakhir: MRSA', power: 1.25, bossPower: 1,
    desc: 'PERTARUNGAN AKHIR! E. coli raksasa kembali, lalu superbug MRSA yang kebal antibiotik.',
    waves: [
      { title: 'Darah Terinfeksi', enemies: [e('staph_aureus', 11), e('influenza', 7)], spawnInterval: 0.95 },
      { title: 'Racun Menyebar', enemies: [e('sars_cov_2', 8), e('streptococcus', 9)], spawnInterval: 0.9 },
      { title: 'Raksasa Usus Kembali', enemies: [e('escherichia_coli', 9)], boss: 'boss_e_coli', bossPower: 0.5, spawnInterval: 0.9 },
      { title: 'Superbug MRSA', enemies: [e('staph_aureus', 12), e('streptococcus', 6)], boss: 'boss_mrsa', spawnInterval: 0.85 }
    ]
  }
];

export const MAX_STARS = LEVELS.length * 3;
