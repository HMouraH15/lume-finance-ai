import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AccountType, TransactionType } from '@prisma/client';
import { IsBoolean, IsEnum, IsInt, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export class CreateAccountDto {
  @ApiProperty({ example: 'Nubank' })
  @IsString()
  institution!: string;

  @ApiProperty({ example: 'Conta Principal' })
  @IsString()
  name!: string;

  @ApiProperty({ enum: AccountType, default: AccountType.CHECKING })
  @IsEnum(AccountType)
  type!: AccountType;

  @ApiProperty({ example: 1850.5 })
  @IsNumber()
  balance!: number;

  @ApiPropertyOptional({ example: 4500 })
  @IsOptional()
  @IsNumber()
  creditLimit?: number;

  @ApiPropertyOptional({ example: 10 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(31)
  dueDay?: number;
}

export class CreateTransactionDto {
  @ApiProperty({ enum: TransactionType })
  @IsEnum(TransactionType)
  type!: TransactionType;

  @ApiProperty({ example: 'Delivery' })
  @IsString()
  category!: string;

  @ApiProperty({ example: 'iFood jantar sexta' })
  @IsString()
  description!: string;

  @ApiProperty({ example: 54.9 })
  @IsNumber()
  @Min(0.01)
  amount!: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  accountId?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isRecurring?: boolean;
}

export class CreateDebtDto {
  @ApiProperty({ example: 'Rotativo Cartão Nubank' })
  @IsString()
  creditor!: string;

  @ApiProperty({ example: 2400 })
  @IsNumber()
  @Min(1)
  totalBalance!: number;

  @ApiProperty({ example: 13.5, description: 'Taxa de juros mensal (% a.m.)' })
  @IsNumber()
  @Min(0)
  monthlyInterestPct!: number;

  @ApiProperty({ example: 350 })
  @IsNumber()
  @Min(1)
  minMonthlyPayment!: number;
}

export class ImportStatementDto {
  @ApiProperty({ description: 'Conteúdo CSV (data,descricao,valor) ou OFX exportado do banco' })
  @IsString()
  content!: string;

  @ApiPropertyOptional({ example: 'Nubank' })
  @IsOptional()
  @IsString()
  institution?: string;
}

export class CreateHabitDto {
  @ApiProperty({ example: 'Revisar gastos do dia em 2 minutos antes de dormir' })
  @IsString()
  title!: string;

  @ApiPropertyOptional({ example: 'DIARIO' })
  @IsOptional()
  @IsString()
  frequency?: string;
}
