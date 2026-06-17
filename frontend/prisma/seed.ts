import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  const adminHash = await bcrypt.hash('admin123', 12)
  const staffHash = await bcrypt.hash('staff123', 12)
  const studentHash = await bcrypt.hash('student123', 12)

  await prisma.user.upsert({
    where: { email: 'admin@labsync.local' },
    update: {},
    create: { email: 'admin@labsync.local', passwordHash: adminHash, name: 'Admin', role: 'admin' },
  })

  await prisma.user.upsert({
    where: { email: 'staff@labsync.local' },
    update: {},
    create: { email: 'staff@labsync.local', passwordHash: staffHash, name: 'Lab Staff', role: 'staff' },
  })

  await prisma.user.upsert({
    where: { email: 'student@labsync.local' },
    update: {},
    create: { email: 'student@labsync.local', passwordHash: studentHash, name: 'Test Student', role: 'student' },
  })

  await prisma.component.upsert({
    where: { qrCodeValue: 'component:smart-cabinet-a' },
    update: {},
    create: {
      name: 'Smart Cabinet A',
      description: 'Main storage cabinet in Lab 1',
      location: 'Lab 1',
      quantityTotal: 3,
      quantityAvailable: 3,
      qrCodeValue: 'component:smart-cabinet-a',
    },
  })

  await prisma.component.upsert({
    where: { qrCodeValue: 'component:oscilloscope-1' },
    update: {},
    create: {
      name: 'Oscilloscope',
      description: 'Digital oscilloscope, 4-channel',
      location: 'Lab 2',
      quantityTotal: 2,
      quantityAvailable: 2,
      qrCodeValue: 'component:oscilloscope-1',
    },
  })

  await prisma.component.upsert({
    where: { qrCodeValue: 'component:arduino-uno' },
    update: {},
    create: {
      name: 'Arduino Uno R3',
      description: 'Microcontroller board',
      location: 'Storage Room',
      quantityTotal: 10,
      quantityAvailable: 8,
      qrCodeValue: 'component:arduino-uno',
    },
  })

  console.log('Seed complete.')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
