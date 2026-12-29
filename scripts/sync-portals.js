// index.html is the single source of truth for the Store Portal.
// Usage: node scripts/sync-portals.js [--bump]   (--bump increments the service-worker cache version)
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'index.html'));
['storeadminstaff.html', 'tzionstockly_offline_inventory_system.html'].forEach(f => {
  fs.writeFileSync(path.join(root, f), src);
  console.log('synced', f);
});
if (process.argv.includes('--bump')) {
  const swPath = path.join(root, 'sw.js');
  let sw = fs.readFileSync(swPath, 'utf8');
  sw = sw.replace(/tzionstockly-pwa-v(\d+)/, (_, n) => `tzionstockly-pwa-v${Number(n) + 1}`);
  fs.writeFileSync(swPath, sw);
  console.log('bumped', sw.match(/tzionstockly-pwa-v\d+/)[0]);
}
