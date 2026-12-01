const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const account = require('./accounts.cjs');
const assets = fs.readdirSync(path.join(__dirname, 'assets')).map(name => '/assets/' + name);
const pages = new Set(['/index.html', '/gallery.css','/valuation.html','/car.html','/requests.html','/market.js','/market.css','/inventory.js','/theme.css','/access.html','/access.js','/dashboard.js','/analysis.html','/dealer.html','/portal.js','/studio.css']);
const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.js':'text/javascript'};
let port = Number(process.env.PORT || 4173);
const server = http.createServer((req, res) => {
  if(!/^(?:localhost|127\.0\.0\.1)(?::\d+)?$/i.test(req.headers.host||''))return res.writeHead(400).end();
  const pathname = req.url.split('?')[0];
  if (pathname.startsWith('/api/')) {
    account(req,res,pathname).catch(() => { if (!res.headersSent) res.writeHead(500); res.end(); });
    return;
  }
  const file = pathname === '/' ? '/index.html' : pathname;
  if (!pages.has(file) && !/^\/assets\/[a-z0-9_-]+\.(jpg|png)$/i.test(file)) return res.writeHead(404).end();
  const user = file.endsWith('.html') ? account.currentUser(req) : null;
  if((file==='/dealer.html' && user?.role!=='dealer') || (file==='/requests.html' && user?.role!=='customer')) {
    res.writeHead(302, {Location:'/access.html?role='+(file==='/dealer.html'?'dealer':'customer')+'&next='+encodeURIComponent(req.url),'Cache-Control':'no-store'}).end();
    return;
  }
  fs.readFile(path.join(__dirname, file), (error, data) => {
    if (error) return res.writeHead(error.code === 'ENOENT' ? 404 : 500).end();
    res.writeHead(200, {'Cache-Control':'no-store','Content-Type': types[path.extname(file)]}).end(user ? data.toString().replace('<body>', '<body data-role="'+user.role+'" data-account="'+require('node:crypto').createHash('sha256').update(user.email).digest('hex')+'">') : data);
  });
});

const host = '127.0.0.1';
const url = () => 'http://' + host + ':' + port;
function openLogin(){
  if(!process.env.MOTORCHECK_GOOGLE_LAUNCH || process.platform!=='win32')return;
  const page=process.env.MOTORCHECK_DEALER_LAUNCH?'/access.html?role=dealer&mode=signup':'/access.html';
  require('node:child_process').execFile('rundll32.exe',['url.dll,FileProtocolHandler',url()+page],()=>{});
}
server.on('listening', () => {
  port = server.address().port;
  console.log('Dealer registration invitation (operator only): '+account.invitation);
  console.log('Motorcheck running at ' + url());
  openLogin();
});
server.on('error', async error => {
  if (error.code !== 'EADDRINUSE') {
    console.error('Motorcheck could not start:', error.message);
    process.exitCode = 1;
    return;
  }
  try {
    const response = await fetch(url() + '/access.html', {
      signal: AbortSignal.timeout(1500),
      redirect: 'error'
    });
    const localPage = await fs.promises.readFile(path.join(__dirname, 'access.html'), 'utf8');
    if (response.ok && await response.text() === localPage) {
      const checks = await Promise.all(assets.filter(asset => asset.endsWith('.jpg')).map(asset =>
        fetch(url() + asset, { method: 'HEAD', signal: AbortSignal.timeout(1500) })
      ));
      const session = await fetch(url() + '/api/session', {signal: AbortSignal.timeout(1500)});
      const googleReady=!process.env.MOTORCHECK_GOOGLE_LAUNCH || (await (await fetch(url()+'/api/auth-options',{signal:AbortSignal.timeout(1500)})).json()).google===true;
      if (googleReady && session.ok && checks.every(check => check.ok)) {
        openLogin();
        console.log('Motorcheck is already running at ' + url());
        return;
      }
    }
  } catch {
    // The port may belong to a service that does not serve HTTP.
  }
  if(process.env.MOTORCHECK_GOOGLE_LAUNCH){console.error('Port 4211 is occupied. Close the server terminal using that port and reopen the Google launcher.');process.exitCode=1;return}
  console.log('Port ' + port + ' is busy. Selecting an available port.');
  server.listen(0, host);
});
server.listen(port, host);

