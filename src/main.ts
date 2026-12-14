import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  app.enableCors({ origin: true, credentials: true });
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );

  const config = new DocumentBuilder()
    .setTitle('Lume Finance AI — Secretária Financeira Pessoal')
    .setDescription(
      'Assistente financeiro pessoal com IA 100% gratuito e personalizável (estilo Pierre): Chat IA, Planos de Ação (Sair do Vermelho, Hábitos, Investimentos), Comparador de Corretoras Taxa Zero, Sentinel Preditivo e Importação OFX/CSV.',
    )
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();

  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, config));
  const port = process.env.PORT || 3002;
  await app.listen(port);
  console.log(`✨ Lume Finance AI rodando em http://localhost:${port}`);
  console.log(`📚 Swagger em http://localhost:${port}/api/docs`);
}
bootstrap();
