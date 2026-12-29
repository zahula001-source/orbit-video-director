// Optional command-line conversion for coding assistants. Node.js 22+, no dependencies.
'use strict'
const fs=require('node:fs')
const path=require('node:path')
require('./orbit.js')
try {
  const [file,target]=process.argv.slice(2)
  if(!file||!target||path.extname(target).toLowerCase()!=='.orbit')
    throw Error('node convert.cjs input.json output.orbit')
  if(!fs.statSync(file).isFile()||fs.statSync(file).size>1048576)
    throw Error('Hãy chọn tệp JSON tối đa 1 MB.')
  const q=globalThis.OrbitDirector.compile(fs.readFileSync(file,'utf8'))
  fs.writeFileSync(target,JSON.stringify(q),{encoding:'utf8',flag:'wx'})
  process.stdout.write(JSON.stringify({project:target,scenes:q.scenes.length,models:Object.keys(q.files).length})+'\n')
} catch(e) {
  console.error(e.code==='EEXIST'?'Tệp đích đã có. Hãy chọn tên mới.':e.message)
  process.exitCode=1
}
