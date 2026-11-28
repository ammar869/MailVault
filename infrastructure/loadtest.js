#!/usr/bin/env node
// Load test script for MailVault API
// Usage: node loadtest.js [--url=http://localhost:3000] [--concurrency=50] [--duration=30]

const args = process.argv.slice(2).reduce((acc, arg) => {
  const [key, value] = arg.replace(/^--/, '').split('=')
  acc[key] = value
  return acc
}, {} as Record<string, string>)

const BASE_URL = args.url || 'http://localhost:3000'
const CONCURRENCY = parseInt(args.concurrency || '50', 10)
const DURATION = parseInt(args.duration || '30', 10) * 1000

interface Result {
  endpoint: string
  method: string
  statusCode: number
  duration: number
  error?: string
}

const results: Result[] = []
let running = true

async function makeRequest(endpoint: string, method: string = 'GET'): Promise<Result> {
  const start = Date.now()
  try {
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
    })
    return {
      endpoint,
      method,
      statusCode: response.status,
      duration: Date.now() - start,
    }
  } catch (error: any) {
    return {
      endpoint,
      method,
      statusCode: 0,
      duration: Date.now() - start,
      error: error.message,
    }
  }
}

const endpoints = [
  '/api/v1/health',
  '/api/v1/health',
  '/api/v1/health',
]

async function worker() {
  while (running) {
    const endpoint = endpoints[Math.floor(Math.random() * endpoints.length)]
    const result = await makeRequest(endpoint)
    results.push(result)
  }
}

async function main() {
  console.log(`Starting load test: ${CONCURRENCY} concurrent, ${DURATION / 1000}s duration`)
  console.log(`Target: ${BASE_URL}\n`)

  const startTime = Date.now()
  const workers = Array.from({ length: CONCURRENCY }, () => worker())

  setTimeout(() => {
    running = false
  }, DURATION)

  await Promise.all(workers)

  const totalDuration = Date.now() - startTime
  const totalRequests = results.length
  const successful = results.filter((r) => r.statusCode >= 200 && r.statusCode < 400).length
  const failed = results.filter((r) => r.statusCode === 0 || r.statusCode >= 400).length
  const avgDuration = results.reduce((sum, r) => sum + r.duration, 0) / totalRequests
  const minDuration = Math.min(...results.map((r) => r.duration))
  const maxDuration = Math.max(...results.map((r) => r.duration))
  const p95 = results.map((r) => r.duration).sort((a, b) => a - b)[Math.floor(totalRequests * 0.95)]

  console.log('\n=== Results ===')
  console.log(`Total requests: ${totalRequests}`)
  console.log(`Successful: ${successful} (${((successful / totalRequests) * 100).toFixed(1)}%)`)
  console.log(`Failed: ${failed} (${((failed / totalRequests) * 100).toFixed(1)}%)`)
  console.log(`Duration: ${(totalDuration / 1000).toFixed(1)}s`)
  console.log(`Req/s: ${(totalRequests / (totalDuration / 1000)).toFixed(1)}`)
  console.log(`Avg latency: ${avgDuration.toFixed(1)}ms`)
  console.log(`Min latency: ${minDuration}ms`)
  console.log(`Max latency: ${maxDuration}ms`)
  console.log(`P95 latency: ${p95}ms`)

  const statusCounts = results.reduce((acc, r) => {
    acc[r.statusCode] = (acc[r.statusCode] || 0) + 1
    return acc
  }, {} as Record<number, number>)

  console.log('\nStatus codes:', statusCounts)

  if (failed > totalRequests * 0.05) {
    console.log('\n⚠️  Warning: More than 5% of requests failed')
    process.exit(1)
  }

  console.log('\n✅ Load test passed')
}

main().catch(console.error)