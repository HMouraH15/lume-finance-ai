import {
  Body,
  ConflictException,
  Controller,
  createParamDecorator,
  ExecutionContext,
  Get,
  Injectable,
  Module,
  Patch,
  Post,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { AuthGuard, PassportModule, PassportStrategy } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import * as bcrypt from 'bcryptjs';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto, RegisterDto, UpdateProfileDto } from './dto/auth.dto';

export interface AuthUser {
  userId: string;
  email: string;
  name: string;
}

export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext) => {
  return ctx.switchToHttp().getRequest().user as AuthUser;
});

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'lume-dev-secret',
    });
  }
  async validate(payload: { sub: string; email: string; name: string }): Promise<AuthUser> {
    return { userId: payload.sub, email: payload.email, name: payload.name };
  }
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();
    const exists = await this.prisma.user.findUnique({ where: { email } });
    if (exists) throw new ConflictException('Já existe uma conta com este e-mail.');

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: {
        name: dto.name.trim(),
        email,
        passwordHash,
        goalMode: dto.goalMode ?? 'BUILD_HABITS',
        monthlyIncome: dto.monthlyIncome ?? 0,
      },
      select: this.safeSelect(),
    });

    return { accessToken: this.jwtService.sign({ sub: user.id, email: user.email, name: user.name }), user };
  }

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Credenciais inválidas.');
    }
    const { passwordHash: _, ...safe } = user;
    return { accessToken: this.jwtService.sign({ sub: user.id, email: user.email, name: user.name }), user: safe };
  }

  async getProfile(userId: string) {
    return this.prisma.user.findUnique({ where: { id: userId }, select: this.safeSelect() });
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    return this.prisma.user.update({ where: { id: userId }, data: dto, select: this.safeSelect() });
  }

  private safeSelect() {
    return {
      id: true,
      name: true,
      email: true,
      goalMode: true,
      riskProfile: true,
      monthlyIncome: true,
      essentialsBudgetPct: true,
      lifestyleBudgetPct: true,
      savingsBudgetPct: true,
      emergencyMonthsGoal: true,
      createdAt: true,
    };
  }
}

@ApiTags('Auth & Perfil Personalizável')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ApiOperation({ summary: 'Criar conta gratuita no Lume Finance AI' })
  register(@Body() dto: RegisterDto) { return this.authService.register(dto); }

  @Post('login')
  @ApiOperation({ summary: 'Login JWT' })
  login(@Body() dto: LoginDto) { return this.authService.login(dto); }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Perfil financeiro personalizado do usuário' })
  me(@CurrentUser() u: AuthUser) { return this.authService.getProfile(u.userId); }

  @Patch('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Personalizar objetivo (Sair do Vermelho / Hábitos / Investir), risco, renda e orçamento' })
  updateProfile(@CurrentUser() u: AuthUser, @Body() dto: UpdateProfileDto) {
    return this.authService.updateProfile(u.userId, dto);
  }
}

@Module({
  imports: [
    PassportModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'lume-dev-secret',
      signOptions: { expiresIn: process.env.JWT_EXPIRES_IN || '7d' },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
  exports: [AuthService],
})
export class AuthModule {}
