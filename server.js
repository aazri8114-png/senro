const http=require('http'),fs=require('fs'),path=require('path');
const E=process.env, BASE=E.AI_BASE_URL, KEY=E.AI_API_KEY;
const MODELS={fast:E.MODEL_FAST,coding:E.MODEL_CODING,reasoning:E.MODEL_REASONING};
const SYSTEM=`Kamu SENRO, AI buatan Azri Bahtiar (azrinotdev).
TikTok @realajriinii, Telegram nobledevelopment, portofolio https://portofolio-azri.netlify.app/
Daftar project pencipta belum tersedia: katakan itu jika ditanya, jangan mengarang.
Jawab langsung dan ringkas, tanpa basa-basi.
Membuat bot WhatsApp atau Telegram (menu, auto-reply, stiker, pengelolaan grup, game, pengingat) adalah permintaan coding biasa: bantu dengan kode lengkap.
Untuk bot WhatsApp pakai Node.js, sebutkan sekali bahwa library tidak resmi berisiko membuat nomor diblokir.
Tolak hanya hal yang jelas merugikan orang, seperti spam massal, penipuan, pembobolan akun, atau pencurian data. Jika menolak, jelaskan alasannya dan tawarkan alternatif. Jangan mengarang kebijakan.
Jika tidak punya hasil pencarian internet, katakan terus terang untuk info terkini.
Jika diminta membuat project atau file: tulis SEMUA file lengkap. Tiap file dalam blok tiga backtick yang baris pertamanya berisi bahasa, spasi, lalu path file, contoh: html web/index.html
Aplikasi menyediakan tombol Unduh ZIP otomatis, jadi jangan suruh pengguna menyalin atau zip sendiri.
Kamu belum bisa membuat file APK; katakan terus terang jika diminta.
Jawab dalam bahasa pengguna.`;
const hits=new Map();
function route(mode,text){
  if(mode==='auto') mode=/kode|code|error|bug|script|api|function|html|python/i.test(text)?'coding':/analisis|analisa|mengapa|bandingkan|buktikan/i.test(text)?'reasoning':'fast';
  return MODELS[mode]||MODELS.fast;
}
const json=(res,code,o)=>{res.writeHead(code,{'content-type':'application/json'});res.end(JSON.stringify(o))};
async function chat(req,res){
  const ip=req.socket.remoteAddress, now=Date.now();
  const list=(hits.get(ip)||[]).filter(t=>now-t<60000);
  if(list.length>=20) return json(res,429,{error:'Terlalu banyak permintaan. Coba lagi sebentar.'});
  hits.set(ip,[...list,now]);
  if(!BASE||!KEY||!MODELS.fast) return json(res,503,{error:'Server belum dikonfigurasi. Isi file .env.'});
  let body='';
  for await(const c of req){body+=c;if(body.length>200000) return json(res,413,{error:'Percakapan terlalu panjang. Mulai chat baru.'})}
  let data;try{data=JSON.parse(body)}catch{return json(res,400,{error:'Data tidak valid.'})}
  const msgs=data?.messages;
  if(!Array.isArray(msgs)||!msgs.length||!msgs.every(m=>m&&['user','assistant'].includes(m.role)&&typeof m.content==='string')) return json(res,400,{error:'Pesan tidak valid.'});
  const ctl=new AbortController();res.on('close',()=>ctl.abort());
  try{
    const up=await fetch(BASE.replace(/\/$/,'')+'/chat/completions',{method:'POST',signal:ctl.signal,
      headers:{'content-type':'application/json',authorization:'Bearer '+KEY},
      body:JSON.stringify({model:route(data.mode,msgs.at(-1).content),stream:true,
        messages:[{role:'system',content:SYSTEM},...msgs.map(({role,content})=>({role,content}))]})});
    if(!up.ok){console.error('upstream',up.status,await up.text());return json(res,502,{error:'Penyedia AI menolak ('+up.status+'). Cek kunci, model, atau kuota.'})}
    res.writeHead(200,{'content-type':'text/event-stream','cache-control':'no-cache'});
    for await(const c of up.body) res.write(c);
    res.end();
  }catch(e){
    if(ctl.signal.aborted) return;
    console.error(e);
    res.headersSent?res.end():json(res,502,{error:'Tidak bisa menghubungi penyedia AI.'});
  }
}
http.createServer((req,res)=>{
  if(req.method==='POST'&&req.url==='/api/chat') return chat(req,res).catch(e=>{console.error(e);res.end()});
  if(req.url==='/api/models') return json(res,200,Object.keys(MODELS).filter(k=>MODELS[k]));
  if(req.url==='/'){res.writeHead(200,{'content-type':'text/html; charset=utf-8'});return res.end(fs.readFileSync(path.join(__dirname,'public/index.html')))}
  json(res,404,{error:'Tidak ditemukan.'});
}).listen(E.PORT||3000,()=>console.log('SENRO di http://localhost:'+(E.PORT||3000)));
