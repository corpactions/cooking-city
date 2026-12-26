// Writes TEXT.md: every line of text a player can see or hear.
const fs = require('fs');
global.window = global;
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../js/text.js'), 'utf8');
const root = {};
new Function(src.replace('})(this);', '})(__root);').replace(/^/, 'var __root = arguments[0];\n'))(root);
const lines = [];
(function walk(v, key) {
  if (typeof v === 'string') lines.push(`| ${key} | ${v} |`);
  else Object.entries(v).forEach(([k, x]) => walk(x, key ? `${key}.${k}` : k));
})(root.TEXT, '');
fs.writeFileSync(path.join(__dirname, '../TEXT.md'),
  '# Every line of text in Cooking City\n\n`{n}` and `{c}` are numbers filled in during play.\n\n| Where | Words |\n|---|---|\n' + lines.join('\n') +
  '\n\n**Words painted into pictures:** MENU (chalkboard), Rosy (her tag), Cooking City (logo).\n\n**Page title and link preview:** Cooking City. Run a cozy little coffee shop.\n');
console.log(lines.length, 'lines');
