const fs = require('fs');
const appJsx = fs.readFileSync('frontend/app.jsx', 'utf8');
const lines = appJsx.split('\n');
console.log(lines[384]); // line 385
