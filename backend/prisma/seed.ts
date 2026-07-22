import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const agentPasswordHash = await bcrypt.hash('password123', 10);
  const employeePasswordHash = await bcrypt.hash('password123', 10);

  await prisma.user.upsert({
    where: { email: 'agent@quickdesk.com' },
    update: {},
    create: {
      email: 'agent@quickdesk.com',
      passwordHash: agentPasswordHash,
      role: Role.AGENT,
    },
  });

  await prisma.user.upsert({
    where: { email: 'employee@quickdesk.com' },
    update: {},
    create: {
      email: 'employee@quickdesk.com',
      passwordHash: employeePasswordHash,
      role: Role.EMPLOYEE,
    },
  });

  console.log('Seeded agent and employee users.');
  console.log(
    'Knowledge base articles are loaded automatically at app startup from backend/knowledge-base/.',
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
