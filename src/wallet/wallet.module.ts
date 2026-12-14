import { Body, Controller, Get, Module, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser, JwtAuthGuard } from '../auth/auth.module';
import {
  CreateAccountDto,
  CreateDebtDto,
  CreateHabitDto,
  CreateTransactionDto,
  ImportStatementDto,
} from './dto/wallet.dto';
import { WalletService } from './wallet.service';

@ApiTags('Contas, Extrato OFX/CSV, Dívidas & Open Finance')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('wallet')
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Get('overview')
  @ApiOperation({ summary: 'Visão unificada de patrimônio, contas, faturas, dívidas e hábitos' })
  overview(@CurrentUser() u: AuthUser) { return this.walletService.getOverview(u.userId); }

  @Post('accounts')
  @ApiOperation({ summary: 'Cadastrar conta bancária ou cartão de crédito' })
  createAccount(@CurrentUser() u: AuthUser, @Body() dto: CreateAccountDto) {
    return this.walletService.createAccount(u.userId, dto);
  }

  @Post('transactions')
  @ApiOperation({ summary: 'Registrar receita ou despesa manual' })
  createTransaction(@CurrentUser() u: AuthUser, @Body() dto: CreateTransactionDto) {
    return this.walletService.createTransaction(u.userId, dto);
  }

  @Post('debts')
  @ApiOperation({ summary: 'Cadastrar dívida (com taxa de juros % a.m.) para o Plano de Quitação' })
  createDebt(@CurrentUser() u: AuthUser, @Body() dto: CreateDebtDto) {
    return this.walletService.createDebt(u.userId, dto);
  }

  @Post('import-statement')
  @ApiOperation({ summary: 'Importar extrato bancário CSV com deduplicação automática (SHA-256)' })
  importStatement(@CurrentUser() u: AuthUser, @Body() dto: ImportStatementDto) {
    return this.walletService.importStatement(u.userId, dto);
  }

  @Post('open-finance/demo-sync')
  @ApiOperation({ summary: 'Simular conexão Open Finance multibancos (Nubank + Inter) 100% grátis' })
  demoSync(@CurrentUser() u: AuthUser) {
    return this.walletService.simulateOpenFinanceSync(u.userId);
  }

  @Post('habits')
  @ApiOperation({ summary: 'Criar hábito financeiro personalizado' })
  createHabit(@CurrentUser() u: AuthUser, @Body() dto: CreateHabitDto) {
    return this.walletService.createHabit(u.userId, dto);
  }

  @Patch('habits/:id/toggle')
  @ApiOperation({ summary: 'Marcar/desmarcar hábito e atualizar streak' })
  toggleHabit(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.walletService.toggleHabit(u.userId, id);
  }
}

@Module({ controllers: [WalletController], providers: [WalletService], exports: [WalletService] })
export class WalletModule {}
