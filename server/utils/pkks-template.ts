/**
 * Master Instrumen PKKS Jenjang SMA Tahun 2026 — Cabang Dinas Pendidikan Wilayah II Jawa Tengah
 * Berisi definisi 7 bagian instrumen, 8 opsi fokus Praktik Kinerja, saran bukti Skor 4, dan fungsi kalkulator nilai resmi.
 */

export type PkksSectionCode =
  | 'tugas_satpen'
  | 'praktik_kinerja'
  | 'perilaku_kerja'
  | 'kepribadian'
  | 'sosial'
  | 'profesional'
  | 'kepemimpinan'

export type PkksAspectCode =
  | 'tugas_satpen'
  | 'praktik_kinerja'
  | 'perilaku_kerja'
  | 'model_kompetensi'
  | 'kepemimpinan'

export type SarpraTag = 'rapbs' | 'procurements' | 'items' | 'damages' | 'lab' | 'books' | 'sarpra_all' | null

export interface PkksIndicatorDef {
  code: string
  nomorDisplay: string
  subGroup?: string
  text: string
  saranBukti: string
  sarpraTag?: SarpraTag
}

export interface PkksSectionDef {
  code: PkksSectionCode
  aspectCode: PkksAspectCode
  order: number
  title: string
  shortTitle: string
  description: string
  scoringType: 'single' | 'dual'
  minScore: number
  maxScore: number
  indicators: PkksIndicatorDef[]
}

export interface PraktikKinerjaOptionDef {
  kode: number
  judul: string
  subIndicators: PkksIndicatorDef[]
}

