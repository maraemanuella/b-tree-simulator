const fs = require('fs')
const path = require('path')
const ts = require('typescript') // dependência de desenvolvimento declarada no package.json
const base = path.join(__dirname, '..')
const errors = []
let checked = 0
function walk(folder) {
  for (const item of fs.readdirSync(folder, { withFileTypes:true })) {
    if (['.verify-core', 'node_modules', 'dist', '.next'].includes(item.name)) continue
    const file = path.join(folder,item.name)
    if (item.isDirectory()) { walk(file); continue }
    if (!/\.tsx?$/.test(item.name)) continue
    const source = fs.readFileSync(file,'utf8')
    const result = ts.transpileModule(source, { fileName:file, compilerOptions: {jsx:ts.JsxEmit.ReactJSX, module:ts.ModuleKind.ESNext, target:ts.ScriptTarget.ES2022}, reportDiagnostics:true })
    checked++
    for (const diagnostic of result.diagnostics || []) {
      if (diagnostic.category === ts.DiagnosticCategory.Error) errors.push(`${file}: ${ts.flattenDiagnosticMessageText(diagnostic.messageText,' ')}`)
    }
    for (const match of source.matchAll(/(?:from|import\()\s*["'](@\/[^"']+|\.\.?\/[^"']+)["']/g)) {
      const spec = match[1]
      const target = spec.startsWith('@/') ? path.join(base, spec.slice(2)) : path.resolve(path.dirname(file), spec)
      if (![target,target+'.ts',target+'.tsx',target+'.js',path.join(target,'index.ts'),path.join(target,'index.tsx')].some(fs.existsSync)) {
        errors.push(`Import não resolvido: ${path.relative(base,file)} -> ${spec}`)
      }
    }
  }
}
for (const directory of ['app','components','hooks','lib']) walk(path.join(base,directory))
if (errors.length) { console.error(errors.join('\n')); process.exit(1) }
console.log(`OK: ${checked} fontes TypeScript/TSX analisados (sintaxe e imports internos).`)
