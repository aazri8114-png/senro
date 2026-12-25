// Menyiapkan halaman untuk APK: memanggil Groq langsung, tanpa server.
const fs=require('fs');
let key=process.env.GROQ_API_KEY;
if(!key&&fs.existsSync('.env')) key=(fs.readFileSync('.env','utf8').match(/^AI_API_KEY=(.+)$/m)||[])[1];
if(!key){console.error('GROQ_API_KEY kosong');process.exit(1)}
const system=fs.readFileSync('server.js','utf8').match(/SYSTEM=`([\s\S]*?)`/)[1];
const shim=`<script>
const KEY=${JSON.stringify(key.trim())},SYSTEM=${JSON.stringify(system)},net=window.fetch.bind(window);
window.fetch=async(url,o)=>{
  if(url==='/api/models') return new Response('["fast","coding","reasoning"]');
  const d=JSON.parse(o.body);let mode=d.mode;
  if(mode==='auto') mode=/kode|code|error|bug|script|api|html|python|analisis|mengapa|bandingkan/i.test(d.messages.at(-1).content.split('[Lampiran')[0])?'coding':'fast';
  const r=await net('https://api.groq.com/openai/v1/chat/completions',{method:'POST',signal:o.signal,
    headers:{'content-type':'application/json',authorization:'Bearer '+KEY},
    body:JSON.stringify({model:/berita|terbaru|hari ini/i.test(d.messages.at(-1).content.split('[Lampiran')[0])?'groq/compound':mode==='fast'&&!d.messages.at(-1).content.includes('[Lampiran')&&!/buat|zip|web|file/i.test(d.messages.at(-1).content.split('[Lampiran')[0])?'openai/gpt-oss-20b':'openai/gpt-oss-120b',stream:true,messages:[{role:'system',content:SYSTEM},...d.messages]})});
  return r.ok?r:new Response(JSON.stringify({error:'Groq menolak ('+r.status+'). Cek key atau kuota.'}),{status:r.status});
};
</script>
<script>`;
fs.mkdirSync('android/app/src/main/assets',{recursive:true});
fs.writeFileSync('android/app/src/main/assets/index.html',fs.readFileSync('public/index.html','utf8').replace('<script>',()=>shim));
console.log('Aset APK siap');
