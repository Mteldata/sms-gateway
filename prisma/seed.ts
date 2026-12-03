/**
 * Seed script for TuraSMS (run: bun run seed).
 * Creates: admin user, account with credits, demo API key, templates
 * and ~2 weeks of simulated traffic so the dashboard charts look alive.
 *
 * Idempotent: re-running keeps existing messages but re-syncs admin creds.
 */
import { randomBytes, scryptSync } from 'crypto'
import { PrismaClient } from '@prisma/client'

const db = new PrismaClient()

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${hash}`
}

async function main() {
  const email = (process.env.ADMIN_EMAIL || 'admin@turasms.dev').toLowerCase()
  const password = process.env.ADMIN_PASSWORD || 'admin1234'

  // 1. Admin user
  const user = await db.user.upsert({
    where: { email },
    update: { passwordHash: hashPassword(password) },
    create: { email, name: 'Admin', passwordHash: hashPassword(password) },
  })

  // 2. Account (credits balance)
  let account = await db.account.findFirst()
  if (!account) {
    account = await db.account.create({
      data: { email, orgName: 'TuraSMS Demo', credits: 5000, senderId: process.env.DEFAULT_SENDER_ID || 'TuraSMS' },
    })
  }

  // 3. Templates
  const templateCount = await db.template.count()
  if (templateCount === 0) {
    await db.template.createMany({
      data: [
        { name: 'OTP verification', body: 'Your TuraSMS verification code is {{code}}. It expires in 10 minutes.' },
        { name: 'Order update', body: 'Hi {{name}}, your order #{{order_id}} is on the way. Track it at {{link}}.' },
        { name: 'Promo blast', body: 'FLASH SALE! Get 20% off everything today only. Reply STOP to opt out.' },
      ],
    })
  }

  // 4. Demo API key (print token once)
  let demoKey = await db.apiKey.findFirst({ where: { name: 'Demo key' } })
  let demoToken: string | null = null
  if (!demoKey) {
    demoToken = `sk_live_${randomBytes(18).toString('hex')}`
    demoKey = await db.apiKey.create({
      data: { name: 'Demo key', token: demoToken, prefix: demoToken.slice(0, 16), mode: 'LIVE' },
    })
  }

  // 5. Simulated traffic for the last 7 days
  const messageCount = await db.message.count()
  if (messageCount === 0) {
    const sources = ['API', 'DASHBOARD', 'BULK']
    const bodies = [
      'Your verification code is 4821. It expires in 10 minutes.',
      'Reminder: your appointment is tomorrow at 10:00.',
      'FLASH SALE! 20% off today only. Visit Turastore to shop.',
      'Your order has been dispatched and arrives within 2 hours.',
      'Hi! Your monthly statement is ready. Log in to view it.',
    ]
    let totalCost = 0
    for (let day = 6; day >= 0; day--) {
      const perDay = 14 + Math.floor(Math.random() * 22)
      for (let i = 0; i < perDay; i++) {
        const createdAt = new Date(Date.now() - day * 24 * 60 * 60 * 1000 - Math.floor(Math.random() * 20 * 60 * 60 * 1000))
        const segments = Math.random() > 0.75 ? 2 : 1
        const cost = segments * 1.5
        const isFailed = Math.random() < 0.07
        const isToday = day === 0
        const isFresh = isToday && Math.random() < 0.25 // leave a few as SENT (will auto-settle to DELIVERED)
        const status = isFailed ? 'FAILED' : isFresh ? 'SENT' : 'DELIVERED'
        const phone = `+23470${Math.floor(10000000 + Math.random() * 89999999)}`
        await db.message.create({
          data: {
            to: phone,
            from: 'TuraSMS',
            body: bodies[Math.floor(Math.random() * bodies.length)],
            status,
            provider: 'simulation',
            providerRef: `SIM${randomBytes(4).toString('hex').toUpperCase()}`,
            error: isFailed ? 'Invalid destination number' : null,
            segments,
            encoding: 'GSM-7',
            cost: isFailed ? 0 : cost,
            source: sources[Math.floor(Math.random() * sources.length)],
            apiKeyId: Math.random() < 0.4 ? demoKey.id : null,
            createdAt,
            updatedAt: createdAt,
            deliveredAt: status === 'DELIVERED' ? new Date(createdAt.getTime() + 45000) : null,
          },
        })
        if (!isFailed) totalCost += cost
      }
    }
    await db.account.update({ where: { id: account.id }, data: { credits: 5000 - totalCost } })
  }

  console.log('Seed complete.')
  console.log(`  Dashboard login : ${email} / ${password}`)
  if (demoToken) console.log(`  Demo API key    : ${demoToken}`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
