const http = require('http');
http.createServer((req, res) => {
  res.end('hello');
}).listen(6000, () => console.log('test server listening on 6000'));
