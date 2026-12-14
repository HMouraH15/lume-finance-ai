import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { FinancialGoalMode, RiskProfile } from '@prisma/client';
import { IsEmail, IsEnum, IsInt, IsNumber, IsOptional, IsString, Max, Min, MinLength } from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'Hellen Moura' })
  @IsString()
  @MinLength(2)
  name!: string;

  @ApiProperty({ example: 'hellen@lume.dev' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'Senha123!' })
  @IsString()
  @MinLength(6)
  password!: string;

  @ApiPropertyOptional({ enum: FinancialGoalMode, default: FinancialGoalMode.BUILD_HABITS })
  @IsOptional()
  @IsEnum(FinancialGoalMode)
  goalMode?: FinancialGoalMode;

  @ApiPropertyOptional({ example: 5000 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  monthlyIncome?: number;
}

export class LoginDto {
  @ApiProperty()
  @IsEmail()
  email!: string;

  @ApiProperty()
  @IsString()
  @MinLength(6)
  password!: string;
}

export class UpdateProfileDto {
  @ApiPropertyOptional({ enum: FinancialGoalMode })
  @IsOptional()
  @IsEnum(FinancialGoalMode)
  goalMode?: FinancialGoalMode;

  @ApiPropertyOptional({ enum: RiskProfile })
  @IsOptional()
  @IsEnum(RiskProfile)
  riskProfile?: RiskProfile;

  @ApiPropertyOptional({ example: 6500 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  monthlyIncome?: number;

  @ApiPropertyOptional({ example: 50 })
  @IsOptional()
  @IsInt()
  @Min(10)
  @Max(80)
  essentialsBudgetPct?: number;

  @ApiPropertyOptional({ example: 30 })
  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(60)
  lifestyleBudgetPct?: number;

  @ApiPropertyOptional({ example: 20 })
  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(70)
  savingsBudgetPct?: number;

  @ApiPropertyOptional({ example: 6 })
  @IsOptional()
  @IsInt()
  @Min(3)
  @Max(12)
  emergencyMonthsGoal?: number;
}
