# ✨ Lume Finance AI — Secretária Financeira Pessoal com Multi-Agentes IA (100% Gratuito)

![Node.js](https://img.shields.io/badge/Node.js-20-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-10-E0234E?style=for-the-badge&logo=nestjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?style=for-the-badge&logo=prisma&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Multi--Stage-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![Swagger](https://img.shields.io/badge/Swagger-OpenAPI-85EA2D?style=for-the-badge&logo=swagger&logoColor=black)

Assistente financeira pessoal **100% gratuita e personalizável** inspirada no conceito conversacional do **Pierre**, construída em **Node.js + NestJS + TypeScript + Prisma + PostgreSQL** com arquitetura de **4 Agentes de IA especializados** para ajudar qualquer pessoa — seja para **sair do vermelho**, **criar hábitos financeiros**, **escolher corretoras taxa zero** ou **multiplicar patrimônio** com um **Plano de Ação real de 30/60/90 dias**!

---

## 🤖 Arquitetura dos 4 Agentes de IA (Plugável: Gemini Free / Offline R$ 0)

1. **💬 Secretária Conversacional (`POST /api/agents/chat`):** entende frases naturais (*"Gastei 48,90 no iFood"*, *"Recebi 5000 de salário"*) registrando e categorizando automaticamente, além de responder dúvidas sobre seus números reais.
2. **🕵️ Sentinel Preditivo (`GET /api/agents/alerts`):** detecta automaticamente **cobranças duplicadas**, **assinaturas recorrentes** pesando no orçamento anual e **risco de fechar o mês no vermelho**.
3. **🎯 Estrategista de Plano de Ação (`GET /api/agents/action-plan`):** gera passos concretos de **30/60/90 dias** adaptados ao objetivo do usuário (**Sair do Vermelho** com tática **Avalanche vs Bola de Neve**, **Hábitos & Reserva**, **Começar a Investir** ou **Multiplicar Patrimônio**).
4. **📈 Guia de Corretoras & Investimentos (`GET /api/agents/investments`):** comparador transparente de **5 corretoras taxa zero do Brasil** (Nubank, Inter, Rico, BTG, Íon Itaú), alocação educacional por perfil de risco + **Simulador de Juros Compostos**.

---

## 🚀 Rodar 100% Grátis em 1 Comando (Docker Compose)

```bash
docker compose up --build
```

- **App Mobile estilo Chat:** `http://localhost:3002`
- **Swagger OpenAPI:** `http://localhost:3002/api/docs`
- **Deploy Grátis Online:** inclui `render.yaml` configurado no plano **`free`** (compatível com PostgreSQL grátis da Render ou Neon.tech!).

---

Desenvolvido por **Hellen Moura** — [LinkedIn](https://www.linkedin.com/in/hellen-moura-dev) · [GitHub](https://github.com/HMouraH15)
