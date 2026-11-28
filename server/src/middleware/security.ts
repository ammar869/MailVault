import { Request, Response, NextFunction } from 'express'
import helmet from 'helmet'

export function securityHeaders(req: Request, res: Response, next: NextFunction) {
  // Apply helmet defaults
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'", 'ws:', 'wss:'],
        fontSrc: ["'self'"],
        objectSrc: ["'none'"],
        mediaSrc: ["'self'"],
        frameSrc: ["'none'"],
      },
    },
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })(req, res, next)
}

export function rateLimitHeaders(req: Request, res: Response, next: NextFunction) {
  res.setHeader('X-RateLimit-Limit', '100')
  res.setHeader('X-RateLimit-Remaining', '100')
  res.setHeader('X-RateLimit-Reset', String(Math.floor(Date.now() / 1000) + 60))
  next()
}