// Publicação manual. Não executa nada até o usuário chamar npm run deploy.
const {execFileSync, spawnSync} = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')
const root = path.resolve(__dirname, '..')
function main() {
  let prefix = process.env.NEXT_PUBLIC_BASE_PATH
  if (prefix === undefined) {
    const remote = execFileSync('git', ['remote', 'get-url', 'origin'], {cwd:root, encoding:'utf8'}).trim()
    const match = remote.match(/^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/i)
    if (!match) throw new Error('Não foi possível identificar um repositório GitHub no remote origin. Configure NEXT_PUBLIC_BASE_PATH explicitamente.')
    prefix = match[2].toLowerCase() === `${match[1].toLowerCase()}.github.io` ? '' : `/${match[2]}`
  }
  const env = {...process.env, NEXT_PUBLIC_BASE_PATH: prefix}
  function run(file, args) {
    const result = spawnSync(process.execPath, [require.resolve(file), ...args], {cwd:root, env, stdio:'inherit'})
    if (result.error) throw result.error
    if (result.status !== 0) throw new Error(`Falha na execução de ${file}.`)
  }
  console.log(`Exportando para GitHub Pages (basePath: ${prefix || '/'})`)
  run('next/dist/bin/next', ['build'])
  if (!fs.existsSync(path.join(root,'out','index.html'))) throw new Error('Exportação estática não encontrada em out/index.html.')
  run('gh-pages/bin/gh-pages.js', ['-d','out','--dotfiles','--nojekyll'])
}
try { main() } catch(error) { console.error(error.message); process.exitCode = 1 }
