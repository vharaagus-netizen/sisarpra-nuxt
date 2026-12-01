<script setup>
const props = defineProps({
  period: { type: Object, required: true },
  sections: { type: Array, default: () => [] },
  assessmentsMap: { type: Object, default: () => ({}) },
  evidencesMap: { type: Object, default: () => ({}) },
  recommendationsMap: { type: Object, default: () => ({}) },
  recommendationAspects: { type: Array, default: () => [] },
  praktikOptions: { type: Array, default: () => [] },
  summary: { type: Object, required: true },
  includeSections: {
    type: Object,
    default: () => ({
      cover: true,
      identitas: true,
      rekap: true,
      instrumen: true,
      rekomendasi: true,
      visitasi: true
    })
  }
})

const formatTgl = (val) => {
  if (!val) return '........................................'
  const str = String(val).split('T')[0]
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return str
  const [y, m, d] = str.split('-').map(Number)
  const bulan = [
    '', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ]
  return `${d} ${bulan[m] || m} ${y}`
}

const fmtScore = (val) => {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return '0,00'
  return Number(val).toFixed(2).replace('.', ',')
}

const ksInfo = computed(() => props.period?.ks_identitas_json || {})
const sekolahInfo = computed(() => props.period?.sekolah_identitas_json || {})
const penilai2Info = computed(() => props.period?.penilai2_json || {})
const visitasiInfo = computed(() => props.period?.visitasi_json || {})

const chosenPraktik = computed(() => {
  return (
    props.praktikOptions.find((o) => Number(o.kode) === Number(props.period?.praktik_pilihan_kode || 7)) || {
      kode: 7,
      judul: 'Siklus peningkatan kualitas praktik pembelajaran'
    }
  )
})

const groupedRows = (sec) => {
  const rows = []
  let lastSub = ''
  for (const ind of sec.indicators || []) {
    if (ind.subGroup && ind.subGroup !== lastSub) {
      lastSub = ind.subGroup
      rows.push({ type: 'group', label: ind.subGroup, key: `${sec.code}-g-${ind.code}` })
    }
    rows.push({ type: 'item', ind, key: `${sec.code}-${ind.code}` })
  }
  return rows
}

const attendanceRows = computed(() => {
  const list = Array.isArray(visitasiInfo.value?.daftar_hadir) ? visitasiInfo.value.daftar_hadir : []
  if (list.length >= 10) return list
  const padded = [...list]
  while (padded.length < 12) {
    padded.push({ nama: '', jabatan: '', unsur: '' })
  }
  return padded
})
</script>

