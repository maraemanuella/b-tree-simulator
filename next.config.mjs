/** Exportação estática: out/; o prefixo é opcional em desenvolvimento. */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || ''
if (basePath && !/^\/[A-Za-z0-9._-]+$/.test(basePath)) {
  throw new Error('NEXT_PUBLIC_BASE_PATH deve ser vazio ou /nome-do-repositorio.')
}
const nextConfig = {
  reactStrictMode: true,
  images: { unoptimized: true },
  output: 'export',
  basePath,
  trailingSlash: true,
}
export default nextConfig
