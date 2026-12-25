import { PrismaClient, TransactionType } from '@prisma/client';

const prisma = new PrismaClient();

async function ensureUser(name: string, accounts: { currency: string; balance: number }[]) {
  const user = await prisma.user.upsert({
    where: { name },
    update: {},
    create: {
      name,
      accounts: {
        create: accounts.map((a) => ({
          currency: a.currency,
          balance: a.balance,
          available: a.balance,
        })),
      },
    },
    include: { accounts: true },
  });
  return user;
}

async function main() {
  const alice = await ensureUser('Alice', [
    { currency: 'USD', balance: 1000 },
    { currency: 'EUR', balance: 500 },
  ]);
  const bob = await ensureUser('Bob', [{ currency: 'USD', balance: 250 }]);
  const charlie = await ensureUser('Charlie', [{ currency: 'USD', balance: 0 }]);

  // Демо-транзакции для monthlyStats (только если их ещё нет)
  const aliceUsd = alice.accounts.find((a) => a.currency === 'USD')!;
  const bobUsd = bob.accounts.find((a) => a.currency === 'USD')!;
  const charlieUsd = charlie.accounts.find((a) => a.currency === 'USD')!;

  const existing = await prisma.transaction.count({
    where: { accountId: { in: [aliceUsd.id, bobUsd.id, charlieUsd.id] } },
  });
  if (existing === 0) {
    await prisma.transaction.createMany({
      data: [
        { accountId: aliceUsd.id, type: TransactionType.DEPOSIT, amount: 1000 },
        { accountId: bobUsd.id, type: TransactionType.DEPOSIT, amount: 250 },
        { accountId: aliceUsd.id, type: TransactionType.WITHDRAW, amount: 100 },
      ],
    });
  }

  console.log('Seeded:', { alice: alice.name, bob: bob.name, charlie: charlie.name });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
