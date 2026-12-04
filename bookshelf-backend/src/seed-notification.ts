import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const notification = await prisma.notification.create({
    data: {
      userId: 'be5eb26d-afe7-439d-a947-93459f2ede69',
      type: 'follow',
      actorName: 'System',
      action: 'signed in successfully at',
      target: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      unread: true,
    },
  });

  console.log('Successfully created notification:', notification);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
