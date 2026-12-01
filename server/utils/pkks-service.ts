import { createError } from 'h3'
import { prisma } from './prisma'
import { toUtcDate } from './date'
import {
  buildPkksSections,
  calculatePkksSummary,
  PKKS_RECOMMENDATION_ASPECTS,
  PRAKTIK_KINERJA_OPTIONS,
  type PkksSectionDef,
  type PkksIndicatorDef
} from './pkks-template'

export function parseJsonObject<T = Record<string, any>>(raw: any, fallback: T): T {
  if (!raw) return fallback
  if (typeof raw === 'object' && !Array.isArray(raw)) return raw as T
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as T
      }
    } catch {
      return fallback
    }
  }
  return fallback
}

export async function getOrEnsurePkksPeriod(tahunParam?: number | null) {
  const allPeriods = await prisma.pkksPeriod.findMany({
    orderBy: [{ tahun: 'desc' }],
    select: {
      id: true,
      tahun: true,
      judul: true,
      status_periode: true,
      tanggal_mulai: true,
      tanggal_selesai: true
    }
  })

  if (allPeriods.length === 0) {
    const created = await prisma.pkksPeriod.create({
      data: {
        tahun: 2026,
        judul: 'PENILAIAN KINERJA KEPALA SEKOLAH (PKKS)',
        tanggal_mulai: toUtcDate('2026-01-01'),
        tanggal_selesai: toUtcDate('2026-12-31'),
        status_periode: 'aktif',
        ks_nama: 'Nining Tri Palupi, S.Pd., M.Pd.',
        sekolah_nama: 'SMA Nusaputera Semarang',
        sekolah_identitas_json: {
          alamat: 'Jl. Ki Mangunsarkoro No. 59',
          kabupaten: 'Kota Semarang',
          provinsi: 'Jawa Tengah'
        },
        penilai1_nama: 'LARASATI HURI SAPUTRI, S.Pd, M.Pd.',
        penilai1_nip: '19710803 200604 2 005',
        penilai1_jabatan: 'Pengawas Ahli Madia',
        penilai1_unit_kerja: 'Cabdisdik Wilayah II',
        praktik_pilihan_kode: 7
      }
    })
    return { period: created, periods: [created] }
  }

  let targetPeriod = null
  if (tahunParam && !Number.isNaN(Number(tahunParam))) {
    targetPeriod = await prisma.pkksPeriod.findUnique({
      where: { tahun: Number(tahunParam) }
    })
  }

  if (!targetPeriod) {
    targetPeriod =
      (await prisma.pkksPeriod.findFirst({
        where: { status_periode: 'aktif' },
        orderBy: { tahun: 'desc' }
      })) ||
      (await prisma.pkksPeriod.findFirst({
        orderBy: { tahun: 'desc' }
      }))
  }

  if (!targetPeriod) {
    throw createError({ statusCode: 404, statusMessage: 'Periode PKKS tidak ditemukan.' })
  }

  return { period: targetPeriod, periods: allPeriods }
}

export function resolveSectionsForPeriod(period: any): PkksSectionDef[] {
  const customItems = Array.isArray(period.praktik_custom_items_json)
    ? period.praktik_custom_items_json
    : null
  return buildPkksSections(Number(period.praktik_pilihan_kode || 7), customItems)
}

export function findSectionAndIndicator(
  sections: PkksSectionDef[],
  sectionCode: string,
  indicatorCode: string
): { section: PkksSectionDef; indicator: PkksIndicatorDef } {
  const section = sections.find((s) => s.code === sectionCode)
  if (!section) {
    throw createError({
      statusCode: 422,
      statusMessage: `Bagian instrumen "${sectionCode}" tidak valid.`
    })
  }
  const indicator = section.indicators.find((i) => i.code === indicatorCode)
  if (!indicator) {
    throw createError({
      statusCode: 422,
      statusMessage: `Kode butir indikator "${indicatorCode}" pada bagian "${section.title}" tidak valid.`
    })
  }
  return { section, indicator }
}

export async function getFullPkksPayload(tahunParam?: number | null) {
  const { period, periods } = await getOrEnsurePkksPeriod(tahunParam)

  const [assessments, evidences, recommendations] = await Promise.all([
    prisma.pkksAssessment.findMany({
      where: { period_id: period.id },
      include: {
        assessor: { select: { id: true, name: true, role: true } }
      }
    }),
    prisma.pkksEvidence.findMany({
      where: { period_id: period.id },
      orderBy: [{ created_at: 'desc' }],
      include: {
        uploader: { select: { id: true, name: true, role: true } }
      }
    }),
    prisma.pkksRecommendation.findMany({
      where: { period_id: period.id },
      include: {
        assessor: { select: { id: true, name: true, role: true } }
      }
    })
  ])

  const sections = resolveSectionsForPeriod(period)

  const evidenceCountsByKey = new Map<string, number>()
  for (const ev of evidences) {
    const key = `${ev.section_code}::${ev.indicator_code}`
    evidenceCountsByKey.set(key, (evidenceCountsByKey.get(key) || 0) + 1)
  }

  const summary = calculatePkksSummary(
    sections,
    assessments.map((a) => ({
      section_code: a.section_code,
      indicator_code: a.indicator_code,
      skor: a.skor,
      skor_dampak: a.skor_dampak,
      status_kesiapan: a.status_kesiapan
    })),
    evidenceCountsByKey
  )

  return {
    period,
    periods,
    praktikOptions: PRAKTIK_KINERJA_OPTIONS,
    recommendationAspects: PKKS_RECOMMENDATION_ASPECTS,
    sections,
    assessments,
    evidences,
    recommendations,
    summary
  }
}