export const PRAKTIK_KINERJA_OPTIONS: PraktikKinerjaOptionDef[] = [
  {
    kode: 1,
    judul: 'Presentasi visi misi sekolah',
    subIndicators: [
      {
        code: 'pk_1_1',
        nomorDisplay: '1',
        text: 'Kepala Sekolah mempresentasikan visi, misi, dan prioritas satuan pendidikan secara konkret, terstruktur, dan mudah dipahami.',
        saranBukti: 'Slide paparan visi-misi sekolah, dokumen penjabaran visi-misi, serta notula rapat sosialisasi.'
      },
      {
        code: 'pk_1_2',
        nomorDisplay: '2',
        text: 'Kepala Sekolah melibatkan audiens secara aktif dan interaktif sepanjang penyampaian visi dan misi sekolah.',
        saranBukti: 'Daftar hadir guru/komite/orang tua, foto atau rekaman sesi diskusi tanya jawab visi-misi.'
      },
      {
        code: 'pk_1_3',
        nomorDisplay: '3',
        text: 'Kepala Sekolah menjelaskan langkah nyata yang dapat dijalankan warga sekolah untuk mewujudkan visi-misi dalam pembelajaran.',
        saranBukti: 'Rencana aksi/pembagian peran warga sekolah dan dokumen program prioritas pendukung visi-misi.'
      }
    ]
  },
  {
    kode: 2,
    judul: 'Presentasi program Sekolah',
    subIndicators: [
      {
        code: 'pk_2_1',
        nomorDisplay: '1',
        text: 'Kepala Sekolah menyampaikan informasi program sekolah secara tepat, jelas, dan berpusat pada peningkatan kualitas pembelajaran.',
        saranBukti: 'Materi paparan program kerja tahunan (RKT/RKAS), brosur/ringkasan program unggulan sekolah.'
      },
      {
        code: 'pk_2_2',
        nomorDisplay: '2',
        text: 'Kepala Sekolah menggunakan data yang relevan (seperti Rapor Pendidikan dan EDS) untuk mendasari efektivitas program.',
        saranBukti: 'Dokumen analisis Rapor Pendidikan, lembar PBD (Perencanaan Berbasis Data), dan daftar hadir rapat program.',
        sarpraTag: 'rapbs'
      },
      {
        code: 'pk_2_3',
        nomorDisplay: '3',
        text: 'Kepala Sekolah menyoroti detail penting pelaksanaan program serta dampaknya terhadap proses belajar peserta didik.',
        saranBukti: 'Notula rapat kerja sekolah, jadwal implementasi program, serta dokumentasi kegiatan bersama warga sekolah.'
      }
    ]
  },
  {
    kode: 3,
    judul: 'Menceritakan praktik baik kepemimpinan pembelajaran',
    subIndicators: [
      {
        code: 'pk_3_1',
        nomorDisplay: '1',
        text: 'Kepala Sekolah menyajikan dokumentasi praktik baik kepemimpinan pembelajaran yang relevan dan berdampak nyata.',
        saranBukti: 'Portofolio/artikel/video dokumentasi praktik baik kepemimpinan dan bukti dampak di sekolah.'
      },
      {
        code: 'pk_3_2',
        nomorDisplay: '2',
        text: 'Kepala Sekolah menceritakan praktik baik secara terstruktur dengan bahasa yang jelas dan mudah dipahami audiens.',
        saranBukti: 'Slide paparan berbagi praktik baik di komunitas belajar sekolah, MGMP, atau MKKS.'
      },
      {
        code: 'pk_3_3',
        nomorDisplay: '3',
        text: 'Kepala Sekolah melibatkan audiens dalam refleksi serta diskusi penerapan praktik baik untuk peningkatan mutu pembelajaran.',
        saranBukti: 'Daftar hadir peserta berbagi praktik baik, notula diskusi, dan umpan balik peserta.'
      }
    ]
  },
  {
    kode: 4,
    judul: 'Memandu perencanaan pembelajaran',
    subIndicators: [
      {
        code: 'pk_4_1',
        nomorDisplay: '1',
        text: 'Kepala Sekolah memandu pertemuan perencanaan program dan pembelajaran dengan melibatkan guru secara aktif.',
        saranBukti: 'Undangan rapat/lokakarya kurikulum, daftar hadir guru, dan dokumentasi foto kegiatan.'
      },
      {
        code: 'pk_4_2',
        nomorDisplay: '2',
        text: 'Kepala Sekolah mengarahkan penyusunan rencana pembelajaran dan dukungan sumber daya berdasarkan data refleksi Rapor Pendidikan.',
        saranBukti: 'Hasil analisis Rapor Pendidikan, dokumen KSP/perangkat ajar, serta sinkronisasi anggaran RAPBS.',
        sarpraTag: 'rapbs'
      },
      {
        code: 'pk_4_3',
        nomorDisplay: '3',
        text: 'Kepala Sekolah merumuskan kesepakatan dan tindak lanjut perencanaan pembelajaran yang siap diterapkan di kelas.',
        saranBukti: 'Notula kesepakatan perencanaan pembelajaran, modul ajar/ATP hasil lokakarya, dan jadwal pendampingan.'
      }
    ]
  },
  {
    kode: 5,
    judul: 'Refleksi pengelolaan kurikulum sekolah',
    subIndicators: [
      {
        code: 'pk_5_1',
        nomorDisplay: '1',
        text: 'Kepala Sekolah memandu warga sekolah merefleksikan pelaksanaan Kurikulum Satuan Pendidikan (KSP) secara berkala.',
        saranBukti: 'Undangan rapat review KSP, daftar hadir tim pengembang kurikulum, dan instrumen evaluasi kurikulum.'
      },
      {
        code: 'pk_5_2',
        nomorDisplay: '2',
        text: 'Kepala Sekolah mengidentifikasi kendala dan tantangan implementasi kurikulum berdasarkan umpan balik guru serta data pembelajaran.',
        saranBukti: 'Rekap umpan balik guru/siswa tentang pelaksanaan kurikulum, notula temuan & kendala.'
      },
      {
        code: 'pk_5_3',
        nomorDisplay: '3',
        text: 'Kepala Sekolah menyusun rencana perbaikan tata kelola kurikulum yang berorientasi pada ketercapaian kompetensi peserta didik.',
        saranBukti: 'Dokumen revisi/penyesuaian KSP, berita acara pengesahan perbaikan kurikulum, dan program tindak lanjut.'
      }
    ]
  },
  {
    kode: 6,
    judul: 'Aktivitas kegiatan komunitas belajar',
    subIndicators: [
      {
        code: 'pk_6_1',
        nomorDisplay: '1',
        text: 'Kepala Sekolah mengomunikasikan tujuan dan manfaat komunitas belajar secara jelas dan sesuai kebutuhan belajar guru.',
        saranBukti: 'SK Komunitas Belajar sekolah, program kerja kombel, dan surat edaran/sosialisasi jadwal rutin.'
      },
      {
        code: 'pk_6_2',
        nomorDisplay: '2',
        text: 'Kepala Sekolah menyertakan data Rapor Pendidikan atau hasil refleksi kelas dalam menggerakkan topik pembahasan komunitas belajar.',
        saranBukti: 'Notula pertemuan kombel yang memuat pembahasan data Rapor Pendidikan/permasalahan kelas.'
      },
      {
        code: 'pk_6_3',
        nomorDisplay: '3',
        text: 'Kepala Sekolah memotivasi guru untuk berbagi praktik baik dan berkolaborasi memecahkan masalah pembelajaran secara berkelanjutan.',
        saranBukti: 'Daftar hadir pertemuan berkala, dokumentasi foto/video sesi berbagi praktik baik, dan hasil karya guru.'
      }
    ]
  },
  {
    kode: 7,
    judul: 'Siklus peningkatan kualitas praktik pembelajaran',
    subIndicators: [
      {
        code: 'pk_7_1',
        nomorDisplay: '1',
        text: 'Kepala Sekolah memandu diskusi persiapan observasi kinerja guru secara terbuka, realistis dan relevan dengan peningkatan kinerja',
        saranBukti: 'SK & jadwal supervisi/observasi kelas, formulir diskusi Pra-Observasi terisi, serta foto/notula persiapan bersama guru.'
      },
      {
        code: 'pk_7_2',
        nomorDisplay: '2',
        text: 'Kepala Sekolah melaksanakan observasi kinerja guru secara efektif dengan menetapkan rating berdasarkan bukti perilaku',
        saranBukti: 'Instrumen observasi pembelajaran terisi lengkap (catatan perilaku faktual guru), daftar hadir, dan dokumentasi observasi.'
      },
      {
        code: 'pk_7_3',
        nomorDisplay: '3',
        text: 'Kepala Sekolah memandu diskusi dan refleksi tindak lanjut secara terbuka dan realistis dengan peningkatan kinerja',
        saranBukti: 'Formulir Pasca-Observasi & refleksi tindak lanjut, catatan coaching/mentoring, dan bukti pelaksanaan perbaikan mengajar.'
      }
    ]
  },
  {
    kode: 8,
    judul: 'Refleksi program pengembangan kompetensi guru',
    subIndicators: [
      {
        code: 'pk_8_1',
        nomorDisplay: '1',
        text: 'Kepala Sekolah memandu diskusi refleksi pelaksanaan program pengembangan kompetensi guru secara terbuka dan objektif.',
        saranBukti: 'Program pengembangan kompetensi (IHT/MGMP/workshop), undangan, daftar hadir, dan dokumentasi refleksi.'
      },
      {
        code: 'pk_8_2',
        nomorDisplay: '2',
        text: 'Kepala Sekolah membicarakan kendala serta tantangan nyata guru dalam menerapkan hasil pengembangan kompetensi di kelas.',
        saranBukti: 'Notula hasil refleksi tantangan guru, rekap kuesioner/evaluasi pasca pelatihan atau diklat PMM.'
      },
      {
        code: 'pk_8_3',
        nomorDisplay: '3',
        text: 'Kepala Sekolah mengevaluasi efektivitas program dan menetapkan rencana tindak lanjut peningkatan kompetensi berkelanjutan.',
        saranBukti: 'Laporan evaluasi program PKB/IHT, rekap sertifikat kompetensi guru, dan rencana program pelatihan berikutnya.'
      }
    ]
  }
]

