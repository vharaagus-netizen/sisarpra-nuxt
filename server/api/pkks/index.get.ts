import { requirePkksViewer } from '~/server/utils/auth'
import { getFullPkksPayload } from '~/server/utils/pkks-service'

export default defineEventHandler(async (event) => {
  await requirePkksViewer(event)
  const query = getQuery(event)
  const tahun = query.tahun ? Number(query.tahun) : null

  const payload = await getFullPkksPayload(tahun)
  return {
    success: true,
    ...payload
  }
})
