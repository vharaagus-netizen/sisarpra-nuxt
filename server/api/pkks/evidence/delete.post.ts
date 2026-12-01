import { prisma } from '~/server/utils/prisma'
import { requirePkksEvidenceContributor } from '~/server/utils/auth'

export default defineEventHandler(async (event) => {
  const user = await requirePkksEvidenceContributor(event)
  const body = await readBody(event)
  const id = body?.id

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'ID bukti dukung wajib disertakan.' })
  }

  const existing = await prisma.pkksEvidence.findUnique({ where: { id: BigInt(id) } })
  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'Bukti dukung tidak ditemukan.' })
  }

  if (user.role === 'guru' && Number(existing.uploaded_by) !== user.id) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Akses ditolak: Guru hanya dapat menghapus bukti dukung yang diunggahnya sendiri.'
    })
  }

  await prisma.pkksEvidence.delete({ where: { id: BigInt(id) } })

  return {
    success: true,
    message: 'Bukti dukung berhasil dihapus.'
  }
})
