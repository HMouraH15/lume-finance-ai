import { Body, Controller, Get, Module, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsInt, IsNumber, IsString, Max, Min, MinLength } from 'class-validator';
import { AuthUser, CurrentUser, JwtAuthGuard } from '../auth/auth.module';
import { WalletModule } from '../wallet/wallet.module';
import { AgentsService } from './agents.service';

export class ChatMessageDto {
  @ApiProperty({ example: 'Gastei 48,90 no iFood hoje' })
  @IsString()
  @MinLength(2)
  message!: string;
}

export class SimulateCompoundDto {
  @ApiProperty({ example: 500 })
  @IsNumber()
  @Min(0)
  initialAmount!: number;

  @ApiProperty({ example: 400 })
  @IsNumber()
  @Min(0)
  monthlyContribution!: number;

  @ApiProperty({ example: 11.5, description: 'Taxa anual estimada em % (ex: Selic/CDI)' })
  @IsNumber()
  @Min(1)
  @Max(40)
  annualRatePct!: number;

  @ApiProperty({ example: 36, description: 'Prazo em meses' })
  @IsInt()
  @Min(1)
  @Max(600)
  months!: number;
}

@ApiTags('Agentes de IA (Secretária, Sentinel, Plano de Ação e Corretoras)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('agents')
export class AgentsController {
  constructor(private readonly agentsService: AgentsService) {}

  @Post('chat')
  @ApiOperation({ summary: 'Conversar com a Secretária IA (registra gastos por texto ou responde sobre seus dados)' })
  chat(@CurrentUser() u: AuthUser, @Body() dto: ChatMessageDto) {
    return this.agentsService.handleChat(u.userId, dto.message);
  }

  @Get('alerts')
  @ApiOperation({ summary: 'Sentinel Preditivo: cobranças duplicadas, assinaturas ocultas e alerta de saldo' })
  alerts(@CurrentUser() u: AuthUser) {
    return this.agentsService.detectPredictiveAlerts(u.userId);
  }

  @Get('action-plan')
  @ApiOperation({ summary: 'Plano de Ação 30/60/90 dias 100% personalizado (Sair do Vermelho / Hábitos / Investir)' })
  actionPlan(@CurrentUser() u: AuthUser) {
    return this.agentsService.buildActionPlan(u.userId);
  }

  @Get('investments')
  @ApiOperation({ summary: 'Comparador de Corretoras Taxa Zero + Alocação Educacional para seu Perfil' })
  investments(@CurrentUser() u: AuthUser) {
    return this.agentsService.getInvestmentGuide(u.userId);
  }

  @Post('investments/simulate')
  @ApiOperation({ summary: 'Simulador de Juros Compostos para metas e aposentadoria' })
  simulate(@Body() dto: SimulateCompoundDto) {
    return this.agentsService.simulateCompoundInterest(
      dto.initialAmount,
      dto.monthlyContribution,
      dto.annualRatePct,
      dto.months,
    );
  }
}

@Module({
  imports: [WalletModule],
  controllers: [AgentsController],
  providers: [AgentsService],
  exports: [AgentsService],
})
export class AgentsModule {}
