import { AgentsService } from './agents.service';

describe('AgentsService (4 Agentes de IA — Lume Finance AI)', () => {
  const prismaMock: any = {
    user: { findUnique: jest.fn() },
    transaction: { findMany: jest.fn(), create: jest.fn() },
    debt: { findMany: jest.fn() },
    bankAccount: { findMany: jest.fn() },
  };
  const walletMock: any = {
    autoCategorize: jest.fn().mockReturnValue('Delivery'),
    createTransaction: jest.fn().mockResolvedValue({ id: 'tx-1', category: 'Delivery', amount: 48.9 }),
  };

  let service: AgentsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AgentsService(prismaMock, walletMock);
  });

  it('Agente 1 (Chat): deve interpretar frase natural e registrar gasto automaticamente', async () => {
    const res = await service.handleChat('u-1', 'Gastei 48,90 no iFood hoje');
    expect(res.actionTaken).toBe('TRANSACTION_CREATED');
    expect(walletMock.createTransaction).toHaveBeenCalledWith(
      'u-1',
      expect.objectContaining({ type: 'EXPENSE', amount: 48.9, category: 'Delivery' }),
      'CHAT',
    );
  });

  it('Agente 2 (Sentinel): deve detectar cobranças duplicadas e saldo negativo no mês', async () => {
    prismaMock.transaction.findMany.mockResolvedValue([
      { type: 'INCOME', category: 'Salario', description: 'Salário', amount: 1000, isRecurring: true },
      { type: 'EXPENSE', category: 'Assinatura', description: 'Netflix Padrão', amount: 44.9, isRecurring: true },
      { type: 'EXPENSE', category: 'Assinatura', description: 'Netflix Padrão', amount: 44.9, isRecurring: true },
      { type: 'EXPENSE', category: 'Moradia', description: 'Aluguel', amount: 1200, isRecurring: true },
    ]);

    const res = await service.detectPredictiveAlerts('u-1');
    const codes = res.alerts.map((a) => a.code);
    expect(codes).toContain('DUPLICATE_CHARGE');
    expect(codes).toContain('NEGATIVE_CASHFLOW');
  });

  it('Agente 3 (Plano de Ação): deve priorizar método AVALANCHE para dívida com juros altos', async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      goalMode: 'GET_OUT_OF_DEBT',
      monthlyIncome: 5000,
      essentialsBudgetPct: 50,
      lifestyleBudgetPct: 30,
      savingsBudgetPct: 20,
      emergencyMonthsGoal: 6,
    });
    prismaMock.transaction.findMany.mockResolvedValue([]);
    prismaMock.bankAccount.findMany.mockResolvedValue([{ type: 'CHECKING', balance: 1500 }]);
    prismaMock.debt.findMany.mockResolvedValue([
      { creditor: 'Empréstimo', totalBalance: 1200, monthlyInterestPct: 3.5 },
      { creditor: 'Rotativo Cartão', totalBalance: 2500, monthlyInterestPct: 14.2 },
    ]);

    const plan = await service.buildActionPlan('u-1');
    expect(plan.debtStrategy.recommendedMethod).toBe('AVALANCHE');
    expect(plan.debtStrategy.avalancheOrder[0].creditor).toBe('Rotativo Cartão');
    expect(plan.actionSteps).toHaveLength(3);
  });

  it('Agente 4 (Investimentos): deve alertar para quitar dívida cara antes de investir e simular juros compostos', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ riskProfile: 'MODERATE' });
    prismaMock.debt.findMany.mockResolvedValue([{ creditor: 'Cheque Especial', monthlyInterestPct: 8 }]);
    prismaMock.bankAccount.findMany.mockResolvedValue([]);

    const guide = await service.getInvestmentGuide('u-1');
    expect(guide.readinessMessage).toContain('Cheque Especial');
    expect(guide.recommendedBrokers.length).toBeGreaterThanOrEqual(5);

    const sim = service.simulateCompoundInterest(1000, 500, 12, 24);
    expect(sim.totalInvested).toBe(13000);
    expect(sim.finalBalance).toBeGreaterThan(14500);
  });
});
