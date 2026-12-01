import ExcelJS from 'exceljs'
import { requirePkksViewer } from '~/server/utils/auth'
import { getFullPkksPayload, parseJsonObject } from '~/server/utils/pkks-service'
import { getPraktikKinerjaOption } from '~/server/utils/pkks-template'

function formatDateIso(val: any): string {
  if (!val) return '-'
  if (val instanceof Date) return val.toISOString().split('T')[0]
  return String(val).split('T')[0]
}

function roundTwo(val: number): number {
  return Math.round(val * 100) / 100
}

export default defineEventHandler(async (event) => {
  await requirePkksViewer(event)
  const query = getQuery(event)
  const tahun = query.tahun ? Number(query.tahun) : null
  const payload = await getFullPkksPayload(tahun)

  const {
    period,
    sections,
    assessments,
    evidences,
    recommendations,
    recommendationAspects,
    summary
  } = payload

  const ksInfo = parseJsonObject<Record<string, any>>(period.ks_identitas_json, {})
  const sekolahInfo = parseJsonObject<Record<string, any>>(period.sekolah_identitas_json, {})
  const penilai2Info = parseJsonObject<Record<string, any>>(period.penilai2_json, {})
  const chosenPraktik = getPraktikKinerjaOption(period.praktik_pilihan_kode)

  const assessmentMap = new Map<string, any>()
  for (const a of assessments) {
    assessmentMap.set(`${a.section_code}::${a.indicator_code}`, a)
  }

  const evidenceMap = new Map<string, any[]>()
  for (const ev of evidences) {
    const k = `${ev.section_code}::${ev.indicator_code}`
    const arr = evidenceMap.get(k) || []
    arr.push(ev)
    evidenceMap.set(k, arr)
  }

  const recMap = new Map<string, any>()
  for (const r of recommendations) {
    recMap.set(r.aspect_code, r)
  }

  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'SISARPRA - SMA NUSAPUTERA SEMARANG'
  workbook.created = new Date()

  // 1. Sheet Identitas
  const idSheet = workbook.addWorksheet('Identitas')
  idSheet.columns = [
    { key: 'a', width: 6 },
    { key: 'b', width: 32 },
    { key: 'c', width: 4 },
    { key: 'd', width: 52 }
  ]
  idSheet.addRow(['', period.judul || 'PENILAIAN KINERJA KEPALA SEKOLAH (PKKS)'])
  idSheet.addRow(['', `TAHUN ${period.tahun} — CABANG DINAS PENDIDIKAN WILAYAH II JAWA TENGAH`])
  idSheet.addRow(['', `Jangka Waktu: ${formatDateIso(period.tanggal_mulai)} s.d ${formatDateIso(period.tanggal_selesai)}`])
  idSheet.addRow([])
  idSheet.addRow(['a.', 'Nama KS yang dinilai', ':', period.ks_nama])
  idSheet.addRow(['', 'NIP', ':', period.ks_nip || '-'])
  idSheet.addRow(['', 'NUPTK', ':', ksInfo.nuptk || '-'])
  idSheet.addRow(['', 'Tempat / Tgl Lahir', ':', ksInfo.ttl || '-'])
  idSheet.addRow(['', 'Pangkat / Gol. / TMT', ':', ksInfo.pangkat_gol_tmt || '-'])
  idSheet.addRow(['', 'Jabatan', ':', ksInfo.jabatan || 'Kepala Sekolah'])
  idSheet.addRow(['', 'Masa Kerja', ':', ksInfo.masa_kerja || '-'])
  idSheet.addRow(['', 'Pendidikan Terakhir', ':', ksInfo.pend_terakhir || '-'])
  idSheet.addRow(['', 'TMT KS', ':', ksInfo.tmt_ks || '-'])
  idSheet.addRow([])
  idSheet.addRow(['b.', 'Nama Sekolah', ':', period.sekolah_nama])
  idSheet.addRow(['', 'Telepon', ':', sekolahInfo.telepon || '-'])
  idSheet.addRow(['', 'Alamat', ':', sekolahInfo.alamat || '-'])
  idSheet.addRow(['', 'Kecamatan', ':', sekolahInfo.kecamatan || '-'])
  idSheet.addRow(['', 'Kabupaten / Kota', ':', sekolahInfo.kabupaten || '-'])
  idSheet.addRow(['', 'Provinsi', ':', sekolahInfo.provinsi || 'Jawa Tengah'])
  idSheet.addRow([])
  idSheet.addRow(['c.', 'Nama Penilai 1', ':', period.penilai1_nama])
  idSheet.addRow(['', 'NIP Penilai 1', ':', period.penilai1_nip || '-'])
  idSheet.addRow(['', 'Jabatan / Unit Kerja', ':', `${period.penilai1_jabatan || '-'} / ${period.penilai1_unit_kerja || '-'}`])
  idSheet.addRow(['', 'Tanggal Pelaksanaan', ':', formatDateIso(period.penilai1_tanggal)])
  if (penilai2Info.nama) {
    idSheet.addRow(['', 'Nama Penilai 2', ':', penilai2Info.nama])
    idSheet.addRow(['', 'NIP Penilai 2', ':', penilai2Info.nip || '-'])
  }
  idSheet.addRow([])
  idSheet.addRow(['', 'Fokus Praktik Kinerja', ':', `${chosenPraktik.kode}. ${chosenPraktik.judul}`])
  idSheet.getRow(1).font = { bold: true, size: 14 }
  idSheet.getRow(2).font = { bold: true, size: 11 }

  // 2. Sheet Rekapitulasi Nilai
  const rekapSheet = workbook.addWorksheet('Rekapitulasi')
  rekapSheet.columns = [
    { key: 'no', width: 8 },
    { key: 'aspek', width: 64 },
    { key: 'nilai', width: 16 }
  ]
  rekapSheet.addRow(['', `REKAPITULASI HASIL PENILAIAN KINERJA KEPALA SEKOLAH TAHUN ${period.tahun}`]).font = {
    bold: true,
    size: 13
  }
  rekapSheet.addRow([])
  const rkHead = rekapSheet.addRow(['NO', 'KOMPONEN / ASPEK PENILAIAN', 'NILAI'])
  rkHead.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  rkHead.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4F46E5' } }

  rekapSheet.addRow([1, 'Pelaksanaan Tugas Satuan Pendidikan', roundTwo(summary.rekap.nilaiTugasSatpen)])
  rekapSheet.addRow([
    2,
    `Praktik Kinerja (${chosenPraktik.kode}. ${chosenPraktik.judul})`,
    roundTwo(summary.rekap.nilaiPraktikKinerja)
  ])
  rekapSheet.addRow([3, 'Perilaku Kerja (BerAKHLAK)', roundTwo(summary.rekap.nilaiPerilakuKerja)])
  rekapSheet.addRow(['4a', '  - Kompetensi Kepribadian', roundTwo(summary.rekap.nilaiKepribadian)])
  rekapSheet.addRow(['4b', '  - Kompetensi Sosial', roundTwo(summary.rekap.nilaiSosial)])
  rekapSheet.addRow(['4c', '  - Kompetensi Profesional', roundTwo(summary.rekap.nilaiProfesional)])
  rekapSheet.addRow([4, 'Rata-rata Model Kompetensi Kepala Sekolah', roundTwo(summary.rekap.nilaiModelKompetensi)]).font = {
    bold: true
  }
  rekapSheet.addRow([5, 'Kepemimpinan Kepala Sekolah dalam Pengelolaan Satuan Pendidikan', roundTwo(summary.rekap.nilaiKepemimpinan)])
  rekapSheet.addRow([])
  const finalRow = rekapSheet.addRow([
    '',
    'NILAI AKHIR PENILAIAN KINERJA KEPALA SEKOLAH',
    roundTwo(summary.rekap.nilaiAkhir)
  ])
  finalRow.font = { bold: true, size: 12 }
  finalRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE0E7FF' } }
  rekapSheet.addRow(['', 'PREDIKAT / SEBUTAN', summary.rekap.predikat.sebutan]).font = { bold: true }
  rekapSheet.addRow(['', 'KETERANGAN', summary.rekap.predikat.deskripsi])

  // 3. Sheet per Instrumen (7 lembar)
  const sheetNames: Record<string, string> = {
    tugas_satpen: '1_Tugas_Satpen',
    praktik_kinerja: '2_Praktik_Kinerja',
    perilaku_kerja: '3_Perilaku_Kerja',
    kepribadian: '4_Kepribadian',
    sosial: '5_Sosial',
    profesional: '6_Profesional',
    kepemimpinan: '7_Kepemimpinan_KS'
  }

  for (const sec of sections) {
    const ws = workbook.addWorksheet(sheetNames[sec.code] || sec.shortTitle)
    const secSum = summary.sectionSummaries[sec.code]

    if (sec.scoringType === 'dual') {
      ws.columns = [
        { key: 'no', width: 8 },
        { key: 'ind', width: 58 },
        { key: 'p', width: 14 },
        { key: 'd', width: 14 },
        { key: 'status', width: 14 },
        { key: 'bukti', width: 46 }
      ]
      ws.addRow(['', sec.title]).font = { bold: true, size: 12 }
      const hdr = ws.addRow(['BUTIR', 'INDIKATOR / SUB INDIKATOR', 'PERWUJUDAN (0-4)', 'DAMPAK (0-4)', 'STATUS BERKAS', 'BUKTI DUKUNG'])
      hdr.font = { bold: true, color: { argb: 'FFFFFFFF' } }
      hdr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEA580C' } }

      let lastSub = ''
      for (const ind of sec.indicators) {
        if (ind.subGroup && ind.subGroup !== lastSub) {
          lastSub = ind.subGroup
          ws.addRow([ind.nomorDisplay, ind.subGroup]).font = { bold: true }
        }
        const a = assessmentMap.get(`${sec.code}::${ind.code}`)
        const evs = evidenceMap.get(`${sec.code}::${ind.code}`) || []
        const buktiText = evs.map((e: any) => `${e.judul_bukti} (${e.url})`).join('\n') || '-'
        ws.addRow([
          '',
          ind.text,
          a?.skor ?? '-',
          a?.skor_dampak ?? '-',
          a?.status_kesiapan || 'belum_ada',
          buktiText
        ])
      }
      ws.addRow([])
      ws.addRow(['', 'SKOR TOTAL', secSum?.totalSkor || 0, secSum?.totalSkorDampak || 0]).font = { bold: true }
      ws.addRow(['', 'NILAI PER ASPEK', roundTwo(secSum?.nilaiPerwujudan || 0), roundTwo(secSum?.nilaiDampak || 0)]).font = {
        bold: true
      }
      ws.addRow(['', 'NILAI RATA-RATA PERILAKU KERJA', roundTwo(secSum?.nilai || 0)]).font = { bold: true }
    } else {
      ws.columns = [
        { key: 'no', width: 9 },
        { key: 'ind', width: 60 },
        { key: 's4', width: 6 },
        { key: 's3', width: 6 },
        { key: 's2', width: 6 },
        { key: 's1', width: 6 },
        { key: 'status', width: 14 },
        { key: 'bukti', width: 46 }
      ]
      ws.addRow(['', sec.title]).font = { bold: true, size: 12 }
      const hdr = ws.addRow(['BUTIR', 'INDIKATOR / SUB INDIKATOR', '4', '3', '2', '1', 'STATUS', 'BUKTI DUKUNG'])
      hdr.font = { bold: true, color: { argb: 'FFFFFFFF' } }
      hdr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEA580C' } }

      let lastSub = ''
      for (const ind of sec.indicators) {
        if (ind.subGroup && ind.subGroup !== lastSub) {
          lastSub = ind.subGroup
          ws.addRow(['', ind.subGroup]).font = { bold: true }
        }
        const a = assessmentMap.get(`${sec.code}::${ind.code}`)
        const evs = evidenceMap.get(`${sec.code}::${ind.code}`) || []
        const s = a?.skor
        const buktiText = evs.map((e: any) => `${e.judul_bukti} (${e.url})`).join('\n') || '-'
        ws.addRow([
          ind.nomorDisplay,
          ind.text,
          s === 4 ? 4 : '',
          s === 3 ? 3 : '',
          s === 2 ? 2 : '',
          s === 1 ? 1 : '',
          a?.status_kesiapan || 'belum_ada',
          buktiText
        ])
      }
      ws.addRow([])
      ws.addRow([
        '',
        'JUMLAH SKOR PER KOLOM',
        secSum?.count4 || 0,
        secSum?.count3 || 0,
        secSum?.count2 || 0,
        secSum?.count1 || 0
      ]).font = { bold: true }
      ws.addRow(['', 'SKOR TOTAL', secSum?.totalSkor || 0]).font = { bold: true }
      ws.addRow(['', `NILAI ${sec.title.toUpperCase()}`, roundTwo(secSum?.nilai || 0)]).font = { bold: true }
    }
  }

  // 4. Sheet Rekomendasi & RTL
  const recSheet = workbook.addWorksheet('Rekomendasi & RTL')
  recSheet.columns = [
    { key: 'no', width: 6 },
    { key: 'aspek', width: 42 },
    { key: 'catatan', width: 38 },
    { key: 'rekomendasi', width: 38 },
    { key: 'rtl', width: 38 }
  ]
  const recHdr = recSheet.addRow(['NO', 'ASPEK PENILAIAN', 'CATATAN PENGAWAS', 'REKOMENDASI PENGAWAS', 'RTL SEKOLAH'])
  recHdr.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  recHdr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } }

  for (const asp of recommendationAspects) {
    const r = recMap.get(asp.code)
    recSheet.addRow([asp.no, asp.title, r?.catatan || '-', r?.rekomendasi || '-', r?.rtl_sekolah || '-'])
  }

  // 5. Sheet Daftar Indeks Bukti
  const evSheet = workbook.addWorksheet('Daftar Indeks Bukti')
  evSheet.columns = [
    { key: 'no', width: 6 },
    { key: 'bagian', width: 28 },
    { key: 'butir', width: 12 },
    { key: 'judul', width: 36 },
    { key: 'tipe', width: 16 },
    { key: 'pengunggah', width: 26 },
    { key: 'url', width: 62 }
  ]
  const evHdr = evSheet.addRow(['NO', 'BAGIAN INSTRUMEN', 'KODE BUTIR', 'JUDUL BUKTI DUKUNG', 'TIPE', 'PENGUNGGAH', 'TAUTAN / URL BUKTI'])
  evHdr.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  evHdr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } }

  const sectionTitleMap = new Map(sections.map((s) => [s.code, s.title]))
  evidences.forEach((ev: any, idx: number) => {
    evSheet.addRow([
      idx + 1,
      sectionTitleMap.get(ev.section_code) || ev.section_code,
      ev.indicator_code,
      ev.judul_bukti,
      ev.tipe_bukti,
      ev.uploader?.name || '-',
      ev.url
    ])
  })

  const buffer = await workbook.xlsx.writeBuffer()
  setHeader(event, 'Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  setHeader(event, 'Content-Disposition', `attachment; filename="PKKS_SMA_Nusaputera_${period.tahun}.xlsx"`)
  return buffer
})
