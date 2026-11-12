// Scratch: rebuilds the three templates from the original head (git HEAD copies) plus the new bodies.
const fs = require('fs'); const path = require('path');
const D = __dirname, P = path.resolve(D, '..', '..', '_src', 'pages');
for (const [orig, body, out] of [['service.orig.html', 'svc.body.html', 'service.html'], ['case.orig.html', 'case.body.html', 'case.html'], ['case-mia.orig.html', 'mia.body.html', 'case-mia.html']]) {
  const o = fs.readFileSync(path.join(D, orig), 'utf8');
  const head = o.slice(0, o.indexOf('</head>') + '</head>'.length).replace('{{> head}}', '{{> head-ic}}\n  <link rel="stylesheet" href="/ic-inner.css?v={{@v}}">');
  fs.writeFileSync(path.join(P, out), head + '\n' + fs.readFileSync(path.join(D, body), 'utf8'));
}
