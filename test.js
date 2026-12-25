const http=require('http'),assert=require('assert'),{spawn}=require('child_process');
const mock=http.createServer((q,r)=>r.end('data: {"choices":[{"delta":{"content":"halo"}}]}\n\n')).listen(4555,async()=>{
  const app=spawn('node',['server.js'],{cwd:__dirname,env:{...process.env,AI_BASE_URL:'http://localhost:4555',AI_API_KEY:'x',MODEL_FAST:'m',PORT:'4556'}});
  try{
    await new Promise(ok=>app.stdout.once('data',ok));
    const u='http://localhost:4556';
    assert.strictEqual((await fetch(u+'/')).status,200);
    const r=await fetch(u+'/api/chat',{method:'POST',body:JSON.stringify({messages:[{role:'user',content:'hai'}]})});
    assert.match(await r.text(),/halo/);
    assert.strictEqual((await fetch(u+'/api/chat',{method:'POST',body:'x'})).status,400);
    new Function(require('fs').readFileSync(__dirname+'/public/index.html','utf8').split('<script>')[1].split('</script>')[0]);
    console.log('Semua tes lulus');
  }catch(e){console.error(e);process.exitCode=1}
  app.kill();mock.close();mock.closeAllConnections();
});
