const express = require('express');
const http = require('http');
const path = require('path');
const fs = require('fs');
const WebSocket = require('ws');

const app = express();
const port = Number(process.env.LOG_UI_PORT || 6000);
const logsDir = path.resolve(__dirname, '../logs');

// serve client file
app.use(express.static(path.resolve(__dirname))); // serves log-ui-client.html

app.get('/logs/list', (req, res) => {
  if (!fs.existsSync(logsDir)) return res.json([]);
  const files = fs.readdirSync(logsDir)
    .filter(f => f.endsWith('.log') || f.endsWith('.jsonl'))
    .map(f => {
      const stat = fs.statSync(path.join(logsDir, f));
      return { name: f, mtime: stat.mtime.toISOString(), size: stat.size };
    })
    .sort((a,b)=> b.mtime.localeCompare(a.mtime));
  res.json(files);
});

const server = http.createServer(app);
const wss = new WebSocket.Server({ server, path: '/logs/ws' });

// For each socket maintain which file it's tailing and read position
const tails = new Map(); // ws -> {file,pos,watcher}

function send(ws, obj){
  try{ ws.send(JSON.stringify(obj)); } catch(e){}
}

function readLastLines(filePath, maxChars = 64*1024){
  const stat = fs.statSync(filePath);
  const size = stat.size;
  const start = Math.max(0, size - maxChars);
  const buf = Buffer.alloc(size - start);
  const fd = fs.openSync(filePath, 'r');
  fs.readSync(fd, buf, 0, buf.length, start);
  fs.closeSync(fd);
  const text = buf.toString('utf8');
  return text.split(/\r?\n/).filter(Boolean).slice(-100).join('\n');
}

function watchFileAndTail(ws, file){
  const filePath = path.join(logsDir, file);
  if(!fs.existsSync(filePath)) return send(ws, { type: 'meta', error: 'file not found' });
  const stat = fs.statSync(filePath);
  let pos = stat.size;

  // send last chunk
  try{
    const tail = readLastLines(filePath);
    if(tail) send(ws, { type: 'line', line: tail });
  }catch(e){ send(ws, { type: 'meta', error: String(e) }); }

  const watcher = fs.watch(filePath, { encoding: 'utf8' }, (ev) => {
    if(ev === 'change'){
      try{
        const st = fs.statSync(filePath);
        if(st.size > pos){
          const stream = fs.createReadStream(filePath, { start: pos, end: st.size });
          let data = '';
          stream.on('data', c=> data += c.toString('utf8'));
          stream.on('end', ()=>{
            pos = st.size;
            data.split(/\r?\n/).filter(Boolean).forEach(line => send(ws, { type:'line', line }));
          });
        }
      }catch(e){ send(ws, { type:'meta', error: String(e) }); }
    }
  });

  // save state
  tails.set(ws, { file, pos, watcher });
}

function stopTail(ws){
  const t = tails.get(ws);
  if(!t) return;
  try{ if(t.watcher) t.watcher.close(); } catch(e){}
  tails.delete(ws);
}

wss.on('connection', (ws) => {
  ws.on('message', (msg) => {
    let data;
    try{ data = JSON.parse(msg.toString()); }catch(e){ return send(ws,{ type:'meta', error:'invalid json' }); }
    if(data.action === 'tail' && data.file){
      stopTail(ws);
      watchFileAndTail(ws, data.file);
      send(ws, { type:'meta', message: 'tailing ' + data.file });
    } else if(data.action === 'stop'){
      stopTail(ws);
      send(ws, { type:'meta', message: 'stopped' });
    }
  });

  ws.on('close', ()=>{ stopTail(ws); });
});

server.listen(port, ()=>{
  console.log('Log UI listening on http://localhost:' + port + '/log-ui-client.html');
});