export const BASE_PKKS_SECTIONS: PkksSectionDef[] = [
  {
    code: 'tugas_satpen',
    aspectCode: 'tugas_satpen',
    order: 1,
    title: 'Pelaksanaan Tugas di Satuan Pendidikan',
    shortTitle: '1. Tugas Satpen',
    description: 'Pemahaman tugas KS, pelaksanaan tugas pokok harian, akuntabilitas dokumen, dan konfirmasi GTK.',
    scoringType: 'single',
    minScore: 1,
    maxScore: 4,
    indicators: [
      {
        code: '1.1',
        nomorDisplay: '1',
        subGroup: '1. Pemahaman Kepala Sekolah terhadap Tugas di Satuan Pendidikan',
        text: '1.1. Menyusun dokumen Kurikulum Satuan Pendidikan (KSP)',
        saranBukti: 'Dokumen final KSP disahkan Dinas/Cabdin + SK Tim Pengembang Kurikulum + Undangan, Daftar Hadir, Notula, Berita Acara & Foto Rapat Penyusunan.'
      },
      {
        code: '1.2',
        nomorDisplay: '2',
        subGroup: '1. Pemahaman Kepala Sekolah terhadap Tugas di Satuan Pendidikan',
        text: '1.2. Menyusun dokumen Perencanaan Satuan Pendidikan (RKSP)',
        saranBukti: 'Dokumen RKJM, RKT, RKAS/RAPBS + analisis Rapor Pendidikan/EDS + Undangan, Daftar Hadir, Notula & Berita Acara Rapat.',
        sarpraTag: 'rapbs'
      },
      {
        code: '1.3',
        nomorDisplay: '3',
        subGroup: '1. Pemahaman Kepala Sekolah terhadap Tugas di Satuan Pendidikan',
        text: '1.3. Menyusun Laporan Satuan Pendidikan',
        saranBukti: 'Laporan program semester/tahunan sekolah, laporan pertanggungjawaban keuangan/BOSP, serta evaluasi ketercapaian program.',
        sarpraTag: 'procurements'
      },
      {
        code: '1.4',
        nomorDisplay: '4',
        subGroup: '1. Pemahaman Kepala Sekolah terhadap Tugas di Satuan Pendidikan',
        text: '1.4. Membuat rangkuman Kehadiran Guru',
        saranBukti: 'Rekapitulasi presensi/kehadiran guru bulanan dan semester beserta catatan tindak lanjut pembinaan kedisiplinan.'
      },
      {
        code: '2.1',
        nomorDisplay: '1',
        subGroup: '2. Pelaksanaan Tugas Pokok Sehari-hari',
        text: '2.1. Melaksanakan tugas pokok dan tanggung jawabnya secara konsisten',
        saranBukti: 'SK Pembagian Tugas Mengajar & Tambahan Guru/Tendik, buku agenda pimpinan, serta bukti keterlaksanaan program harian.'
      },
      {
        code: '2.2',
        nomorDisplay: '2',
        subGroup: '2. Pelaksanaan Tugas Pokok Sehari-hari',
        text: '2.2. Menyusun jadwal kegiatan harian',
        saranBukti: 'Jadwal kegiatan harian/mingguan Kepala Sekolah, Kalender Pendidikan, dan jadwal kegiatan rutin sekolah.'
      },
      {
        code: '2.3',
        nomorDisplay: '3',
        subGroup: '2. Pelaksanaan Tugas Pokok Sehari-hari',
        text: '2.3. Membuat laporan kegiatan harian',
        saranBukti: 'Jurnal/logbook kegiatan harian Kepala Sekolah, arsip disposisi surat, dan catatan monitoring harian.'
      },
      {
        code: '3',
        nomorDisplay: '3',
        text: '3. Penyajian Dokumen Akuntabilitas (KSP, RKSP, Laporan dan presensi)',
        saranBukti: 'Kumpulan arsip terstruktur (fisik/Google Drive) untuk KSP, RKSP/RAPBS, Laporan Tahunan, & Rekap Presensi yang siap diverifikasi.',
        sarpraTag: 'rapbs'
      },
      {
        code: '4',
        nomorDisplay: '4',
        text: '4. Konfirmasi oleh Kepala Sekolah (dokumen GTK)',
        saranBukti: 'Bukti cetak/PDF profil GTK/Dapodik/Ruang GTK (PMM), SK Pembagian Tugas, dan catatan konfirmasi Kepala Sekolah.'
      }
    ]
  },
  {
    code: 'praktik_kinerja',
    aspectCode: 'praktik_kinerja',
    order: 2,
    title: 'Praktik Kinerja',
    shortTitle: '2. Praktik Kinerja',
    description: 'Pilih 1 dari 8 indikator fokus kinerja Kepala Sekolah beserta sub-indikator diskusi, observasi, dan tindak lanjut.',
    scoringType: 'single',
    minScore: 1,
    maxScore: 4,
    indicators: [] // Diisi dinamis berdasarkan praktik_pilihan_kode (1..8)
  },
  {
    code: 'perilaku_kerja',
    aspectCode: 'perilaku_kerja',
    order: 3,
    title: 'Perilaku Kerja (BerAKHLAK)',
    shortTitle: '3. Perilaku Kerja',
    description: 'Penilaian 7 nilai inti BerAKHLAK dengan skor ganda: Perwujudan dan Dampak (skala 0 s.d. 4).',
    scoringType: 'dual',
    minScore: 0,
    maxScore: 4,
    indicators: [
      {
        code: 'berakhlak_1',
        nomorDisplay: '1',
        subGroup: '1. Berorientasi Pelayanan',
        text: 'Bersifat ramah kepada peserta didik, guru, tenaga kependidikan, orang tua, dan masyarakat atau dunia kerja tanpa membeda-bedakan, cekatan dalam bekerja, solutif dalam mengatasi permasalahan pembelajaran, dan dapat diandalkan',
        saranBukti: 'Standar pelayanan sekolah, survei kepuasan layanan siswa/orang tua, dan dokumentasi penyelesaian masalah layanan.'
      },
      {
        code: 'berakhlak_2',
        nomorDisplay: '2',
        subGroup: '2. Akuntabel',
        text: 'Melaksanakan tugas dengan jujur, bertanggung jawab, cermat, disiplin, dan berintegritas tinggi',
        saranBukti: 'SPJ/laporan BOSP tertib, tata kelola inventaris aset transparan (SISARPRA), dan rekam jejak kehadiran/disiplin.',
        sarpraTag: 'items'
      },
      {
        code: 'berakhlak_3',
        nomorDisplay: '3',
        subGroup: '3. Kompeten',
        text: 'Melaksanakan peningkatan kompetensi untuk merespon kebutuhan belajar guru dan tenaga kependidikan',
        saranBukti: 'Jadwal & laporan IHT/workshop/komunitas belajar, rekap sertifikat pelatihan guru/tendik, serta program mentoring.'
      },
      {
        code: 'berakhlak_4',
        nomorDisplay: '4',
        subGroup: '4. Harmonis',
        text: 'Menghargai setiap warga satuan sekolah apapun latar belakangnya',
        saranBukti: 'Program pencegahan perundungan/intoleransi, kegiatan kebersamaan warga sekolah, serta suasana kerja inklusif.'
      },
      {
        code: 'berakhlak_5',
        nomorDisplay: '5',
        subGroup: '5. Loyal',
        text: 'Memegang teguh moral dan mematuhi peraturan perundang-undangan yang berlaku',
        saranBukti: 'Dokumen kode etik PTK, tata tertib sekolah, dan bukti kepatuhan terhadap edaran/regulasi Cabdin & Dinas Pendidikan.'
      },
      {
        code: 'berakhlak_6',
        nomorDisplay: '6',
        subGroup: '6. Adaptif',
        text: 'Berpikir proaktif untuk mengembangkan diri, guru, tenaga kependidikan, orang tua, dan masyarakat atau dunia kerja',
        saranBukti: 'Inovasi digitalisasi tata kelola sekolah (sistem SISARPRA, aplikasi belajar/administrasi) & penyesuaian kurikulum terbaru.',
        sarpraTag: 'sarpra_all'
      },
      {
        code: 'berakhlak_7',
        nomorDisplay: '7',
        subGroup: '7. Kolaboratif',
        text: 'Bekerja sama secara terbuka dalam menghasilkan dampak pembelajaran yang merata bagi peserta didik, guru, tenaga kependidikan, orang tua, dan masyarakat atau dunia kerja',
        saranBukti: 'Notula rapat kolaborasi dengan Komite/orang tua, MoU DUDI/Puskesmas/Polsek/Perguruan Tinggi, & program sinergi eksternal.'
      }
    ]
  },
  {
    code: 'kepribadian',
    aspectCode: 'model_kompetensi',
    order: 4,
    title: 'Kompetensi Kepribadian',
    shortTitle: '4a. Kepribadian',
    description: 'Model Kompetensi Kepala Sekolah — Aspek Kematangan Moral/Emosi, Refleksi Pengembangan Diri, & Berpusat pada Peserta Didik.',
    scoringType: 'single',
    minScore: 1,
    maxScore: 4,
    indicators: [
      {
        code: '1.1.1',
        nomorDisplay: '1.1.1',
        subGroup: '1.1 Kematangan moral, emosi, dan spiritual dalam berperilaku sesuai dengan kode etik.',
        text: '1.1.1. Makna, tujuan, dan pandangan hidup kepemimpinan satuan pendidikan berdasarkan prinsip moral dan keyakinan terhadap Tuhan Yang Maha Esa dalam memimpin satuan pendidikan.',
        saranBukti: 'Dokumen prinsip kepemimpinan/naskah sambutan atau refleksi nilai moral & spiritual, serta program pembiasaan religius sekolah.'
      },
      {
        code: '1.1.2',
        nomorDisplay: '1.1.2',
        subGroup: '1.1 Kematangan moral, emosi, dan spiritual dalam berperilaku sesuai dengan kode etik.',
        text: '1.1.2. Pengelolaan emosi dalam menjalankan peran sebagai kepala sekolah.',
        saranBukti: 'Catatan penyelesaian masalah/mediasi konflik secara konstruktif dan umpan balik warga sekolah terkait pembinaan.'
      },
      {
        code: '1.1.3',
        nomorDisplay: '1.1.3',
        subGroup: '1.1 Kematangan moral, emosi, dan spiritual dalam berperilaku sesuai dengan kode etik.',
        text: '1.1.3. Penerapan kode etik dalam menjalankan tugas dan peran sebagai kepala sekolah',
        saranBukti: 'Dokumen kode etik sekolah, pakta integritas, serta catatan keteladanan disiplin & kepatuhan prosedur.'
      },
      {
        code: '1.2.1',
        nomorDisplay: '1.2.1',
        subGroup: '1.2 Pengembangan diri melalui kebiasaan refleksi.',
        text: '1.2.1. Refleksi dan perencanaan kebutuhan pengembangan diri untuk peningkatan kepemimpinan satuan pendidikan yang berpusat pada peserta didik.',
        saranBukti: 'Jurnal refleksi diri Kepala Sekolah, rencana pengembangan kompetensi individu (RHK/PMM).'
      },
      {
        code: '1.2.2',
        nomorDisplay: '1.2.2',
        subGroup: '1.2 Pengembangan diri melalui kebiasaan refleksi.',
        text: '1.2.2. Cara adaptif melakukan pengembangan diri untuk meningkatkan kepemimpinan satuan pendidikan yang berpusat pada peserta didik',
        saranBukti: 'Sertifikat diklat/webinar/coaching yang relevan, bukti belajar mandiri di Ruang GTK/PMM.'
      },
      {
        code: '1.2.3',
        nomorDisplay: '1.2.3',
        subGroup: '1.2 Pengembangan diri melalui kebiasaan refleksi.',
        text: '1.2.3. Penerapan hasil pengembangan diri yang berkelanjutan untuk perbaikan kualitas kepemimpinan satuan pendidikan.',
        saranBukti: 'Laporan diseminasi/penerapan hasil pelatihan di sekolah beserta perubahan nyata pada program kerja.'
      },
      {
        code: '1.3.1',
        nomorDisplay: '1.3.1',
        subGroup: '1.3 Orientasi berpusat pada peserta didik',
        text: '1.3.1. Empati terhadap peserta didik dalam pengambilan keputusan.',
        saranBukti: 'Notula rapat kebijakan/beasiswa/penanganan siswa yang mempertimbangkan kondisi & aspirasi peserta didik.'
      },
      {
        code: '1.3.2',
        nomorDisplay: '1.3.2',
        subGroup: '1.3 Orientasi berpusat pada peserta didik',
        text: '1.3.2. Respek terhadap hak peserta didik dalam menjalankan peran sebagai kepala sekolah.',
        saranBukti: 'Program layanan BK, OSIS, wadah aspirasi siswa, serta tata tertib yang menghormati hak peserta didik.'
      },
      {
        code: '1.3.3',
        nomorDisplay: '1.3.3',
        subGroup: '1.3 Orientasi berpusat pada peserta didik',
        text: '1.3.3. Kepedulian terhadap keselamatan dan keamanan peserta didik sebagai individu dan kelompok dalam menjalankan peran sebagai kepala sekolah.',
        saranBukti: 'SK Tim TPPK (Pencegahan Kekerasan), SOP keamanan/UKS, serta bukti penanganan perbaikan kerusakan fasilitas sekolah (SISARPRA).',
        sarpraTag: 'damages'
      }
    ]
  },
  {
    code: 'sosial',
    aspectCode: 'model_kompetensi',
    order: 5,
    title: 'Kompetensi Sosial',
    shortTitle: '4b. Sosial',
    description: 'Model Kompetensi Kepala Sekolah — Pemberdayaan warga sekolah, kolaborasi, serta keterlibatan organisasi profesi.',
    scoringType: 'single',
    minScore: 1,
    maxScore: 4,
    indicators: [
      {
        code: '2.1.1',
        nomorDisplay: '2.1.1',
        subGroup: '2.1 Pemberdayaan warga satuan pendidikan untuk meningkatkan kualitas pembelajaran',
        text: '2.1.1. Pemberdayaan guru dan tenaga kependidikan untuk peningkatan kualitas pembelajaran di satuan pendidikan',
        saranBukti: 'SK pendelegasian tugas, jadwal piket/pembinaan tendik (TU/Laboran/Pustakawan), dan dokumentasi keterlibatan tim kerja.'
      },
      {
        code: '2.1.2',
        nomorDisplay: '2.1.2',
        subGroup: '2.1 Pemberdayaan warga satuan pendidikan untuk meningkatkan kualitas pembelajaran',
        text: '2.1.2. Pemberdayaan orang tua/wali untuk peningkatan kualitas pembelajaran di satuan pendidikan.',
        saranBukti: 'Undangan, daftar hadir, notula rapat Komite/parenting, serta foto keterlibatan orang tua dalam kegiatan siswa.'
      },
      {
        code: '2.2.1',
        nomorDisplay: '2.2.1',
        subGroup: '2.2 Kolaborasi untuk peningkatan kualitas satuan pendidikan',
        text: '2.2.1. Komunikasi efektif dengan warga satuan pendidikan yang mengarah pada peningkatan kualitas satuan pendidikan.',
        saranBukti: 'Arsip surat/edaran resmi, media komunikasi informasi sekolah (website/IG/grup koordinasi), dan notula briefing.'
      },
      {
        code: '2.2.2',
        nomorDisplay: '2.2.2',
        subGroup: '2.2 Kolaborasi untuk peningkatan kualitas satuan pendidikan',
        text: '2.2.2. Pengorganisasian tugas-tugas bersama warga satuan pendidikan untuk peningkatan kualitas satuan pendidikan.',
        saranBukti: 'SK kepanitiaan kegiatan (MPLS, P5, ujian, PPDB/SPMB, PKKS), pembagian tugas terstruktur, dan laporan kegiatan.'
      },
      {
        code: '2.2.3',
        nomorDisplay: '2.2.3',
        subGroup: '2.2 Kolaborasi untuk peningkatan kualitas satuan pendidikan',
        text: '2.2.3. Inisiatif berkontribusi untuk mencapai tujuan bersama dalam peningkatan kualitas satuan pendidikan.',
        saranBukti: 'Bukti inisiatif program bersama/inovasi sekolah, keterlibatan aktif KS dalam pendampingan tim.'
      },
      {
        code: '2.3.1',
        nomorDisplay: '2.3.1',
        subGroup: '2.3 Keterlibatan dalam organisasi profesi dan jejaring yang lebih luas untuk peningkatan kualitas satuan pendidikan.',
        text: '2.3.1. Berpartisipasi aktif dalam organisasi profesi dan jejaring yang lebih luas untuk peningkatan kualitas kepemimpinan di satuan pendidikan.',
        saranBukti: 'Kartu/SK keanggotaan MKKS atau organisasi profesi, surat tugas, daftar hadir/sertifikat pertemuan MKKS & jejaring mitra.'
      },
      {
        code: '2.3.2',
        nomorDisplay: '2.3.2',
        subGroup: '2.3 Keterlibatan dalam organisasi profesi dan jejaring yang lebih luas untuk peningkatan kualitas satuan pendidikan.',
        text: '2.3.2. Berbagi praktik baik dan karya tentang kepemimpinan satuan pendidikan untuk peningkatan kualitas satuan pendidikan yang berpusat pada peserta didik.',
        saranBukti: 'Bukti menjadi narasumber/penulis karya/berbagi praktik baik kepemimpinan di forum antarsekolah atau Ruang GTK.'
      }
    ]
  },
  {
    code: 'profesional',
    aspectCode: 'model_kompetensi',
    order: 6,
    title: 'Kompetensi Profesional',
    shortTitle: '4c. Profesional',
    description: 'Model Kompetensi Kepala Sekolah — Pengembangan visi & budaya belajar, kepemimpinan pembelajaran, dan pengelolaan sumber daya.',
    scoringType: 'single',
    minScore: 1,
    maxScore: 4,
    indicators: [
      {
        code: '3.1.1',
        nomorDisplay: '3.1.1',
        subGroup: '3.1 Pengembangan visi dan budaya belajar satuan pendidikan.',
        text: '3.1.1. Kepemimpinan satuan pendidikan dalam mewujudkan visi yang berpusat pada peserta didik dengan melibatkan warga satuan pendidikan.',
        saranBukti: 'Dokumen perumusan & sosialisasi visi-misi (undangan, daftar hadir, notula, berita acara, foto) bersama guru/komite.'
      },
      {
        code: '3.1.2',
        nomorDisplay: '3.1.2',
        subGroup: '3.1 Pengembangan visi dan budaya belajar satuan pendidikan.',
        text: '3.1.2. Pengembangan kebiasaan belajar sebagai cerminan visi satuan pendidikan yang berpusat pada peserta didik.',
        saranBukti: 'Program literasi/numerasi sekolah, jadwal budaya belajar harian, dokumentasi kegiatan pembiasaan belajar siswa & guru.'
      },
      {
        code: '3.1.3',
        nomorDisplay: '3.1.3',
        subGroup: '3.1 Pengembangan visi dan budaya belajar satuan pendidikan.',
        text: '3.1.3. Pengelolaan komunitas belajar dalam satuan pendidikan yang berbasis data dengan berorientasi pada peningkatan capaian belajar peserta didik.',
        saranBukti: 'SK & jadwal komunitas belajar guru, notula analisis data Rapor Pendidikan/asesmen siswa, dan daftar hadir.'
      },
      {
        code: '3.2.1',
        nomorDisplay: '3.2.1',
        subGroup: '3.2 Kepemimpinan pembelajaran yang berpusat pada peserta didik.',
        text: '3.2.1. Kepemimpinan pembelajaran dalam membudayakan lingkungan yang aman, nyaman, dan inklusif untuk warga satuan pendidikan.',
        saranBukti: 'Program sekolah aman/ramah anak/inklusi, pemeliharaan kebersihan & kelayakan ruang belajar/sarpras (SISARPRA).',
        sarpraTag: 'damages'
      },
      {
        code: '3.2.2',
        nomorDisplay: '3.2.2',
        subGroup: '3.2 Kepemimpinan pembelajaran yang berpusat pada peserta didik.',
        text: '3.2.2. Kepemimpinan pembelajaran dalam perencanaan, pelaksanaan, asesmen, dan pelaporan capaian belajar peserta didik dengan memperhatikan karakteristik guru.',
        saranBukti: 'Rekap supervisi perangkat ajar (ATP/Modul Ajar), jadwal & instrumen asesmen/rapor, serta dokumen pendampingan guru.'
      },
      {
        code: '3.3.1',
        nomorDisplay: '3.3.1',
        subGroup: '3.3 Pengelolaan sumber daya satuan pendidikan secara efektif, transparan, dan akuntabel.',
        text: '3.3.1. Penelusuran sumber daya satuan pendidikan yang berasal dari berbagai sumber untuk perencanaan dan pelaksanaan program.',
        saranBukti: 'Pemetaan aset SDM/sarpras/mitra, RKAS/RAPBS, daftar usulan pengadaan & sumber pendanaan (BOSP/Mandiri).',
        sarpraTag: 'rapbs'
      },
      {
        code: '3.3.2',
        nomorDisplay: '3.3.2',
        subGroup: '3.3 Pengelolaan sumber daya satuan pendidikan secara efektif, transparan, dan akuntabel.',
        text: '3.3.2. Pengelolaan sumber daya satuan pendidikan secara efektif untuk peningkatan pembelajaran peserta didik.',
        saranBukti: 'Laporan pemanfaatan laboratorium, perpustakaan, inventaris barang & ruangan untuk pembelajaran siswa (SISARPRA).',
        sarpraTag: 'lab'
      },
      {
        code: '3.3.3',
        nomorDisplay: '3.3.3',
        subGroup: '3.3 Pengelolaan sumber daya satuan pendidikan secara efektif, transparan, dan akuntabel.',
        text: '3.3.3. Pengelolaan sumber daya satuan pendidikan secara transparan dan akuntabel.',
        saranBukti: 'Laporan SPJ BOSP, papan/media transparansi anggaran, BAST buku BOS, & berita acara pemusnahan aset resmi (SISARPRA).',
        sarpraTag: 'books'
      }
    ]
  },
  {
    code: 'kepemimpinan',
    aspectCode: 'kepemimpinan',
    order: 7,
    title: 'Kepemimpinan Kepala Sekolah',
    shortTitle: '5. Kepemimpinan KS',
    description: 'Kepemimpinan Kepala Satuan Pendidikan dalam pengelolaan refleksi, layanan partisipatif, anggaran, sarpras, & kurikulum.',
    scoringType: 'single',
    minScore: 1,
    maxScore: 4,
    indicators: [
      {
        code: '1',
        nomorDisplay: '1',
        subGroup: 'Kepemimpinan Kepala Satuan Pendidikan dalam Pengelolaan satuan pendidikan',
        text: 'Kepala satuan pendidikan menerapkan budaya refleksi untuk perbaikan pembelajaran yang berpusat pada peserta didik, serta evaluasi kinerja untuk rencana pengembangan profesional bagi pendidik dan tenaga kependidikan.',
        saranBukti: 'Program & rekap refleksi pembelajaran, instrumen penilaian/evaluasi kinerja guru & tendik, serta rencana PKB.'
      },
      {
        code: '2',
        nomorDisplay: '2',
        subGroup: 'Kepemimpinan Kepala Satuan Pendidikan dalam Pengelolaan satuan pendidikan',
        text: 'Kepala satuan pendidikan menghadirkan layanan belajar yang partisipatif dan kolaboratif untuk tercapainya visi dan misi.',
        saranBukti: 'Dokumentasi layanan pembelajaran kolaboratif (P5, ekstrakurikuler, proyek siswa), survei umpan balik siswa/orang tua.'
      },
      {
        code: '3',
        nomorDisplay: '3',
        subGroup: 'Kepemimpinan Kepala Satuan Pendidikan dalam Pengelolaan satuan pendidikan',
        text: 'Kepala satuan pendidikan memastikan pengelolaan anggaran dilakukan sesuai perencanaan berdasarkan refleksi yang berbasis data secara transparan dan akuntabel.',
        saranBukti: 'Dokumen RAPBS/RKAS berbasis Rapor Pendidikan, daftar usulan pengadaan barang tervalidasi, SPJ BOSP & foto papan transparansi.',
        sarpraTag: 'rapbs'
      },
      {
        code: '4',
        nomorDisplay: '4',
        subGroup: 'Kepemimpinan Kepala Satuan Pendidikan dalam Pengelolaan satuan pendidikan',
        text: 'Kepala satuan pendidikan memimpin pengelolaan sarana dan prasarana sesuai dengan kebutuhan pembelajaran yang berpusat pada peserta didik.',
        saranBukti: 'Buku Induk Inventaris/KIB, rekap ruangan & 4 Lab, laporan kerusakan & perbaikan before/after, BAST Buku, & BA Pemusnahan (SISARPRA).',
        sarpraTag: 'sarpra_all'
      },
      {
        code: '5',
        nomorDisplay: '5',
        subGroup: 'Kepemimpinan Kepala Satuan Pendidikan dalam Pengelolaan satuan pendidikan',
        text: 'Kepala satuan pendidikan mengembangkan kurikulum di tingkat satuan pendidikan yang selaras dengan kurikulum nasional.',
        saranBukti: 'Dokumen KSP selaras Kurikulum Nasional/Merdeka yang disahkan Cabdin/Dinas + notula & berita acara penyusunan.'
      }
    ]
  }
]

