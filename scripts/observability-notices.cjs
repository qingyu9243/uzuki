// Preserve license texts for bundled runtime dependencies.
const fs = require('node:fs');
const path = require('node:path');
const lock = require('../package-lock.json');
const notices = [];
for (const [directory, metadata] of Object.entries(lock.packages)) {
  if (!directory || metadata.dev) continue;
  const files = fs.readdirSync(directory).filter(name => /^(license|notice)(\.|$)/i.test(name));
  if (!files.length) throw new Error(`Missing license text: ${directory}`);
  notices.push(`${directory.replace(/^node_modules\//, '')} ${metadata.version}\n${files.map(name => fs.readFileSync(path.join(directory, name),'utf8')).join('\n')}`);
}
fs.writeFileSync('assets/observability-NOTICES.txt', notices.join('\n\n'+'='.repeat(72)+'\n\n'));
