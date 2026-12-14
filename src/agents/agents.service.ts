import { Injectable } from '@nestjs/common';
import { FinancialGoalMode, RiskProfile, TransactionType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { WalletService } from '../wallet/wallet.service';

export interface BrokerageOption {
  name: string;
  custodyFee: string;
  stockBrokerageFee: string;
  bestFor: string;
  pros: string[];
  minInitial: string;
}

const BRAZIL_BROKERS: BrokerageOption[] = [
  {
    name: 'Nubank (NuInvest integrado)',
    custodyFee: 'R$ 0 (Taxa Zero)',
    stockBrokerageFee: 'R$ 0 em Ações, FIIs e ETFs',
    bestFor: 'Iniciantes que querem tudo no mesmo app (Caixinhas + Tesouro + Bolsa)',
    pros: ['Interface super simples no celular', 'Caixinhas RDB 100% CDI com liquidez diária (FGC)', 'Zero corretagem'],
    minInitial: 'A partir de R$ 1',
  },
  {
    name: 'Banco Inter (Inter Invest)',
    custodyFee: 'R$ 0 (Taxa Zero)',
    stockBrokerageFee: 'R$ 0 no Brasil (e conta global gratuita)',
    bestFor: 'Quem quer renda fixa (CDB/LCI/LCA) + bolsa BR + investir em dólar sem taxa',
    pros: ['Conta digital + corretora integradas', 'Boas opções de LCI/LCA isentas de IR', 'Acesso a ETFs americanos (Global Account)'],
    minInitial: 'A partir de R$ 1',
  },
  {
    name: 'Rico Investimentos',
    custodyFee: 'R$ 0 (Taxa Zero)',
    stockBrokerageFee: 'R$ 0 em Ações, FIIs e ETFs',
    bestFor: 'Quem busca prateleira gigante de CDBs, Tesouro Direto e relatórios educativos',
    pros: ['Plataforma completa do grupo XP com corretagem zero', 'Ótima variedade de renda fixa', 'App muito didático'],
    minInitial: 'A partir de R$ 30 (Tesouro Direto)',
  },
  {
    name: 'BTG Pactual Investimentos',
    custodyFee: 'R$ 0 em Renda Fixa e Tesouro',
    stockBrokerageFee: 'Taxa regressiva (isenta em FIIs)',
    bestFor: 'Quem já está construindo patrimônio maior e quer análises premium e CDBs fortes',
    pros: ['Melhor estrutura de research/análises do mercado', 'Excelente atendimento e segurança', 'Forte em renda fixa e fundos'],
    minInitial: 'A partir de R$ 100',
  },
  {
    name: 'Íon Itaú',
    custodyFee: 'R$ 0 (Taxa Zero)',
    stockBrokerageFee: 'R$ 0 em Ações, FIIs e ETFs',
    bestFor: 'Quem já tem conta no Itaú e quer solidez de bancão com taxa zero',
    pros: ['Integração nativa com conta Itaú', 'Corretagem zero e CDBs de liquidez diária', 'Alta segurança institucional'],
    minInitial: 'A partir de R$ 1',
  },
];

@Injectable()
export class AgentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly walletService: WalletService,
  ) {}

  // =========================================================================
  // AGENTE 1: SECRETÁRIA FINANCEIRA CONVERSACIONAL (CHAT + REGISTRO NATURAL)
  // =========================================================================
  async handleChat(userId: string, message: string) {
    const clean = message.trim();
    const lower = clean.toLowerCase();

    // 1) Detecta intenção de LANÇAR gasto ou receita por linguagem natural
    const amountMatch =
      clean.match(/R\$\s*(\d{1,6}(?:[.,]\d{1,2})?)/i) ||
      clean.match(/\b(\d{1,6}[.,]\d{2})\b/) ||
      clean.match(/(?:gastei|paguei|comprei|recebi|entrou|ganhei)\s+(?:r\$\s*)?(\d{1,6}(?:[.,]\d{1,2})?)/i);

    const isRecordIntent = /(gastei|paguei|comprei|recebi|entrou|ganhei|lance|lança|registra)/i.test(lower);

    if (isRecordIntent && amountMatch) {
      const amount = Number(amountMatch[1].replace(',', '.'));
      const type: TransactionType = /(recebi|entrou|ganhei|sal[aá]rio)/i.test(lower) ? 'INCOME' : 'EXPENSE';
      const category = this.walletService.autoCategorize(clean, type);

      const tx = await this.walletService.createTransaction(
        userId,
        { type, category, description: clean, amount, isRecurring: /mensal|assinatura|todo m[eê]s/i.test(lower) },
        'CHAT',
      );

      return {
        agent: 'Secretária Lume 💬',
        actionTaken: 'TRANSACTION_CREATED',
        transaction: tx,
        reply: `Anotado! Registrei ${type === 'INCOME' ? 'uma receita' : 'um gasto'} de R$ ${amount.toFixed(2)} na categoria **${category}**. Quer ver quanto ainda sobra no seu orçamento este mês?`,
      };
    }

    // 2) Perguntas consultivas baseadas nos dados reais do usuário
    const [plan, alerts, invest] = await Promise.all([
      this.buildActionPlan(userId),
      this.detectPredictiveAlerts(userId),
      this.getInvestmentGuide(userId),
    ]);

    if (/(vermelho|d[ií]vida|juros|quitar|devendo)/i.test(lower)) {
      const firstStep = plan.actionSteps[0];
      return {
        agent: 'Estrategista Lume 🎯',
        actionTaken: 'DEBT_STRATEGY',
        reply: `Analisei suas finanças: você tem R$ ${plan.snapshot.totalDebts.toFixed(2)} em dívidas cadastradas. ${plan.debtStrategy.recommendedMethodSummary} Primeiro passo hoje: ${firstStep?.title} — ${firstStep?.detail}`,
      };
    }

    if (/(corretora|investir|investimento|cdb|tesouro|selic|bolsa|fii)/i.test(lower)) {
      return {
        agent: 'Guia de Investimentos Lume 📈',
        actionTaken: 'INVESTMENT_GUIDE',
        reply: `${invest.readinessMessage} Top corretoras taxa zero recomendadas pro seu perfil (${invest.riskProfile}): ${invest.recommendedBrokers.slice(0, 3).map((b) => b.name).join(', ')}.`,
      };
    }

    if (/(alerta|duplicad|assinatura|estour|cuidado)/i.test(lower)) {
      const topAlert = alerts.alerts[0];
      return {
        agent: 'Sentinel Preditivo Lume 🕵️',
        actionTaken: 'ALERTS_SUMMARY',
        reply: topAlert
          ? `Encontrei ${alerts.alerts.length} ponto(s) de atenção! O principal agora: ${topAlert.title} — ${topAlert.message}`
          : 'Tudo tranquilo no radar! Nenhuma cobrança duplicada ou gasto fora da curva detectado este mês.',
      };
    }

    // 3) Se houver GEMINI_API_KEY configurada, usa Gemini com contexto real!
    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    if (geminiKey && process.env.AI_PROVIDER !== 'heuristic') {
      try {
        const llmReply = await this.askGeminiSecretary(geminiKey, clean, plan, alerts);
        if (llmReply) {
          return { agent: 'Secretária Lume (Gemini IA) ✨', actionTaken: 'AI_ANSWER', reply: llmReply };
        }
      } catch {
        // fallback local abaixo
      }
    }

    // 4) Resumo consultivo local 100% gratuito e preciso
    return {
      agent: 'Secretária Lume 💬',
      actionTaken: 'SUMMARY',
      reply: `Resumo atual do seu mês: receitas R$ ${plan.snapshot.monthIncome.toFixed(2)}, gastos R$ ${plan.snapshot.monthExpense.toFixed(2)}, saldo livre estimado R$ ${plan.snapshot.monthlySurplus.toFixed(2)}. Seu foco ativo é **${plan.goalLabel}**. Dica imediata: ${plan.actionSteps[0]?.detail}`,
    };
  }

  // =========================================================================
  // AGENTE 2: SENTINEL PREDITIVO (DUPLICADAS, ASSINATURAS E PICOS DE GASTO)
  // =========================================================================
  async detectPredictiveAlerts(userId: string) {
    const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const txs = await this.prisma.transaction.findMany({
      where: { userId, occurredAt: { gte: startOfMonth } },
      orderBy: { occurredAt: 'desc' },
    });

    const alerts: Array<{ severity: 'HIGH' | 'MEDIUM' | 'INFO'; code: string; title: string; message: string }> = [];

    // 1) Cobranças duplicadas (mesma descrição normalizada + mesmo valor)
    const seen = new Map<string, number>();
    for (const tx of txs.filter((t) => t.type === 'EXPENSE')) {
      const key = `${tx.description.toLowerCase().trim()}|${tx.amount.toFixed(2)}`;
      seen.set(key, (seen.get(key) || 0) + 1);
    }
    for (const [key, count] of seen.entries()) {
      if (count >= 2) {
        const [desc, val] = key.split('|');
        alerts.push({
          severity: 'HIGH',
          code: 'DUPLICATE_CHARGE',
          title: 'Possível cobrança duplicada!',
          message: `"${desc}" no valor de R$ ${val} apareceu ${count}x neste mês. Vale conferir na fatura e pedir estorno se for erro!`,
        });
      }
    }

    // 2) Assinaturas recorrentes somando no ano
    const subs = txs.filter((t) => t.type === 'EXPENSE' && (t.category === 'Assinatura' || t.isRecurring));
    const subsMonthly = subs.reduce((s, t) => s + t.amount, 0);
    if (subsMonthly > 100) {
      alerts.push({
        severity: 'MEDIUM',
        code: 'SUBSCRIPTIONS_WEIGHT',
        title: 'Assinaturas pesando no ano',
        message: `Seus gastos recorrentes/assinaturas somam R$ ${subsMonthly.toFixed(2)}/mês (R$ ${(subsMonthly * 12).toFixed(2)}/ano). Cancelar 1 ou 2 que você não usa já vira aporte na sua reserva!`,
      });
    }

    // 3) Gastos maiores que receitas (Risco de fechar no vermelho)
    const inc = txs.filter((t) => t.type === 'INCOME').reduce((s, t) => s + t.amount, 0);
    const exp = txs.filter((t) => t.type === 'EXPENSE').reduce((s, t) => s + t.amount, 0);
    if (exp > inc && exp > 0) {
      alerts.push({
        severity: 'HIGH',
        code: 'NEGATIVE_CASHFLOW',
        title: 'Alerta: mês no vermelho!',
        message: `Seus gastos (R$ ${exp.toFixed(2)}) ultrapassaram suas receitas (R$ ${inc.toFixed(2)}). Ative o modo "Sair do Vermelho" no seu Plano de Ação!`,
      });
    }

    return { totalAlerts: alerts.length, alerts };
  }

  // =========================================================================
  // AGENTE 3: ESTRATEGISTA DE PLANO DE AÇÃO PERSONALIZADO (30 / 60 / 90 DIAS)
  // =========================================================================
  async buildActionPlan(userId: string) {
    const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const [user, txs, debts, accounts] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: userId } }),
      this.prisma.transaction.findMany({ where: { userId, occurredAt: { gte: startOfMonth } } }),
      this.prisma.debt.findMany({ where: { userId, paidOff: false } }),
      this.prisma.bankAccount.findMany({ where: { userId } }),
    ]);

    const monthIncomeTx = txs.filter((t) => t.type === 'INCOME').reduce((s, t) => s + t.amount, 0);
    const monthIncome = Math.max(monthIncomeTx, user?.monthlyIncome ?? 0);
    const monthExpense = txs.filter((t) => t.type === 'EXPENSE').reduce((s, t) => s + t.amount, 0);
    const monthlySurplus = Number((monthIncome - monthExpense).toFixed(2));

    const totalCash = accounts.filter((a) => a.type !== 'CREDIT_CARD').reduce((s, a) => s + a.balance, 0);
    const totalDebts = debts.reduce((s, d) => s + d.totalBalance, 0);
    const emergencyTarget = Number(((monthExpense || monthIncome * 0.6 || 2000) * (user?.emergencyMonthsGoal ?? 6)).toFixed(2));

    // Estratégias de Dívida: Avalanche (maior juros primeiro) vs Bola de Neve (menor saldo primeiro)
    const avalancheOrder = [...debts].sort((a, b) => b.monthlyInterestPct - a.monthlyInterestPct);
    const snowballOrder = [...debts].sort((a, b) => a.totalBalance - b.totalBalance);

    const goalMode: FinancialGoalMode = user?.goalMode ?? 'BUILD_HABITS';
    const goalLabels: Record<FinancialGoalMode, string> = {
      GET_OUT_OF_DEBT: '🔴 Sair do Vermelho e Quitar Dívidas',
      BUILD_HABITS: '🟢 Criar Hábitos Financeiros e Reserva',
      START_INVESTING: '📈 Começar a Investir com Segurança',
      WEALTH_GROWTH: '🚀 Multiplicar Patrimônio e Metas Grandes',
    };

    const actionSteps = this.generateTailoredSteps(goalMode, {
      monthIncome,
      monthExpense,
      monthlySurplus,
      totalCash,
      totalDebts,
      emergencyTarget,
      topDebt: avalancheOrder[0],
      essentialsPct: user?.essentialsBudgetPct ?? 50,
      lifestylePct: user?.lifestyleBudgetPct ?? 30,
      savingsPct: user?.savingsBudgetPct ?? 20,
    });

    return {
      goalMode,
      goalLabel: goalLabels[goalMode],
      snapshot: {
        monthIncome: Number(monthIncome.toFixed(2)),
        monthExpense: Number(monthExpense.toFixed(2)),
        monthlySurplus,
        totalCash: Number(totalCash.toFixed(2)),
        totalDebts: Number(totalDebts.toFixed(2)),
        emergencyTarget,
        emergencyProgressPct: emergencyTarget > 0 ? Math.min(100, Math.round((totalCash / emergencyTarget) * 100)) : 0,
      },
      customBudget: {
        essentialsLimit: Number((monthIncome * ((user?.essentialsBudgetPct ?? 50) / 100)).toFixed(2)),
        lifestyleLimit: Number((monthIncome * ((user?.lifestyleBudgetPct ?? 30) / 100)).toFixed(2)),
        savingsTarget: Number((monthIncome * ((user?.savingsBudgetPct ?? 20) / 100)).toFixed(2)),
      },
      debtStrategy: {
        hasDebts: debts.length > 0,
        recommendedMethod: avalancheOrder[0]?.monthlyInterestPct >= 5 ? 'AVALANCHE' : 'BOLA_DE_NEVE',
        recommendedMethodSummary:
          debts.length === 0
            ? 'Você está livre de dívidas cadastradas! Foque 100% em reserva e investimentos.'
            : avalancheOrder[0].monthlyInterestPct >= 5
            ? `Use o método AVALANCHE: ataque primeiro "${avalancheOrder[0].creditor}" (${avalancheOrder[0].monthlyInterestPct}% juros/mês) — economiza o máximo de juros!`
            : `Use o método BOLA DE NEVE: quite primeiro "${snowballOrder[0].creditor}" (R$ ${snowballOrder[0].totalBalance.toFixed(2)}) para ganhar fôlego rápido no orçamento!`,
        avalancheOrder: avalancheOrder.map((d) => ({ creditor: d.creditor, balance: d.totalBalance, interestPct: d.monthlyInterestPct })),
        snowballOrder: snowballOrder.map((d) => ({ creditor: d.creditor, balance: d.totalBalance, interestPct: d.monthlyInterestPct })),
      },
      actionSteps,
    };
  }

  // =========================================================================
  // AGENTE 4: GUIA DE CORRETORAS TAXA ZERO & INVESTIMENTOS + SIMULADOR
  // =========================================================================
  async getInvestmentGuide(userId: string) {
    const [user, debts, accounts] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: userId } }),
      this.prisma.debt.findMany({ where: { userId, paidOff: false } }),
      this.prisma.bankAccount.findMany({ where: { userId } }),
    ]);

    const riskProfile: RiskProfile = user?.riskProfile ?? 'CONSERVATIVE';
    const expensiveDebt = debts.find((d) => d.monthlyInterestPct > 2);
    const totalCash = accounts.filter((a) => a.type !== 'CREDIT_CARD').reduce((s, a) => s + a.balance, 0);

    const readinessMessage = expensiveDebt
      ? `⚠️ Antes de buscar investimentos arriscados, priorize quitar "${expensiveDebt.creditor}" (${expensiveDebt.monthlyInterestPct}%/mês) — nenhum investimento seguro rende mais que juros de cartão/cheque especial!`
      : totalCash < 3000
      ? '🛡️ Passo 1: Monte sua Reserva de Emergência em liquidez diária (Tesouro Selic ou CDB 100%+ CDI com proteção do FGC) antes de ir para a Bolsa!'
      : '🚀 Base sólida! Você já pode diversificar conforme seu perfil de risco usando corretoras taxa zero.';

    const allocationByRisk: Record<RiskProfile, Array<{ bucket: string; pct: number; examples: string; why: string }>> = {
      CONSERVATIVE: [
        { bucket: 'Liquidez Diária / Reserva', pct: 60, examples: 'Tesouro Selic · CDB 100%+ CDI (FGC)', why: 'Segurança máxima e resgate no mesmo dia.' },
        { bucket: 'Renda Fixa Isenta de IR', pct: 30, examples: 'LCI / LCA de bancos sólidos (FGC)', why: 'Sem Imposto de Renda para pessoa física.' },
        { bucket: 'Proteção contra Inflação', pct: 10, examples: 'Tesouro IPCA+', why: 'Protege seu poder de compra no longo prazo.' },
      ],
      MODERATE: [
        { bucket: 'Reserva & Pós-fixado', pct: 45, examples: 'Tesouro Selic · CDB 100%+ CDI', why: 'Estabilidade e liquidez.' },
        { bucket: 'Inflação & Isentos', pct: 30, examples: 'Tesouro IPCA+ · LCI / LCA', why: 'Crescimento real acima da inflação.' },
        { bucket: 'Renda Variável Diversificada', pct: 25, examples: 'ETFs (IVVB11 / BOVA11) · FIIs sólidos', why: 'Renda passiva mensal e crescimento global.' },
      ],
      AGGRESSIVE: [
        { bucket: 'Reserva de Segurança', pct: 25, examples: 'Tesouro Selic · CDB Liquidez Diária', why: 'Nunca precisar vender ações na baixa.' },
        { bucket: 'Renda Fixa IPCA+', pct: 25, examples: 'Tesouro IPCA+ longo prazo', why: 'Equilíbrio de carteira.' },
        { bucket: 'Ações, FIIs & Exterior', pct: 50, examples: 'ETFs globais (IVVB11/WRLD11), Ações e FIIs', why: 'Potencial máximo de multiplicação no longo prazo.' },
      ],
    };

    return {
      disclaimer: 'Conteúdo educacional para apoiar sua organização financeira — não constitui recomendação individual de compra/venda regulada pela CVM.',
      riskProfile,
      readinessMessage,
      suggestedAllocation: allocationByRisk[riskProfile],
      recommendedBrokers: BRAZIL_BROKERS,
    };
  }

  simulateCompoundInterest(initialAmount: number, monthlyContribution: number, annualRatePct: number, months: number) {
    const monthlyRate = Math.pow(1 + annualRatePct / 100, 1 / 12) - 1;
    let balance = initialAmount;
    for (let i = 0; i < months; i++) {
      balance = balance * (1 + monthlyRate) + monthlyContribution;
    }
    const totalInvested = Number((initialAmount + monthlyContribution * months).toFixed(2));
    const finalBalance = Number(balance.toFixed(2));
    const totalInterestEarned = Number((finalBalance - totalInvested).toFixed(2));

    return { totalInvested, totalInterestEarned, finalBalance, months, annualRatePct };
  }

  private generateTailoredSteps(
    goal: FinancialGoalMode,
    ctx: {
      monthIncome: number;
      monthExpense: number;
      monthlySurplus: number;
      totalCash: number;
      totalDebts: number;
      emergencyTarget: number;
      topDebt?: { creditor: string; totalBalance: number; monthlyInterestPct: number };
      essentialsPct: number;
      lifestylePct: number;
      savingsPct: number;
    },
  ) {
    if (goal === 'GET_OUT_OF_DEBT') {
      return [
        { horizon: 'Dias 1–7', title: 'Estancar vazamentos e mapear juros reais', detail: ctx.topDebt ? `Priorize negociar "${ctx.topDebt.creditor}" (${ctx.topDebt.monthlyInterestPct}%/mês) pedindo desconto à vista ou parcelamento com juros menores.` : 'Cadastre todas as dívidas com taxa de juros para ativar o plano Avalanche automático.' },
        { horizon: 'Dias 8–30', title: 'Teto de emergência no estilo de vida', detail: `Reduza gastos não essenciais temporariamente para sobrar pelo menos R$ ${Math.max(200, Math.round(ctx.monthIncome * 0.2))} extras/mês só para abater dívidas.` },
        { horizon: 'Dias 31–90', title: 'Mini-reserva blindada (R$ 1.000)', detail: 'Separe R$ 1.000 em liquidez diária para nunca mais voltar pro rotativo do cartão em imprevistos.' },
      ];
    }
    if (goal === 'START_INVESTING' || goal === 'WEALTH_GROWTH') {
      return [
        { horizon: 'Dias 1–7', title: 'Abrir conta em corretora taxa zero', detail: 'Escolha uma corretora sem taxa de custódia/corretagem (ex: Nubank, Inter, Rico ou Íon) na aba Investir.' },
        { horizon: 'Dias 8–30', title: 'Automatizar aporte no dia do salário ("Pague-se primeiro")', detail: `Transfira automaticamente R$ ${Math.max(100, Math.round(ctx.monthIncome * (ctx.savingsPct / 100)))} (${ctx.savingsPct}% da renda) assim que o salário cair.` },
        { horizon: 'Dias 31–90', title: 'Completar Reserva + Diversificar', detail: `Sua meta de reserva é R$ ${ctx.emergencyTarget.toFixed(2)}. Após completar, diversifique conforme sua alocação sugerida!` },
      ];
    }
    return [
      { horizon: 'Dias 1–7', title: 'Regra dos 2 minutos no Chat Lume', detail: 'Anote cada gasto no chat assim que pagar (ex: "gastei 35 almoço") para enxergar para onde seu dinheiro vai.' },
      { horizon: 'Dias 8–30', title: `Seguir orçamento personalizado (${ctx.essentialsPct}/${ctx.lifestylePct}/${ctx.savingsPct})`, detail: `Reserve R$ ${Math.max(100, Math.round(ctx.monthIncome * (ctx.savingsPct / 100)))}/mês para sua reserva de emergência (meta: R$ ${ctx.emergencyTarget.toFixed(2)}).` },
      { horizon: 'Dias 31–90', title: 'Faxina de assinaturas e revisão semanal', detail: 'Use os alertas do Sentinel todo domingo para cortar cobranças esquecidas e manter seu streak no azul!' },
    ];
  }

  private async askGeminiSecretary(apiKey: string, userMsg: string, plan: any, alerts: any): Promise<string | null> {
    const prompt = `Você é a Lume, secretária financeira pessoal brasileira (tom humano, direto, acolhedor e prático, sem economês).
Contexto real do usuário: objetivo=${plan.goalLabel}, renda=${plan.snapshot.monthIncome}, gastos=${plan.snapshot.monthExpense}, dívidas=${plan.snapshot.totalDebts}, alertas=${alerts.totalAlerts}.
Pergunta do usuário: "${userMsg}"
Responda em no máximo 4 linhas práticas com um próximo passo claro.`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
      },
    );
    if (!res.ok) return null;
    const data: any = await res.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || null;
  }
}
