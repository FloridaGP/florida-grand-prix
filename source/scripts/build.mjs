import fs from 'node:fs';
const paths={'/timers.js':['public/timers.js','text/javascript; charset=utf-8'],'/admin-timers.js':['public/admin-timers.js','text/javascript; charset=utf-8'],'/':['public/index.html','text/html; charset=utf-8'],'/admin':['public/admin.html','text/html; charset=utf-8'],'/weather.js':['public/weather.js','text/javascript; charset=utf-8'],'/reports.js':['public/reports.js','text/javascript; charset=utf-8'],'/assets/florida-grand-prix-2027.jpeg':['public/assets/florida-grand-prix-2027.jpeg','image/jpeg']};
Object.assign(paths, {
  '/stride.css': ['public/stride.css', 'text/css; charset=utf-8'],
  '/stride.js': ['public/stride.js', 'text/javascript; charset=utf-8'],
  '/assets/stride-standing-transparent.webp': ['public/assets/stride-standing-transparent.webp', 'image/webp'],
  '/assets/stride-welcome-v2.mp3': ['public/assets/stride-welcome-v2.mp3', 'audio/mpeg'],
});
const assets=Object.fromEntries(Object.entries(paths).map(([url,[path,type]])=>[url,{type,body:fs.readFileSync(path).toString('base64')}]));
fs.rmSync('dist',{recursive:true,force:true});fs.mkdirSync('dist/server',{recursive:true});fs.mkdirSync('dist/.openai',{recursive:true});
fs.writeFileSync('dist/server/index.js','const ASSETS = '+JSON.stringify(assets)+';\n'+fs.readFileSync('worker/index.js','utf8'));
fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');console.log('Built server and embedded assets.');