export const PKKS_RECOMMENDATION_ASPECTS: Array<{
  code: PkksAspectCode
  no: number
  title: string
}> = [
  { code: 'tugas_satpen', no: 1, title: 'PELAKSANAAN TUGAS KEPALA SEKOLAH' },
  { code: 'praktik_kinerja', no: 2, title: 'PRAKTIK KINERJA KEPALA SEKOLAH' },
  { code: 'perilaku_kerja', no: 3, title: 'PERILAKU KERJA KEPALA SEKOLAH' },
  { code: 'model_kompetensi', no: 4, title: 'KOMPETENSI KEPALA SEKOLAH (Kepribadian, Sosial, Profesional)' },
  { code: 'kepemimpinan', no: 5, title: 'KEPEMIMPINAN KEPALA SEKOLAH' }
]

export function getPraktikKinerjaOption(kode: number): PraktikKinerjaOptionDef {
  const found = PRAKTIK_KINERJA_OPTIONS.find((opt) => opt.kode === Number(kode))
  return found || PRAKTIK_KINERJA_OPTIONS.find((opt) => opt.kode === 7)!
}

export function buildPkksSections(
  praktikPilihanKode = 7,
  customPraktikItems?: Array<{ code?: string; text: string; saranBukti?: string }> | null
): PkksSectionDef[] {
  const chosenOption = getPraktikKinerjaOption(praktikPilihanKode)
  let praktikIndicators: PkksIndicatorDef[] = chosenOption.subIndicators

  if (Array.isArray(customPraktikItems) && customPraktikItems.length > 0) {
    const validCustom = customPraktikItems
      .map((item, idx) => ({
        code: String(item.code || `pk_${chosenOption.kode}_${idx + 1}`),
        nomorDisplay: String(idx + 1),
        subGroup: `${chosenOption.kode}. ${chosenOption.judul}`,
        text: String(item.text || '').trim(),
        saranBukti: String(item.saranBukti || 'Dokumen persiapan, pelaksanaan, dan refleksi bukti dukung terkait indikator pilihan.')
      }))
      .filter((item) => item.text.length > 0)
    if (validCustom.length > 0) {
      praktikIndicators = validCustom
    }
  } else {
    praktikIndicators = chosenOption.subIndicators.map((ind) => ({
      ...ind,
      subGroup: `${chosenOption.kode}. ${chosenOption.judul}`
    }))
  }

  return BASE_PKKS_SECTIONS.map((sec) => {
    if (sec.code === 'praktik_kinerja') {
      return {
        ...sec,
        indicators: praktikIndicators
      }
    }
    return sec
  })
}

