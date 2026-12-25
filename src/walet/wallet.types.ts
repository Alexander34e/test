import { ObjectType, Field, Float, Int, InputType } from '@nestjs/graphql';

@ObjectType()
export class TransactionGql {
  @Field(() => Float)
  amount: number;

  @Field()
  createdAt: Date;
}

@ObjectType()
export class AccountGql {
  @Field()
  currency: string;

  @Field(() => Float)
  balance: number;

  @Field(() => Float)
  available: number;

  @Field(() => [TransactionGql])
  transactions: TransactionGql[];
}

@ObjectType()
export class MonthlyStatGql {
  @Field()
  month: string;

  @Field(() => Float)
  income: number;

  @Field(() => Float)
  expense: number;

  @Field(() => Int)
  count: number;
}

@ObjectType()
export class UserGql {
  @Field()
  name: string;

  @Field(() => [AccountGql])
  accounts: AccountGql[];

  @Field(() => [MonthlyStatGql])
  monthlyStats: MonthlyStatGql[];
}

@InputType()
export class MoneyInput {
  @Field()
  userName: string;

  @Field()
  currency: string;

  @Field(() => Float)
  amount: number;
}

@InputType()
export class TransferInput {
  @Field()
  fromUserName: string;

  @Field()
  toUserName: string;

  @Field()
  currency: string;

  @Field(() => Float)
  amount: number;
}

@ObjectType()
export class MutationResultGql {
  @Field()
  success: boolean;

  @Field(() => Float)
  balance: number;
}
