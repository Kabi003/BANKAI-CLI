const si = require('systeminformation');
const os = require('os');

function percentBar(value, width = 16) {
  const safe = Math.max(0, Math.min(100, Number(value) || 0));
  const count = Math.round((safe / 100) * width);
  return `${'█'.repeat(count)}${'░'.repeat(width - count)} ${safe.toFixed(0)}%`;
}
async function collect() {
  const [load, mem, disks, cpu, osInfo, network, battery] = await Promise.all([
    si.currentLoad().catch(() => ({ currentLoad: 0 })),
    si.mem().catch(() => ({ total: 0, active: 0, available: 0 })),
    si.fsSize().catch(() => []),
    si.cpu().catch(() => ({ brand: 'Unknown CPU', manufacturer: '' })),
    si.osInfo().catch(() => ({ distro: os.platform(), release: '' })),
    si.networkStats().catch(() => []),
    si.battery().catch(() => ({ hasBattery: false }))
  ]);
  const disk = disks.find(item => item.mount && item.size > 0) || disks[0];
  const batteryInfo = Array.isArray(battery) ? battery[0] : battery;
  const net = network.find(item => item.operstate === 'up') || network[0] || {};
  return {
    cpu: Number(load.currentLoad) || 0,
    ram: mem.total ? (mem.active / mem.total) * 100 : 0,
    ramUsed: mem.active || 0,
    ramTotal: mem.total || 0,
    disk: disk ? Number(disk.use) || 0 : 0,
    diskMount: disk?.mount || 'N/A',
    diskUsed: disk?.used || 0,
    diskTotal: disk?.size || 0,
    cpuName: `${cpu.manufacturer || ''} ${cpu.brand || ''}`.trim() || 'Unknown CPU',
    osName: `${osInfo.distro || os.platform()} ${osInfo.release || ''}`.trim(),
    rxSec: Number(net.rx_sec) || 0,
    txSec: Number(net.tx_sec) || 0,
    battery: batteryInfo?.hasBattery ? batteryInfo.percent : null,
    uptime: os.uptime()
  };
}
function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / Math.pow(1024, index)).toFixed(1)} ${units[index]}`;
}
function formatUptime(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${days}d ${hours}h ${minutes}m`;
}
module.exports = { collect, percentBar, formatBytes, formatUptime };
