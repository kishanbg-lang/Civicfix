export function getHealth(req, res) {
  res.status(200).json({
    status: 'ok',
    service: 'civicfix-api',
    timestamp: new Date().toISOString(),
    uptime: Number(process.uptime().toFixed(2)),
  });
}
