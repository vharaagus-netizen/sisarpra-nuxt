const matchesPrefix = (path: string, prefix: string) =>
  path === prefix || path.startsWith(`${prefix}/`)

export default defineNuxtRouteMiddleware(async (to) => {
  const { user, fetchUser, isStaff, isKepalaSekolah, isPengawas, isSiswa } = useAuth()

  // Selalu pastikan user sudah dimuat
  if (!user.value) {
    await fetchUser()
  }

  // Jika belum login dan bukan di halaman login
  if (!user.value && to.path !== '/login') {
    return navigateTo('/login')
  }

  const homeRoute = isPengawas.value || isKepalaSekolah.value ? '/pkks' : '/dashboard'

  // Jika sudah login dan mencoba membuka halaman login atau root path '/'
  if (user.value && (to.path === '/login' || to.path === '/')) {
    return navigateTo(homeRoute)
  }

  if (to.path === '/' && !user.value) {
    return navigateTo('/login')
  }

  if (!user.value) return

  // Isolasi total role Pengawas: hanya diizinkan membuka /pkks
  if (isPengawas.value) {
    if (!matchesPrefix(to.path, '/pkks')) {
      return navigateTo('/pkks')
    }
    return
  }

  // Pembatasan ketat role Kepala Sekolah: hanya PKKS, Peminjaman Ruang, Peminjaman Barang, dan Rekapitulasi Peminjaman
  if (isKepalaSekolah.value) {
    const ksAllowedRoutes = ['/pkks', '/rooms', '/items', '/reports']
    if (!ksAllowedRoutes.some((prefix) => matchesPrefix(to.path, prefix))) {
      return navigateTo('/pkks')
    }
    return
  }

  // Siswa tidak diperkenankan mengakses modul PKKS maupun Rekapitulasi
  if (isSiswa.value && matchesPrefix(to.path, '/pkks')) {
    return navigateTo('/dashboard')
  }

  // Rekapitulasi Peminjaman (/reports) khusus Admin, Petugas, dan Kepala Sekolah
  if (matchesPrefix(to.path, '/reports')) {
    if (!isStaff.value && !isKepalaSekolah.value) {
      return navigateTo('/dashboard')
    }
  }

  // Proteksi halaman operasional khusus Petugas / Admin
  const staffOnlyRoutes = ['/manage', '/approvals', '/procurements', '/books', '/disposals']
  if (staffOnlyRoutes.some((prefix) => matchesPrefix(to.path, prefix))) {
    if (!isStaff.value) {
      return navigateTo('/dashboard')
    }
  }
})