export interface AssessmentRecordLike {
  section_code: string
  indicator_code: string
  skor: number | null
  skor_dampak: number | null
  status_kesiapan?: string | null
}

export interface SectionScoreSummary {
  sectionCode: PkksSectionCode
  title: string
  indicatorCount: number
  assessedCount: number
  maxPossibleScore: number
  count4: number
  count3: number
  count2: number
  count1: number
  count0: number
  totalSkor: number
  nilai: number
  // Khusus Perilaku Kerja (dual)
  dampakCount4?: number
  dampakCount3?: number
  dampakCount2?: number
  dampakCount1?: number
  dampakCount0?: number
  totalSkorDampak?: number
  nilaiPerwujudan?: number
  nilaiDampak?: number
}

export interface PkksPredicateResult {
  sebutan: 'Kurang' | 'Cukup' | 'Baik' | 'Sangat Baik' | 'Belum Dinilai'
  deskripsi: string
}

export function getPkksPredicate(nilaiAkhir: number, hasAnyScore: boolean): PkksPredicateResult {
  if (!hasAnyScore) {
    return {
      sebutan: 'Belum Dinilai',
      deskripsi: 'Menunggu penilaian resmi oleh Pengawas Sekolah'
    }
  }
  if (nilaiAkhir >= 91) {
    return {
      sebutan: 'Sangat Baik',
      deskripsi: 'Tingkat Penguasaan Kompetensi Istimewa — Melampaui Ekspektasi (Sangat Baik)'
    }
  }
  if (nilaiAkhir >= 76) {
    return {
      sebutan: 'Baik',
      deskripsi: 'Tingkat Penguasaan Kompetensi Mumpuni — Sesuai Ekspektasi (Baik)'
    }
  }
  if (nilaiAkhir >= 56) {
    return {
      sebutan: 'Cukup',
      deskripsi: 'Tingkat Penguasaan Kompetensi Memadai (Cukup)'
    }
  }
  return {
    sebutan: 'Kurang',
    deskripsi: 'Tingkat Penguasaan Kompetensi Perlu Pembinaan (Kurang)'
  }
}

