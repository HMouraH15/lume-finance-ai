import { Controller, Get, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ServeStaticModule } from '@nestjs/serve-static';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { join } from 'path';
import { AgentsModule } from './agents/agents.module';
import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './prisma/prisma.module';
import { WalletModule } from './wallet/wallet.module';

@ApiTags('Health')
@Controller('health')
class HealthController {
  @Get()
  @ApiOperation({ summary: 'Health check Lume Finance AI' })
  check() {
    return { status: 'ok', service: 'lume-finance-ai', timestamp: new Date().toISOString() };
  }
}

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'public'),
      exclude: ['/api/(.*)'],
    }),
    PrismaModule,
    AuthModule,
    WalletModule,
    AgentsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
