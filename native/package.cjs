const { packager } = require('@electron/packager')
const path = require('node:path')
const {execFileSync} = require('node:child_process')
const root = path.resolve(__dirname,'..')

// Package only the runtime files. Local test data and repository metadata stay out.
const assets = new Set(['index.html','style.css','desktop.js','apps.js','navigation.js',
  'browser.js','lake.png','midnight.svg','package.json','native','native/main.cjs','native/preload.cjs'])
async function build() {
  const [target] = await packager({
    dir:root,
    name:'Midnight OS',
    appBundleId:'app.midnightos.desktop',
    icon:process.platform==='linux' ? undefined : path.join(__dirname,'midnight'),
    out:path.join(root,'dist'),
    electronVersion:require('electron/package.json').version,
    overwrite:true,asar:true,prune:false,
    ignore:name=>!!name && !assets.has(name.replaceAll('\\','/').replace(/^\//,''))
  })
  if (process.platform === 'darwin') {
    execFileSync('codesign',['--force','--deep','--sign','-', path.join(target,'Midnight OS.app')],{stdio:'inherit'})
  }
  console.log(target)
}
build().catch(error=>{console.error(error);process.exitCode=1})
