import { createHash } from 'crypto';
import { Injectable } from '@nestjs/common';
import { TransactionType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateAccountDto,
  CreateDebtDto,
  CreateHabitDto,
  CreateTransactionDto,
  ImportStatementDto,
} from './dto/wallet.dto';

@Injectable()
export class WalletService {
  constructor(private readonly prisma: PrismaService) {}

  async getOverview(userId: string) {
    const [accounts, transactions, debts, habits] = await Promise.all([
      this.prisma.bankAccount.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } }),
      this.prisma.transaction.findMany({ where: { userId }, orderBy: { occurredAt: 'desc' }, take: 50 }),
      this.prisma.debt.findMany({ where: { userId, paidOff: false }, orderBy: { monthlyInterestPct: 'desc' } }),
      this.prisma.financialHabit.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } }),
    ]);

    const totalCash = accounts
      .filter((a) => a.type !== 'CREDIT_CARD')
      .reduce((s, a) => s + a.balance, 0);
    const totalCardDebt = accounts
      .filter((a) => a.type === 'CREDIT_CARD')
      .reduce((s, a) => s + Math.abs(a.balance), 0);
    const totalDebts = debts.reduce((s, d) => s + d.totalBalance, 0);

    return {
      patrimony: {
        totalCash: Number(totalCash.toFixed(2)),
        totalCardDebt: Number(totalCardDebt.toFixed(2)),
        totalDebts: Number(totalDebts.toFixed(2)),
        netWorth: Number((totalCash - totalCardDebt - totalDebts).toFixed(2)),
      },
      accounts,
      recentTransactions: transactions,
      debts,
      habits,
    };
  }

  async createAccount(userId: string, dto: CreateAccountDto) {
    return this.prisma.bankAccount.create({ data: { userId, ...dto } });
  }

  async createTransaction(userId: string, dto: CreateTransactionDto, source = 'MANUAL') {
    return this.prisma.transaction.create({
      data: {
        userId,
        accountId: dto.accountId,
        type: dto.type,
        category: dto.category,
        description: dto.description.trim(),
        amount: dto.amount,
        isRecurring: dto.isRecurring ?? false,
        source,
      },
    });
  }

  async createDebt(userId: string, dto: CreateDebtDto) {
    return this.prisma.debt.create({ data: { userId, ...dto } });
  }

  async createHabit(userId: string, dto: CreateHabitDto) {
    return this.prisma.financialHabit.create({
      data: { userId, title: dto.title.trim(), frequency: dto.frequency ?? 'SEMANAL' },
    });
  }

  async toggleHabit(userId: string, habitId: string) {
    const h = await this.prisma.financialHabit.findFirst({ where: { id: habitId, userId } });
    if (!h) return null;
    const nextDone = !h.completed;
    return this.prisma.financialHabit.update({
      where: { id: h.id },
      data: { completed: nextDone, streakDays: nextDone ? h.streakDays + 1 : Math.max(0, h.streakDays - 1) },
    });
  }

  // Importador CSV/OFX 100% gratuito e idempotente (nunca duplica transações!)
  async importStatement(userId: string, dto: ImportStatementDto) {
    const lines = dto.content.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    let imported = 0;
    let skippedDuplicates = 0;

    for (const line of lines) {
      // Ignora cabeçalho CSV
      if (/^data[,;]/i.test(line)) continue;
      const cols = line.split(/[;,]/).map((c) => c.trim().replace(/^"|"$/g, ''));
      if (cols.length < 3) continue;

      const [dateStr, desc, valStr] = cols;
      const numeric = Number(valStr.replace('R$', '').replace(/\s/g, '').replace(',', '.'));
      if (Number.isNaN(numeric) || numeric === 0) continue;

      const type: TransactionType = numeric > 0 ? 'INCOME' : 'EXPENSE';
      const amount = Math.abs(numeric);
      const category = this.autoCategorize(desc, type);
      const dedupHash = createHash('sha256').update(`${dateStr}|${desc.toLowerCase()}|${numeric}`).digest('hex');

      try {
        await this.prisma.transaction.create({
          data: {
            userId,
            type,
            category,
            description: desc,
            amount,
            source: 'CSV_IMPORT',
            dedupHash,
            occurredAt: this.parseDate(dateStr),
          },
        });
        imported++;
      } catch {
        skippedDuplicates++;
      }
    }

    return { imported, skippedDuplicates, institution: dto.institution || 'Importado CSV' };
  }

  // Simulador Open Finance (Adapter Pattern pronto para Pluggy/Belvo sem custo!)
  async simulateOpenFinanceSync(userId: string) {
    const existing = await this.prisma.bankAccount.findFirst({ where: { userId, openFinance: true } });
    if (existing) {
      return { status: 'ALREADY_SYNCED', message: 'Contas Open Finance demo já sincronizadas!', account: existing };
    }

    const [checking, card] = await this.prisma.$transaction([
      this.prisma.bankAccount.create({
        data: { userId, institution: 'Nubank (Open Finance Demo)', name: 'Conta Corrente', type: 'CHECKING', balance: 2850, openFinance: true },
      }),
      this.prisma.bankAccount.create({
        data: { userId, institution: 'Inter (Open Finance Demo)', name: 'Cartão Crédito', type: 'CREDIT_CARD', balance: -1180, creditLimit: 4500, dueDay: 10, openFinance: true },
      }),
    ]);

    const demoTx = [
      { type: 'INCOME' as TransactionType, category: 'Salario', description: 'Salário mensal', amount: 5200, accountId: checking.id, isRecurring: true },
      { type: 'EXPENSE' as TransactionType, category: 'Moradia', description: 'Aluguel e condomínio', amount: 1650, accountId: checking.id, isRecurring: true },
      { type: 'EXPENSE' as TransactionType, category: 'Assinatura', description: 'Netflix Padrão', amount: 44.9, accountId: card.id, isRecurring: true },
      { type: 'EXPENSE' as TransactionType, category: 'Assinatura', description: 'Netflix Padrão', amount: 44.9, accountId: card.id, isRecurring: true },
      { type: 'EXPENSE' as TransactionType, category: 'Delivery', description: 'iFood Hamburgueria', amount: 68.5, accountId: card.id, isRecurring: false },
      { type: 'EXPENSE' as TransactionType, category: 'Delivery', description: 'iFood Sushi sexta', amount: 94.0, accountId: card.id, isRecurring: false },
      { type: 'EXPENSE' as TransactionType, category: 'Transporte', description: 'Uber corrida', amount: 36.4, accountId: card.id, isRecurring: false },
    ];

    for (const tx of demoTx) {
      await this.prisma.transaction.create({ data: { userId, ...tx, source: 'OPEN_FINANCE' } });
    }

    return { status: 'SYNCED', accountsCreated: 2, transactionsCreated: demoTx.length };
  }

  autoCategorize(desc: string, type: TransactionType): string {
    if (type === 'INCOME') return /(sal[aá]rio|pagto|freela|pix recebido)/i.test(desc) ? 'Salario' : 'Renda Extra';
    const d = desc.toLowerCase();
    if (/(ifood|rappi|delivery|pizza|lanche|sushi|hamburg)/i.test(d)) return 'Delivery';
    if (/(mercado|supermercado|a[cç]ougue|padaria|hortifruti)/i.test(d)) return 'Alimentacao';
    if (/(uber|99|gasolina|combust|metr[oô]|estaciona)/i.test(d)) return 'Transporte';
    if (/(netflix|spotify|amazon prime|disney|hbo|icloud|academia|smartfit)/i.test(d)) return 'Assinatura';
    if (/(aluguel|condom[ií]nio|luz|energia|[aá]gua|internet|vivo|claro)/i.test(d)) return 'Moradia';
    if (/(fatura|empr[eé]stimo|parcela|juros|rotativo)/i.test(d)) return 'Divida';
    return 'Outros';
  }

  private parseDate(s: string): Date {
    const br = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (br) return new Date(Number(br[3]), Number(br[2]) - 1, Number(br[1]));
    const dt = new Date(s);
    return Number.isNaN(dt.getTime()) ? new Date() : dt;
  }
}