<template>
  <div class="pkks-print-root bg-white text-black font-sans text-[11px] leading-snug">
    <!-- 1. SAMPUL / COVER RESMI -->
    <section v-if="includeSections.cover" class="pkks-page pkks-page-break flex flex-col justify-between min-h-[262mm] p-6 border border-gray-300">
      <div class="text-center pt-6 space-y-3">
        <img src="/images/logo.png" alt="Logo SMA Nusaputera" class="w-24 h-24 object-contain mx-auto mb-3" />
        <h1 class="text-2xl font-extrabold tracking-wide uppercase">
          {{ period.judul || 'PENILAIAN KINERJA KEPALA SEKOLAH (PKKS)' }}
        </h1>
        <p class="text-lg font-bold">JENJANG SMA TAHUN {{ period.tahun }}</p>
      </div>

      <div class="text-center space-y-2 my-6">
        <p class="text-xs font-bold tracking-wider uppercase text-gray-600">JANGKA WAKTU PENILAIAN</p>
        <p class="text-sm font-bold">
          {{ formatTgl(period.tanggal_mulai) }} s.d. {{ formatTgl(period.tanggal_selesai) }}
        </p>
      </div>

      <div class="max-w-md mx-auto w-full border border-gray-400 rounded p-5">
        <table class="w-full text-xs">
          <tbody>
            <tr>
              <td class="py-1.5 font-semibold w-36">Nama</td>
              <td class="py-1.5 w-4">:</td>
              <td class="py-1.5 font-bold">{{ period.ks_nama }}</td>
            </tr>
            <tr>
              <td class="py-1.5 font-semibold">NIP</td>
              <td class="py-1.5">:</td>
              <td class="py-1.5">{{ period.ks_nip || '-' }}</td>
            </tr>
            <tr>
              <td class="py-1.5 font-semibold">Pangkat / Gol.</td>
              <td class="py-1.5">:</td>
              <td class="py-1.5">{{ ksInfo.pangkat_gol_tmt || '-' }}</td>
            </tr>
            <tr>
              <td class="py-1.5 font-semibold">Jabatan</td>
              <td class="py-1.5">:</td>
              <td class="py-1.5">{{ ksInfo.jabatan || 'Kepala Sekolah' }}</td>
            </tr>
            <tr>
              <td class="py-1.5 font-semibold">Unit Kerja</td>
              <td class="py-1.5">:</td>
              <td class="py-1.5 font-bold">{{ period.sekolah_nama }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="text-center pb-6 space-y-1 font-bold uppercase text-sm">
        <p>CABANG DINAS PENDIDIKAN WILAYAH II</p>
        <p>DINAS PENDIDIKAN DAN KEBUDAYAAN</p>
        <p>PROVINSI JAWA TENGAH</p>
        <p>TAHUN {{ period.tahun }}</p>
      </div>
    </section>

    <!-- 2. IDENTITAS PENILAIAN -->
    <section v-if="includeSections.identitas" class="pkks-page pkks-page-break p-4">
      <div class="text-center font-bold uppercase mb-5 space-y-0.5">
        <h2 class="text-base">PENILAIAN KINERJA KEPALA SEKOLAH</h2>
        <p class="text-sm">JENJANG SMA TAHUN {{ period.tahun }}</p>
      </div>

      <div class="space-y-4 text-xs">
        <div>
          <p class="font-bold mb-1">a. Identitas Kepala Sekolah yang Dinilai</p>
          <table class="w-full border-collapse">
            <tbody>
              <tr><td class="w-48 py-0.5 pl-4">Nama KS yang dinilai</td><td class="w-4">:</td><td class="font-bold">{{ period.ks_nama }}</td></tr>
              <tr><td class="py-0.5 pl-4">NIP</td><td>:</td><td>{{ period.ks_nip || '-' }}</td></tr>
              <tr><td class="py-0.5 pl-4">NUPTK</td><td>:</td><td>{{ ksInfo.nuptk || '-' }}</td></tr>
              <tr><td class="py-0.5 pl-4">Tempat / Tgl Lahir</td><td>:</td><td>{{ ksInfo.ttl || '-' }}</td></tr>
              <tr><td class="py-0.5 pl-4">Pangkat / Gol. / TMT</td><td>:</td><td>{{ ksInfo.pangkat_gol_tmt || '-' }}</td></tr>
              <tr><td class="py-0.5 pl-4">Jabatan</td><td>:</td><td>{{ ksInfo.jabatan || 'Kepala Sekolah' }}</td></tr>
              <tr><td class="py-0.5 pl-4">Masa Kerja</td><td>:</td><td>{{ ksInfo.masa_kerja || '-' }}</td></tr>
              <tr><td class="py-0.5 pl-4">Jenis Kelamin</td><td>:</td><td>{{ ksInfo.jenis_kelamin || '-' }}</td></tr>
              <tr><td class="py-0.5 pl-4">Pendidikan Terakhir</td><td>:</td><td>{{ ksInfo.pend_terakhir || '-' }}</td></tr>
              <tr><td class="py-0.5 pl-4">TMT KS</td><td>:</td><td>{{ ksInfo.tmt_ks || '-' }}</td></tr>
              <tr><td class="py-0.5 pl-4">Penilaian Tahun</td><td>:</td><td>{{ period.tahun }}</td></tr>
            </tbody>
          </table>
        </div>

        <div>
          <p class="font-bold mb-1">b. Identitas Sekolah</p>
          <table class="w-full border-collapse">
            <tbody>
              <tr><td class="w-48 py-0.5 pl-4">Nama Sekolah</td><td class="w-4">:</td><td class="font-bold">{{ period.sekolah_nama }}</td></tr>
              <tr><td class="py-0.5 pl-4">Telepon</td><td>:</td><td>{{ sekolahInfo.telepon || '-' }}</td></tr>
              <tr><td class="py-0.5 pl-4">Alamat</td><td>:</td><td>{{ sekolahInfo.alamat || '-' }}</td></tr>
              <tr><td class="py-0.5 pl-4">Kecamatan</td><td>:</td><td>{{ sekolahInfo.kecamatan || '-' }}</td></tr>
              <tr><td class="py-0.5 pl-4">Kabupaten / Kota</td><td>:</td><td>{{ sekolahInfo.kabupaten || '-' }}</td></tr>
              <tr><td class="py-0.5 pl-4">Provinsi</td><td>:</td><td>{{ sekolahInfo.provinsi || 'Jawa Tengah' }}</td></tr>
            </tbody>
          </table>
        </div>

        <div>
          <p class="font-bold mb-1">c. Identitas Penilai 1 (Pengawas Sekolah)</p>
          <table class="w-full border-collapse">
            <tbody>
              <tr><td class="w-48 py-0.5 pl-4">Nama Penilai 1</td><td class="w-4">:</td><td class="font-bold">{{ period.penilai1_nama }}</td></tr>
              <tr><td class="py-0.5 pl-4">NIP</td><td>:</td><td>{{ period.penilai1_nip || '-' }}</td></tr>
              <tr><td class="py-0.5 pl-4">Jabatan</td><td>:</td><td>{{ period.penilai1_jabatan || '-' }}</td></tr>
              <tr><td class="py-0.5 pl-4">Unit Kerja</td><td>:</td><td>{{ period.penilai1_unit_kerja || '-' }}</td></tr>
              <tr><td class="py-0.5 pl-4">Tanggal Pelaksanaan</td><td>:</td><td>{{ period.penilai1_tanggal ? formatTgl(period.penilai1_tanggal) : '-' }}</td></tr>
            </tbody>
          </table>
        </div>

        <div>
          <p class="font-bold mb-1">d. Identitas Penilai 2 (Opsional)</p>
          <table class="w-full border-collapse">
            <tbody>
              <tr><td class="w-48 py-0.5 pl-4">Nama Penilai 2</td><td class="w-4">:</td><td>{{ penilai2Info.nama || '-' }}</td></tr>
              <tr><td class="py-0.5 pl-4">NIP</td><td>:</td><td>{{ penilai2Info.nip || '-' }}</td></tr>
              <tr><td class="py-0.5 pl-4">Jabatan / Unit Kerja</td><td>:</td><td>{{ penilai2Info.jabatan || '-' }} {{ penilai2Info.unit_kerja ? `/ ${penilai2Info.unit_kerja}` : '' }}</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="grid grid-cols-3 gap-4 text-center text-xs mt-12">
        <div>
          <p class="font-semibold">Penilai 1,</p>
          <div class="h-16"></div>
          <p class="font-bold underline">{{ period.penilai1_nama }}</p>
          <p>NIP. {{ period.penilai1_nip || '-' }}</p>
        </div>
        <div>
          <p class="font-semibold">Penilai 2,</p>
          <div class="h-16"></div>
          <p class="font-bold underline">{{ penilai2Info.nama || '........................................' }}</p>
          <p>NIP. {{ penilai2Info.nip || '-' }}</p>
        </div>
        <div>
          <p class="font-semibold">KS yang dinilai,</p>
          <div class="h-16"></div>
          <p class="font-bold underline">{{ period.ks_nama }}</p>
          <p>NIP. {{ period.ks_nip || '-' }}</p>
        </div>
      </div>
    </section>

    <!-- 3. REKAPITULASI HASIL PKKS -->
    <section v-if="includeSections.rekap" class="pkks-page pkks-page-break p-4">
      <div class="text-center font-bold uppercase mb-4">
        <h2 class="text-sm">REKAPITULASI HASIL PENILAIAN KINERJA KEPALA SEKOLAH</h2>
        <p class="text-xs">JENJANG SMA TAHUN {{ period.tahun }}</p>
      </div>

      <table class="w-full border-collapse border border-black text-[11px]">
        <thead>
          <tr class="bg-gray-100">
            <th class="border border-black px-2 py-1.5 w-10">NO</th>
            <th class="border border-black px-2 py-1.5 text-left">ASPEK PENILAIAN</th>
            <th class="border border-black px-2 py-1.5 w-24 text-right">NILAI</th>
          </tr>
        </thead>
        <tbody>
          <tr class="bg-gray-50 font-bold"><td colspan="3" class="border border-black px-2 py-1">PENILAIAN BERDASARKAN PELAKSANA TUGAS SATUAN PENDIDIKAN</td></tr>
          <tr>
            <td class="border border-black px-2 py-1 text-center">1</td>
            <td class="border border-black px-2 py-1">Pelaksana Tugas Satuan Pendidikan</td>
            <td class="border border-black px-2 py-1 text-right font-bold">{{ fmtScore(summary.rekap?.nilaiTugasSatpen) }}</td>
          </tr>

          <tr class="bg-gray-50 font-bold"><td colspan="3" class="border border-black px-2 py-1">PENILAIAN BERDASARKAN PRAKTIK KINERJA</td></tr>
          <tr>
            <td class="border border-black px-2 py-1 text-center">{{ chosenPraktik.kode }}</td>
            <td class="border border-black px-2 py-1">{{ chosenPraktik.judul }}</td>
            <td class="border border-black px-2 py-1 text-right font-bold">{{ fmtScore(summary.rekap?.nilaiPraktikKinerja) }}</td>
          </tr>

          <tr class="bg-gray-50 font-bold"><td colspan="3" class="border border-black px-2 py-1">PENILAIAN BERDASARKAN PERILAKU KERJA</td></tr>
          <tr>
            <td class="border border-black px-2 py-1 text-center">1</td>
            <td class="border border-black px-2 py-1">Perilaku Kerja (BerAKHLAK — Rata-rata Perwujudan &amp; Dampak)</td>
            <td class="border border-black px-2 py-1 text-right font-bold">{{ fmtScore(summary.rekap?.nilaiPerilakuKerja) }}</td>
          </tr>

          <tr class="bg-gray-50 font-bold"><td colspan="3" class="border border-black px-2 py-1">PENILAIAN BERDASARKAN MODEL KOMPETENSI KEPALA SEKOLAH</td></tr>
          <tr>
            <td class="border border-black px-2 py-1 text-center">1</td>
            <td class="border border-black px-2 py-1">Kompetensi Kepribadian</td>
            <td class="border border-black px-2 py-1 text-right">{{ fmtScore(summary.rekap?.nilaiKepribadian) }}</td>
          </tr>
          <tr>
            <td class="border border-black px-2 py-1 text-center">2</td>
            <td class="border border-black px-2 py-1">Kompetensi Sosial</td>
            <td class="border border-black px-2 py-1 text-right">{{ fmtScore(summary.rekap?.nilaiSosial) }}</td>
          </tr>
          <tr>
            <td class="border border-black px-2 py-1 text-center">3</td>
            <td class="border border-black px-2 py-1">Kompetensi Profesional</td>
            <td class="border border-black px-2 py-1 text-right">{{ fmtScore(summary.rekap?.nilaiProfesional) }}</td>
          </tr>
          <tr class="font-bold bg-gray-50">
            <td class="border border-black px-2 py-1"></td>
            <td class="border border-black px-2 py-1">RATA-RATA MODEL KOMPETENSI</td>
            <td class="border border-black px-2 py-1 text-right">{{ fmtScore(summary.rekap?.nilaiModelKompetensi) }}</td>
          </tr>

          <tr class="bg-gray-50 font-bold"><td colspan="3" class="border border-black px-2 py-1">PENILAIAN BERDASARKAN KEPEMIMPINAN KEPALA SEKOLAH</td></tr>
          <tr>
            <td class="border border-black px-2 py-1 text-center">1</td>
            <td class="border border-black px-2 py-1">Kepemimpinan Kepala Satuan Pendidikan dalam Pengelolaan Satuan Pendidikan</td>
            <td class="border border-black px-2 py-1 text-right font-bold">{{ fmtScore(summary.rekap?.nilaiKepemimpinan) }}</td>
          </tr>

          <tr class="bg-gray-200 font-extrabold text-xs">
            <td colspan="2" class="border border-black px-2 py-2">NILAI AKHIR PENILAIAN KINERJA KEPALA SEKOLAH</td>
            <td class="border border-black px-2 py-2 text-right">{{ fmtScore(summary.rekap?.nilaiAkhir) }}</td>
          </tr>
          <tr>
            <td colspan="2" class="border border-black px-2 py-1.5 font-bold">
              SEBUTAN : {{ summary.rekap?.predikat?.deskripsi }}
            </td>
            <td class="border border-black px-2 py-1.5 text-center font-extrabold">
              {{ summary.rekap?.predikat?.sebutan }}
            </td>
          </tr>
        </tbody>
      </table>

      <div class="mt-4 w-64">
        <p class="font-bold mb-1">Keterangan Rentang Nilai:</p>
        <table class="w-full border-collapse border border-black text-[10px]">
          <thead><tr class="bg-gray-100"><th class="border border-black px-2 py-1 text-left">Sebutan</th><th class="border border-black px-2 py-1">Rentang Nilai</th></tr></thead>
          <tbody>
            <tr><td class="border border-black px-2 py-0.5">Kurang</td><td class="border border-black px-2 py-0.5 text-center">&lt; 56</td></tr>
            <tr><td class="border border-black px-2 py-0.5">Cukup</td><td class="border border-black px-2 py-0.5 text-center">56 – 75</td></tr>
            <tr><td class="border border-black px-2 py-0.5">Baik</td><td class="border border-black px-2 py-0.5 text-center">76 – 90</td></tr>
            <tr><td class="border border-black px-2 py-0.5">Sangat Baik</td><td class="border border-black px-2 py-0.5 text-center">91 – 100</td></tr>
          </tbody>
        </table>
      </div>

      <div class="grid grid-cols-3 gap-4 text-center text-xs mt-10">
        <div>
          <p class="font-semibold">Penilai 1,</p>
          <div class="h-14"></div>
          <p class="font-bold underline">{{ period.penilai1_nama }}</p>
          <p>NIP. {{ period.penilai1_nip || '-' }}</p>
        </div>
        <div>
          <p class="font-semibold">Penilai 2,</p>
          <div class="h-14"></div>
          <p class="font-bold underline">{{ penilai2Info.nama || '........................................' }}</p>
          <p>NIP. {{ penilai2Info.nip || '-' }}</p>
        </div>
        <div>
          <p class="font-semibold">KS yang dinilai,</p>
          <div class="h-14"></div>
          <p class="font-bold underline">{{ period.ks_nama }}</p>
          <p>NIP. {{ period.ks_nip || '-' }}</p>
        </div>
      </div>
    </section>

    <!-- 4. 7 TABEL INSTRUMEN + BUKTI DUKUNG -->
    <template v-if="includeSections.instrumen">
      <section v-for="sec in sections" :key="`print-sec-${sec.code}`" class="pkks-page pkks-page-break p-4">
        <div class="mb-3">
          <h3 class="text-sm font-extrabold uppercase border-b-2 border-black pb-1">
            {{ sec.shortTitle }} — {{ sec.title }}
          </h3>
        </div>

        <table v-if="sec.scoringType === 'dual'" class="w-full border-collapse border border-black text-[10px]">
          <thead>
            <tr class="bg-gray-100">
              <th rowspan="2" class="border border-black px-1.5 py-1 w-8">NO</th>
              <th rowspan="2" class="border border-black px-2 py-1 text-left">INDIKATOR / SUB INDIKATOR</th>
              <th colspan="5" class="border border-black px-1 py-1">PERWUJUDAN</th>
              <th colspan="5" class="border border-black px-1 py-1">DAMPAK</th>
              <th rowspan="2" class="border border-black px-2 py-1 w-48 text-left">BUKTI DUKUNG</th>
            </tr>
            <tr class="bg-gray-50 text-[9px]">
              <th class="border border-black w-5">4</th><th class="border border-black w-5">3</th><th class="border border-black w-5">2</th><th class="border border-black w-5">1</th><th class="border border-black w-5">0</th>
              <th class="border border-black w-5">4</th><th class="border border-black w-5">3</th><th class="border border-black w-5">2</th><th class="border border-black w-5">1</th><th class="border border-black w-5">0</th>
            </tr>
          </thead>
          <tbody>
            <template v-for="row in groupedRows(sec)" :key="row.key">
              <tr v-if="row.type === 'group'" class="bg-gray-100 font-bold">
                <td colspan="13" class="border border-black px-2 py-1">{{ row.label }}</td>
              </tr>
              <tr v-else>
                <td class="border border-black px-1.5 py-1 text-center">{{ row.ind.nomorDisplay }}</td>
                <td class="border border-black px-2 py-1">{{ row.ind.text }}</td>
                <template v-for="s in [4, 3, 2, 1, 0]" :key="`p-${s}`">
                  <td class="border border-black text-center font-bold">
                    {{ assessmentsMap[`${sec.code}::${row.ind.code}`]?.skor === s ? s : '' }}
                  </td>
                </template>
                <template v-for="s in [4, 3, 2, 1, 0]" :key="`d-${s}`">
                  <td class="border border-black text-center font-bold">
                    {{ assessmentsMap[`${sec.code}::${row.ind.code}`]?.skor_dampak === s ? s : '' }}
                  </td>
                </template>
                <td class="border border-black px-2 py-1 text-[9px] break-all">
                  <div v-for="ev in (evidencesMap[`${sec.code}::${row.ind.code}`] || [])" :key="ev.id" class="mb-0.5">
                    • <a :href="ev.url" class="underline">{{ ev.judul_bukti }}</a>
                  </div>
                  <span v-if="!(evidencesMap[`${sec.code}::${row.ind.code}`] || []).length" class="text-gray-400">-</span>
                </td>
              </tr>
            </template>
            <tr class="font-bold bg-gray-100">
              <td colspan="2" class="border border-black px-2 py-1">SKOR TOTAL &amp; NILAI</td>
              <td colspan="5" class="border border-black px-2 py-1 text-center">
                Total: {{ summary.sectionSummaries?.[sec.code]?.totalSkor || 0 }} ({{ fmtScore(summary.sectionSummaries?.[sec.code]?.nilaiPerwujudan) }})
              </td>
              <td colspan="5" class="border border-black px-2 py-1 text-center">
                Total: {{ summary.sectionSummaries?.[sec.code]?.totalSkorDampak || 0 }} ({{ fmtScore(summary.sectionSummaries?.[sec.code]?.nilaiDampak) }})
              </td>
              <td class="border border-black px-2 py-1">Rata: {{ fmtScore(summary.sectionSummaries?.[sec.code]?.nilai) }}</td>
            </tr>
          </tbody>
        </table>

        <table v-else class="w-full border-collapse border border-black text-[10px]">
          <thead>
            <tr class="bg-gray-100">
              <th rowspan="2" class="border border-black px-1.5 py-1 w-10">BUTIR</th>
              <th rowspan="2" class="border border-black px-2 py-1 text-left">INDIKATOR / SUB INDIKATOR</th>
              <th colspan="4" class="border border-black px-1 py-1">SKOR</th>
              <th rowspan="2" class="border border-black px-2 py-1 w-56 text-left">BUKTI DUKUNG (LINK AKTIF PDF)</th>
            </tr>
            <tr class="bg-gray-50 text-[9px]">
              <th class="border border-black w-7">4</th><th class="border border-black w-7">3</th><th class="border border-black w-7">2</th><th class="border border-black w-7">1</th>
            </tr>
          </thead>
          <tbody>
            <template v-for="row in groupedRows(sec)" :key="row.key">
              <tr v-if="row.type === 'group'" class="bg-gray-100 font-bold">
                <td colspan="7" class="border border-black px-2 py-1">{{ row.label }}</td>
              </tr>
              <tr v-else>
                <td class="border border-black px-1.5 py-1 text-center">{{ row.ind.nomorDisplay }}</td>
                <td class="border border-black px-2 py-1">{{ row.ind.text }}</td>
                <template v-for="s in [4, 3, 2, 1]" :key="`s-${s}`">
                  <td class="border border-black text-center font-bold">
                    {{ assessmentsMap[`${sec.code}::${row.ind.code}`]?.skor === s ? s : '' }}
                  </td>
                </template>
                <td class="border border-black px-2 py-1 text-[9px] break-all">
                  <div v-for="ev in (evidencesMap[`${sec.code}::${row.ind.code}`] || [])" :key="ev.id" class="mb-0.5">
                    • <a :href="ev.url" class="underline text-blue-800">{{ ev.judul_bukti }}</a>
                  </div>
                  <span v-if="!(evidencesMap[`${sec.code}::${row.ind.code}`] || []).length" class="text-gray-400">-</span>
                </td>
              </tr>
            </template>
            <tr class="font-bold bg-gray-50">
              <td colspan="2" class="border border-black px-2 py-1">JUMLAH SKOR PER KOLOM</td>
              <td class="border border-black text-center">{{ summary.sectionSummaries?.[sec.code]?.count4 || 0 }}</td>
              <td class="border border-black text-center">{{ summary.sectionSummaries?.[sec.code]?.count3 || 0 }}</td>
              <td class="border border-black text-center">{{ summary.sectionSummaries?.[sec.code]?.count2 || 0 }}</td>
              <td class="border border-black text-center">{{ summary.sectionSummaries?.[sec.code]?.count1 || 0 }}</td>
              <td class="border border-black px-2 py-1">
                Total: {{ summary.sectionSummaries?.[sec.code]?.totalSkor || 0 }} / {{ summary.sectionSummaries?.[sec.code]?.maxPossibleScore || 0 }}
                • Nilai: {{ fmtScore(summary.sectionSummaries?.[sec.code]?.nilai) }}
              </td>
            </tr>
          </tbody>
        </table>
      </section>
    </template>

    <!-- 5. LEMBAR REKOMENDASI -->
    <section v-if="includeSections.rekomendasi" class="pkks-page pkks-page-break p-4">
      <div class="text-center font-bold uppercase mb-4">
        <h2 class="text-sm">REKOMENDASI HASIL PENILAIAN KINERJA KEPALA SEKOLAH</h2>
        <p class="text-xs">JENJANG SMA TAHUN {{ period.tahun }}</p>
      </div>

      <table class="w-full border-collapse border border-black text-[11px]">
        <thead>
          <tr class="bg-gray-100">
            <th class="border border-black px-2 py-1.5 w-10">NO</th>
            <th class="border border-black px-2 py-1.5 text-left w-56">ASPEK PENILAIAN</th>
            <th class="border border-black px-2 py-1.5 text-left">CATATAN &amp; REKOMENDASI PENGAWAS</th>
            <th class="border border-black px-2 py-1.5 text-left">RENCANA TINDAK LANJUT SEKOLAH</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="asp in recommendationAspects" :key="`pr-rec-${asp.code}`">
            <td class="border border-black px-2 py-2 text-center align-top">{{ asp.no }}</td>
            <td class="border border-black px-2 py-2 font-bold align-top">{{ asp.title }}</td>
            <td class="border border-black px-2 py-2 align-top whitespace-pre-line">
              <div v-if="recommendationsMap[asp.code]?.catatan"><strong>Catatan:</strong> {{ recommendationsMap[asp.code].catatan }}</div>
              <div v-if="recommendationsMap[asp.code]?.rekomendasi" class="mt-1"><strong>Rekomendasi:</strong> {{ recommendationsMap[asp.code].rekomendasi }}</div>
              <span v-if="!recommendationsMap[asp.code]?.catatan && !recommendationsMap[asp.code]?.rekomendasi" class="text-gray-400">-</span>
            </td>
            <td class="border border-black px-2 py-2 align-top whitespace-pre-line">
              {{ recommendationsMap[asp.code]?.rtl_sekolah || '-' }}
            </td>
          </tr>
        </tbody>
      </table>

      <div class="grid grid-cols-3 gap-4 text-center text-xs mt-12">
        <div>
          <p class="font-semibold">Penilai 1,</p>
          <div class="h-14"></div>
          <p class="font-bold underline">{{ period.penilai1_nama }}</p>
          <p>NIP. {{ period.penilai1_nip || '-' }}</p>
        </div>
        <div>
          <p class="font-semibold">Penilai 2,</p>
          <div class="h-14"></div>
          <p class="font-bold underline">{{ penilai2Info.nama || '........................................' }}</p>
          <p>NIP. {{ penilai2Info.nip || '-' }}</p>
        </div>
        <div>
          <p class="font-semibold">KS yang dinilai,</p>
          <div class="h-14"></div>
          <p class="font-bold underline">{{ period.ks_nama }}</p>
          <p>NIP. {{ period.ks_nip || '-' }}</p>
        </div>
      </div>
    </section>

    <!-- 6. TAMBAHAN: BERITA ACARA & DAFTAR HADIR VISITASI HARI-H -->
    <template v-if="includeSections.visitasi">
      <section class="pkks-page pkks-page-break p-6">
        <div class="text-center border-b-2 border-black pb-2 mb-5">
          <h2 class="text-base font-extrabold uppercase">BERITA ACARA PELAKSANAAN VISITASI</h2>
          <p class="text-xs font-bold uppercase">PENILAIAN KINERJA KEPALA SEKOLAH (PKKS) TAHUN {{ period.tahun }}</p>
          <p class="text-xs uppercase">{{ period.sekolah_nama }}</p>
        </div>

        <p class="text-xs leading-relaxed text-justify mb-4">
          Pada hari ini, <strong>{{ visitasiInfo.hari || '....................' }}</strong> tanggal
          <strong>{{ period.penilai1_tanggal ? formatTgl(period.penilai1_tanggal) : '........................................' }}</strong>
          bertempat di <strong>{{ visitasiInfo.tempat || period.sekolah_nama }}</strong>, telah dilaksanakan kegiatan
          Visitasi dan Verifikasi <strong>Penilaian Kinerja Kepala Sekolah (PKKS) Tahun {{ period.tahun }}</strong>
          terhadap:
        </p>

        <table class="w-full text-xs mb-4">
          <tbody>
            <tr><td class="w-44 py-1 pl-4">Nama Kepala Sekolah</td><td class="w-4">:</td><td class="font-bold">{{ period.ks_nama }}</td></tr>
            <tr><td class="py-1 pl-4">NIP</td><td>:</td><td>{{ period.ks_nip || '-' }}</td></tr>
            <tr><td class="py-1 pl-4">Unit Kerja</td><td>:</td><td>{{ period.sekolah_nama }}</td></tr>
            <tr><td class="py-1 pl-4">Fokus Praktik Kinerja</td><td>:</td><td>{{ chosenPraktik.kode }}. {{ chosenPraktik.judul }}</td></tr>
            <tr><td class="py-1 pl-4">Hasil Nilai Akhir / Sebutan</td><td>:</td><td class="font-bold">{{ fmtScore(summary.rekap?.nilaiAkhir) }} ({{ summary.rekap?.predikat?.sebutan }})</td></tr>
          </tbody>
        </table>

        <p class="text-xs leading-relaxed text-justify mb-4">
          Pelaksanaan PKKS meliputi telaah dokumen bukti dukung fisik dan digital pada portal SISARPRA, observasi
          lingkungan sekolah dan proses pembelajaran, serta konfirmasi/wawancara dengan warga sekolah oleh Pengawas
          Sekolah Cabang Dinas Pendidikan Wilayah II Provinsi Jawa Tengah.
        </p>

        <p class="text-xs leading-relaxed text-justify mb-8">
          Demikian Berita Acara ini dibuat dengan sesungguhnya untuk dapat dipergunakan sebagaimana mestinya.
        </p>

        <div class="grid grid-cols-2 gap-8 text-center text-xs mt-10">
          <div>
            <p class="font-semibold">Kepala Sekolah yang Dinilai,</p>
            <div class="h-16"></div>
            <p class="font-bold underline">{{ period.ks_nama }}</p>
            <p>NIP. {{ period.ks_nip || '-' }}</p>
          </div>
          <div>
            <p class="font-semibold">Semarang, {{ period.penilai1_tanggal ? formatTgl(period.penilai1_tanggal) : '....................' }}</p>
            <p class="font-semibold">Pengawas Sekolah / Penilai 1,</p>
            <div class="h-16"></div>
            <p class="font-bold underline">{{ period.penilai1_nama }}</p>
            <p>NIP. {{ period.penilai1_nip || '-' }}</p>
          </div>
        </div>
      </section>

      <section class="pkks-page p-6">
        <div class="text-center border-b-2 border-black pb-2 mb-4">
          <h2 class="text-base font-extrabold uppercase">DAFTAR HADIR VISITASI PKKS TAHUN {{ period.tahun }}</h2>
          <p class="text-xs">{{ period.sekolah_nama }} • Tanggal: {{ period.penilai1_tanggal ? formatTgl(period.penilai1_tanggal) : '........................................' }}</p>
        </div>

        <table class="w-full border-collapse border border-black text-xs">
          <thead>
            <tr class="bg-gray-100">
              <th class="border border-black px-2 py-2 w-10">NO</th>
              <th class="border border-black px-2 py-2 text-left">NAMA LENGKAP</th>
              <th class="border border-black px-2 py-2 text-left w-48">JABATAN / UNSUR</th>
              <th class="border border-black px-2 py-2 w-40">TANDA TANGAN</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(att, idx) in attendanceRows" :key="`att-${idx}`">
              <td class="border border-black px-2 py-2.5 text-center">{{ idx + 1 }}</td>
              <td class="border border-black px-2 py-2.5">{{ att.nama || '' }}</td>
              <td class="border border-black px-2 py-2.5">{{ att.jabatan || '' }}</td>
              <td class="border border-black px-2 py-2.5 text-[10px] text-gray-500">
                <span :class="idx % 2 === 0 ? 'block text-left' : 'block text-center'">{{ idx + 1 }}. ....................</span>
              </td>
            </tr>
          </tbody>
        </table>

        <div class="grid grid-cols-2 gap-8 text-center text-xs mt-10">
          <div>
            <p class="font-semibold">Mengetahui,</p>
            <p class="font-semibold">Kepala {{ period.sekolah_nama }}</p>
            <div class="h-14"></div>
            <p class="font-bold underline">{{ period.ks_nama }}</p>
          </div>
          <div>
            <p class="font-semibold">Pengawas Sekolah / Penilai,</p>
            <div class="h-14"></div>
            <p class="font-bold underline">{{ period.penilai1_nama }}</p>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
@media print {
  @page {
    size: A4 portrait;
    margin: 10mm;
  }
  .pkks-page-break {
    break-after: page;
    page-break-after: always;
  }
}
</style>
