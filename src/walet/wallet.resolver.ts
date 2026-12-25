import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  AccountGql,
  MoneyInput,
  MonthlyStatGql,
  MutationResultGql,
  TransactionGql,
  TransferInput,
  UserGql,
} from './wallet.types';

@Resolver()
export class WalletResolver {
  constructor(private readonly prisma: PrismaService) {}

  // ---------- QUERY ----------

  @Query(() => UserGql, { nullable: true })
  async user(@Args('name') name: string): Promise<UserGql | null> {
    const user = await this.prisma.user.findUnique({
      where: { name },
      include: {
        accounts: {
          include: { transactions: { orderBy: { createdAt: 'desc' } } },
        },
      },
    });
    if (!user) return null;

    const accounts: AccountGql[] = user.accounts.map((a) => ({
      currency: a.currency,
      balance: Number(a.balance),
      available: Number(a.available),
      transactions: a.transactions.map<TransactionGql>((t) => ({
        amount: Number(t.amount),
        createdAt: t.createdAt,
      })),
    }));

    // monthlyStats по всем счетам пользователя
    const accountIds = user.accounts.map((a) => a.id);
    const txs = await this.prisma.transaction.findMany({
      where: { accountId: { in: accountIds } },
    });

    const statsMap = new Map<string, { income: number; expense: number; count: number }>();
    for (const t of txs) {
      const month = t.createdAt.toISOString().slice(0, 7); // YYYY-MM
      const s = statsMap.get(month) ?? { income: 0, expense: 0, count: 0 };
      const amt = Number(t.amount);
      if (t.type === 'DEPOSIT' || t.type === 'TRANSFER_IN') s.income += amt;
      else s.expense += amt;
      s.count += 1;
      statsMap.set(month, s);
    }

    const monthlyStats: MonthlyStatGql[] = [...statsMap.entries()]
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([month, v]) => ({ month, ...v }));

    return { name: user.name, accounts, monthlyStats };
  }

  // ---------- MUTATIONS ----------

  @Mutation(() => MutationResultGql)
  async deposit(@Args('input') input: MoneyInput): Promise<MutationResultGql> {
    if (input.amount <= 0) throw new BadRequestException('amount must be > 0');

    return this.prisma.$transaction(async (tx) => {
      const acc = await this.findAccount(tx, input.userName, input.currency);

      const updated = await tx.account.update({
        where: { id: acc.id },
        data: {
          balance: { increment: input.amount },
          available: { increment: input.amount },
        },
      });

      await tx.transaction.create({
        data: {
          accountId: acc.id,
          type: 'DEPOSIT',
          amount: input.amount,
        },
      });

      return { success: true, balance: Number(updated.balance) };
    });
  }

  @Mutation(() => MutationResultGql)
  async withdraw(@Args('input') input: MoneyInput): Promise<MutationResultGql> {
    if (input.amount <= 0) throw new BadRequestException('amount must be > 0');

    return this.prisma.$transaction(async (tx) => {
      const acc = await this.findAccount(tx, input.userName, input.currency);
      if (Number(acc.available) < input.amount) {
        throw new BadRequestException('insufficient funds');
      }

      const updated = await tx.account.update({
        where: { id: acc.id },
        data: {
          balance: { decrement: input.amount },
          available: { decrement: input.amount },
        },
      });

      await tx.transaction.create({
        data: {
          accountId: acc.id,
          type: 'WITHDRAW',
          amount: input.amount,
        },
      });

      return { success: true, balance: Number(updated.balance) };
    });
  }

  @Mutation(() => MutationResultGql)
  async transfer(@Args('input') input: TransferInput): Promise<MutationResultGql> {
    if (input.amount <= 0) throw new BadRequestException('amount must be > 0');
    if (input.fromUserName === input.toUserName) {
      throw new BadRequestException('cannot transfer to the same account');
    }

    return this.prisma.$transaction(async (tx) => {
      const from = await this.findAccount(tx, input.fromUserName, input.currency);
      const to = await this.findAccount(tx, input.toUserName, input.currency);

      if (Number(from.available) < input.amount) {
        throw new BadRequestException('insufficient funds');
      }

      const updatedFrom = await tx.account.update({
        where: { id: from.id },
        data: {
          balance: { decrement: input.amount },
          available: { decrement: input.amount },
        },
      });

      await tx.account.update({
        where: { id: to.id },
        data: {
          balance: { increment: input.amount },
          available: { increment: input.amount },
        },
      });

      const outTx = await tx.transaction.create({
        data: {
          accountId: from.id,
          type: 'TRANSFER_OUT',
          amount: input.amount,
        },
      });

      await tx.transaction.create({
        data: {
          accountId: to.id,
          type: 'TRANSFER_IN',
          amount: input.amount,
          relatedTxId: outTx.id,
        },
      });

      return { success: true, balance: Number(updatedFrom.balance) };
    });
  }

  // ---------- helpers ----------

  private async findAccount(tx: any, userName: string, currency: string) {
    const acc = await tx.account.findFirst({
      where: { user: { name: userName }, currency },
    });
    if (!acc) {
      throw new BadRequestException(
        `account not found for user "${userName}" and currency "${currency}"`,
      );
    }
    return acc;
  }
}
