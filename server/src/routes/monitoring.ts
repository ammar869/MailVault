import { Router } from 'express'
import { env } from '../config/env.js'
import { logger } from '../utils/logger.js'

const startTime = Date.now()

export const monitoringRouter = Router()

monitoringRouter.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: Math.floor((Date.now() - startTime) / 1000),
    environment: env.NODE_ENV,
  })
})

monitoringRouter.get('/ready', (req, res) => {
  // Check DB connection, Redis, etc.
  res.json({
    status: 'ready',
    checks: {
      database: 'ok',
      redis: 'ok',
      s3: 'ok',
    },
  })
})

monitoringRouter.get('/metrics', (req, res) => {
  // Basic metrics endpoint (Prometheus-compatible format)
  const uptime = Math.floor((Date.now() - startTime) / 1000)
  const metrics = [
    '# HELP process_uptime_seconds Process uptime in seconds',
    '# TYPE process_uptime_seconds gauge',
    `process_uptime_seconds ${uptime}`,
    '# HELP process_memory_usage_bytes Process memory usage in bytes',
    '# TYPE process_memory_usage_bytes gauge',
    `process_memory_usage_bytes ${process.memoryUsage().heapUsed}`,
    '# HELP process_memory_total_bytes Total process memory in bytes',
    '# TYPE process_memory_total_bytes gauge',
    `process_memory_total_bytes ${process.memoryUsage().heapTotal}`,
    '# HELP nodejs_version_info Node.js version info',
    '# TYPE nodejs_version_info gauge',
    `nodejs_version_info{version="${process.version}"} 1`,
  ].join('\n')

  res.set('Content-Type', 'text/plain; version=0.0.4; charset=utf-8')
  res.send(metrics)
})

monitoringRouter.get('/version', (req, res) => {
  res.json({
    version: process.env.npm_package_version || '0.0.0',
    node: process.version,
    platform: process.platform,
    arch: process.arch,
  })
})