export function calculatePkksSummary(
  sections: PkksSectionDef[],
  assessments: AssessmentRecordLike[],
  evidenceCountsByKey: Map<string, number>
) {
  const assessmentMap = new Map<string, AssessmentRecordLike>()
  for (const row of assessments) {
    assessmentMap.set(`${row.section_code}::${row.indicator_code}`, row)
  }

  const sectionSummaries: Record<string, SectionScoreSummary> = {}
  let totalIndicators = 0
  let totalAssessed = 0
  let totalWithEvidence = 0
  let totalSiap = 0
  let totalProses = 0

  for (const sec of sections) {
    const itemCount = sec.indicators.length
    const maxPossibleScore = itemCount * 4
    totalIndicators += itemCount

    let assessedCount = 0
    let c4 = 0, c3 = 0, c2 = 0, c1 = 0, c0 = 0
    let d4 = 0, d3 = 0, d2 = 0, d1 = 0, d0 = 0
    let totalSkor = 0
    let totalSkorDampak = 0

    for (const ind of sec.indicators) {
      const key = `${sec.code}::${ind.code}`
      const row = assessmentMap.get(key)
      const evCount = evidenceCountsByKey.get(key) || 0

      if (evCount > 0) totalWithEvidence++
      if (row?.status_kesiapan === 'siap') totalSiap++
      else if (row?.status_kesiapan === 'proses') totalProses++

      if (sec.scoringType === 'dual') {
        const s1 = row?.skor
        const s2 = row?.skor_dampak
        if (s1 !== null && s1 !== undefined || s2 !== null && s2 !== undefined) {
          assessedCount++
        }
        if (s1 !== null && s1 !== undefined) {
          totalSkor += s1
          if (s1 === 4) c4 += 4
          else if (s1 === 3) c3 += 3
          else if (s1 === 2) c2 += 2
          else if (s1 === 1) c1 += 1
          else if (s1 === 0) c0 += 1
        }
        if (s2 !== null && s2 !== undefined) {
          totalSkorDampak += s2
          if (s2 === 4) d4 += 4
          else if (s2 === 3) d3 += 3
          else if (s2 === 2) d2 += 2
          else if (s2 === 1) d1 += 1
          else if (s2 === 0) d0 += 1
        }
      } else {
        const s = row?.skor
        if (s !== null && s !== undefined) {
          assessedCount++
          totalSkor += s
          if (s === 4) c4 += 4
          else if (s === 3) c3 += 3
          else if (s === 2) c2 += 2
          else if (s === 1) c1 += 1
        }
      }
    }

    totalAssessed += assessedCount

    if (sec.scoringType === 'dual') {
      const nilaiPerwujudan = maxPossibleScore > 0 ? (totalSkor / maxPossibleScore) * 100 : 0
      const nilaiDampak = maxPossibleScore > 0 ? (totalSkorDampak / maxPossibleScore) * 100 : 0
      sectionSummaries[sec.code] = {
        sectionCode: sec.code,
        title: sec.title,
        indicatorCount: itemCount,
        assessedCount,
        maxPossibleScore,
        count4: c4,
        count3: c3,
        count2: c2,
        count1: c1,
        count0: c0,
        totalSkor,
        nilai: (nilaiPerwujudan + nilaiDampak) / 2,
        dampakCount4: d4,
        dampakCount3: d3,
        dampakCount2: d2,
        dampakCount1: d1,
        dampakCount0: d0,
        totalSkorDampak,
        nilaiPerwujudan,
        nilaiDampak
      }
    } else {
      const nilai = maxPossibleScore > 0 ? (totalSkor / maxPossibleScore) * 100 : 0
      sectionSummaries[sec.code] = {
        sectionCode: sec.code,
        title: sec.title,
        indicatorCount: itemCount,
        assessedCount,
        maxPossibleScore,
        count4: c4,
        count3: c3,
        count2: c2,
        count1: c1,
        count0: 0,
        totalSkor,
        nilai
      }
    }
  }

  const nilaiTugasSatpen = sectionSummaries.tugas_satpen?.nilai || 0
  const nilaiPraktikKinerja = sectionSummaries.praktik_kinerja?.nilai || 0
  const nilaiPerilakuKerja = sectionSummaries.perilaku_kerja?.nilai || 0
  const nilaiKepribadian = sectionSummaries.kepribadian?.nilai || 0
  const nilaiSosial = sectionSummaries.sosial?.nilai || 0
  const nilaiProfesional = sectionSummaries.profesional?.nilai || 0
  const nilaiModelKompetensi = (nilaiKepribadian + nilaiSosial + nilaiProfesional) / 3
  const nilaiKepemimpinan = sectionSummaries.kepemimpinan?.nilai || 0

  const nilaiAkhir =
    (nilaiTugasSatpen +
      nilaiPraktikKinerja +
      nilaiPerilakuKerja +
      nilaiModelKompetensi +
      nilaiKepemimpinan) /
    5

  const hasAnyScore = totalAssessed > 0
  const predikat = getPkksPredicate(nilaiAkhir, hasAnyScore)

  return {
    sectionSummaries,
    rekap: {
      nilaiTugasSatpen,
      nilaiPraktikKinerja,
      nilaiPerilakuKerja,
      nilaiKepribadian,
      nilaiSosial,
      nilaiProfesional,
      nilaiModelKompetensi,
      nilaiKepemimpinan,
      nilaiAkhir,
      hasAnyScore,
      predikat
    },
    readiness: {
      totalIndicators,
      totalWithEvidence,
      totalSiap,
      totalProses,
      totalBelum: Math.max(0, totalIndicators - totalSiap - totalProses),
      totalAssessed,
      evidencePercent: totalIndicators > 0 ? Math.round((totalWithEvidence / totalIndicators) * 100) : 0,
      siapPercent: totalIndicators > 0 ? Math.round((totalSiap / totalIndicators) * 100) : 0
    }
  }
}
