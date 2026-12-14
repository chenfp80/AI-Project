'use strict';
const {readFileSync,writeFileSync,existsSync,mkdirSync} = require('node:fs');
const {join} = require('node:path');
const read = name=>readFileSync(join(__dirname,name),'utf8').replace(/^\uFEFF/,'');
const img = join(__dirname,'hero.webp');
const fallback = ':root{--hero-image:none}';
const hasHero = existsSync(img);
const picture = hasHero?':root{--hero-image:url(data:image/webp;base64,'+readFileSync(img).toString('base64')+')}':fallback;
const html = read('template.html')
  .replace('<body>',hasHero?'<body class="has-hero">':'<body>')
  .replace('/*__STYLES__*/',()=>read('style.css')+'\n'+picture)
  .replace('/*__DATA__*/',()=>read('data.js'))
  .replace('/*__APP__*/',()=>read('app.js'));
if (process.argv.includes('--pages')) {
  const docs = join(__dirname,'docs');
  mkdirSync(docs,{recursive:true});
  const cloudSite='https://guode-eldercare-ai.chenfp80.workers.dev/';
  const pagesHtml=html.replace('<body',`<body data-static-preview data-cloud-site="${cloudSite}"`);
  writeFileSync(join(docs,'index.html'),pagesHtml,'utf8');
  writeFileSync(join(docs,'.nojekyll'),'');
} else if (process.argv.includes('--cloud')) {
  const assets=join(__dirname,'dist');
  mkdirSync(assets,{recursive:true});
  writeFileSync(join(assets,'index.html'),html,'utf8');
} else {
  writeFileSync(join(__dirname,'index.html'),html,'utf8');
}


