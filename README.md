# Apex Terminal · Módulo de Reservas

Módulo de reservas de um terminal de aviação executiva: passageiros VIP, tripulações e prestadores de serviço reservam salas VIP, hangares, portões de embarque e serviços de solo em slots de 1 hora.

| Camada   | Stack                                                                      |
| -------- | -------------------------------------------------------------------------- |
| Backend  | NestJS 12 (ESM) · DDD · Prisma 7 + PostgreSQL 17 · Zod 4 · Vitest · Swagger |
| Frontend | Next.js 15 (App Router) · React 19 · Tailwind CSS 4 · Zod 4                 |

```
apex-terminal/
├── backend/             API NestJS
├── frontend/            App Next.js
└── docker-compose.yml   PostgreSQL
```

---

## Como rodar

**Pré-requisitos:** Node.js 20.19+, 22.12+ ou 24+ (exigência do Prisma 7; desenvolvido com o 24) e Docker.

### 1. Banco de dados

```bash
docker compose up -d
```

### 2. Backend (porta 3333)

```bash
cd backend
cp .env.example .env
npm install          # o postinstall roda `prisma generate`
npm run db:deploy    # aplica as migrations
npm run db:seed      # usuários, recursos, passageiros e reservas de exemplo
npm run start:dev
```

- API: http://localhost:3333
- Swagger: http://localhost:3333/docs (use o botão **Authorize** com o token de `POST /auth/login`)

### 3. Frontend (porta 3000)

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

App: http://localhost:3000

### Variáveis de ambiente

**Backend** (`backend/.env`, validadas com Zod na inicialização; a API não sobe se faltar alguma):

| Variável         | Exemplo                                                     | Descrição                         |
| ---------------- | ----------------------------------------------------------- | --------------------------------- |
| `DATABASE_URL`   | `postgresql://apex:apex@localhost:5432/apex?schema=public`  | Conexão com o PostgreSQL          |
| `JWT_SECRET`     | `change-me`                                                 | Segredo de assinatura do JWT      |
| `JWT_EXPIRES_IN` | `1h`                                                        | Validade do access token (padrão `1h`) |
| `PORT`           | `3333`                                                      | Porta da API (padrão `3333`)      |

**Frontend** (`frontend/.env.local`):

| Variável  | Exemplo                 | Descrição                                       |
| --------- | ----------------------- | ----------------------------------------------- |
| `API_URL` | `http://localhost:3333` | URL da API; usada só no servidor do Next.js     |

### Credenciais de teste

Todas com a senha **`apex@123`**:

| Role     | E-mail            | Pode                                                         |
| -------- | ----------------- | ------------------------------------------------------------ |
| `ADMIN`  | `admin@apex.dev`  | Listar, ver, criar, confirmar, fazer check-in e cancelar     |
| `AGENT`  | `agent@apex.dev`  | Listar, ver, criar, confirmar, fazer check-in e cancelar     |
| `VIEWER` | `viewer@apex.dev` | Somente leitura: listar e ver detalhes                       |

O seed também deixa prontos cenários para demonstrar as regras: uma reserva pendente no mesmo slot de outra já confirmada (confirmar dá conflito), uma reserva que começa em menos de 4 horas (cancelar é recusado), reservas concluídas e canceladas (imutáveis) e um recurso inativo.

---

## Testes

Com o PostgreSQL do `docker compose` rodando:

```bash
cd backend
npm test            # unitários (Vitest)
npm run test:e2e    # integração, contra o PostgreSQL real
npm run test:cov    # cobertura
```

- **Unitários:** entidades, value objects, os use cases de escrita e a listagem, o `RolesGuard` e o mapeamento de erros para HTTP, com repositórios em memória e um relógio falso. Cobrem os casos críticos: conflito de slot, cancelamento com menos de 4 horas, transição de estado inválida, role sem permissão e imutabilidade de reservas concluídas e canceladas. Os nomes descrevem o comportamento (ex.: `refuses a cancellation less than 4 hours before the scheduled time`).
- **Integração:** sobem a aplicação Nest inteira e fazem requisições HTTP reais, passando por guard, pipe de validação, controller, use case, repositório Prisma e banco. Cada arquivo cria um schema PostgreSQL próprio (`e2e_<uuid>`), aplica as migrations e o apaga no final, então não tocam nos dados do seed.
  - `create-reservation.e2e-spec.ts`: criação com sucesso e persistência, 400 com os campos inválidos, 422 para horário fora da hora cheia, 403 para VIEWER e 401 sem token.
  - `slot-race-condition.e2e-spec.ts`: duas confirmações simultâneas para o mesmo slot; exatamente uma passa (200) e a outra recebe 409.

---

## Arquitetura

```
backend/src/
├── core/                     Base sem framework: Either, Entity, UniqueEntityId,
│                             DomainError, DomainEvent + Mediator, Clock, Role
├── infra/                    Transversal: env, PrismaService, pipe de validação,
│                             filtro de exceções, mapeamento DomainError → HTTP
└── modules/
    ├── auth/                 Login, JWT, guards (mesma estrutura de camadas)
    └── reservations/
        ├── domain/reservation/
        │   ├── enterprise/
        │   │   ├── entities/        Reservation (raiz do agregado), Slot, Passenger
        │   │   ├── value-objects/   SlotTime, ReservationStatus, Actor, ReservationDetails
        │   │   ├── events/          ReservationConfirmed
        │   │   └── errors/          Erros lançados pelas entidades
        │   └── application/
        │       ├── use-cases/       Um arquivo por caso de uso
        │       │   └── errors/      Erros lançados só pelos use cases (*NotFound, SlotAlreadyBooked)
        │       └── repositories/    Contratos (abstract classes)
        ├── infra/
        │   ├── database/
        │   │   ├── repositories/    Implementações Prisma
        │   │   └── mappers/         Domínio ↔ Prisma (toDomain / toPrisma)
        │   └── events/              Handler do ReservationConfirmed
        ├── interfaces/http/
        │   ├── controllers/         Um controller por endpoint
        │   ├── presenters/          Formato da resposta HTTP
        │   └── schemas/             DTOs de entrada (Zod)
        └── reservations.module.ts   Liga o domínio aos adaptadores
```

- O domínio não importa Nest, Prisma nem nada de `infra`/`interfaces`. Os use cases são classes TypeScript puras; o módulo Nest os instancia com `useFactory`, então nenhum decorator do framework entra no domínio.
- **Desvio consciente da estrutura do enunciado:** o enunciado coloca os erros em `application/use-cases/errors`. Seis erros são lançados pelas próprias entidades (`InsufficientRole`, `InvalidStatusTransition`, `ReservationImmutable`, `CancellationWindowExpired`, `InvalidSlotTime`, `SlotUnavailable`). Deixá-los em `application` faria `enterprise` depender de `application`, invertendo a direção das dependências. Por isso eles ficam em `enterprise/errors`, e só os erros dos use cases ficam onde o enunciado indica.

### Endpoints

| Método   | Rota                        | Quem         | Descrição                                       |
| -------- | --------------------------- | ------------ | ----------------------------------------------- |
| `POST`   | `/auth/login`               | público      | Retorna o access token                          |
| `POST`   | `/reservations`             | AGENT, ADMIN | Cria (status inicial `PENDING`)                 |
| `GET`    | `/reservations`             | autenticado  | Lista com filtros `status`, `date`, `slotId` e paginação |
| `GET`    | `/reservations/:id`         | autenticado  | Detalhe com recurso e passageiro                |
| `PATCH`  | `/reservations/:id/confirm` | AGENT, ADMIN | `PENDING → CONFIRMED`, dispara `ReservationConfirmed` |
| `PATCH`  | `/reservations/:id/checkin` | AGENT, ADMIN | `CONFIRMED → CHECKED_IN`                        |
| `DELETE` | `/reservations/:id`         | AGENT, ADMIN | Cancela (soft: status `CANCELLED`)              |
| `GET`    | `/slots`, `/passengers`     | autenticado  | Dados para o formulário de criação              |

---

## Decisões técnicas

### Backend

- **Entidades ricas.** Toda mudança de status passa por um método de `Reservation` (`confirm`, `checkIn`, `cancel`, `complete`) que aplica as regras: imutabilidade, role, transição permitida e janela de 4 horas. Não existe setter de status. `SlotTime` só aceita horário cheio, em UTC e no futuro; `Slot.ensureBookable()` recusa recursos inativos.
- **Erros como valores (`Either`).** Entidades e use cases retornam `Left(erro)` ou `Right(valor)` em vez de lançar exceção, então os erros possíveis ficam no tipo de retorno. Cada erro de domínio é uma classe com um `code` estável (`SLOT_ALREADY_BOOKED`, `CANCELLATION_WINDOW_EXPIRED`...). A tradução para HTTP fica num único lugar (`domain-error.presenter.ts`).
- **Formato único de erro.** Toda resposta de erro tem o corpo `{ statusCode, code, message, errors? }`. Erros de validação vêm como `400 VALIDATION_ERROR`, com `errors: [{ field, message }]`. Um pipe estende o `StandardSchemaValidationPipe` do Nest para nomear os campos, e um filtro global padroniza 401/403/404 e esconde detalhes de erros inesperados (500).
- **Race condition no conflito de slot.** Um `SELECT` antes de confirmar não basta: duas confirmações simultâneas passariam pela checagem. A garantia está no banco, com um índice único parcial em `(slotId, scheduledAt) WHERE status IN ('CONFIRMED','CHECKED_IN')`, declarado no `schema.prisma`. A segunda escrita falha com `P2002`, e o repositório a traduz para `SlotAlreadyBookedError` (409). A checagem prévia continua, mas só para dar uma resposta rápida e clara no caso comum. O teste de integração dispara as duas confirmações em paralelo.
- **Domain event com Mediator.** `confirm()` registra o `ReservationConfirmed` na própria entidade. O use case só publica o evento depois de salvar, então um evento nunca sai de uma confirmação que falhou. O `Mediator` é TypeScript puro em `core`; o handler (que só loga) se registra nele em `infra/events`.
- **Sem classe base `AggregateRoot`.** `Reservation` é a raiz do agregado, mas é a única entidade que emite eventos, então a lista de eventos fica nela. Uma classe base só para isso seria abstração sem um segundo uso.
- **`Clock` injetado.** A regra das 4 horas e a validação de "horário no futuro" dependem do "agora". Com um `Clock` abstrato, os testes usam um relógio fixo e verificam o limite exato (por exemplo, cancelar exatamente 4h antes é aceito).
- **Slots de 1 hora.** A reserva acontece num horário cheio (`14:00`, `15:00`...). Assim, "mesmo slot" vira uma igualdade simples (`slotId` + `scheduledAt`), sem cálculo de sobreposição de intervalos.
- **Permissões.** Só AGENT e ADMIN criam, confirmam, fazem check-in e cancelam; VIEWER é somente leitura. A regra é verificada duas vezes: pelo `RolesGuard` (`@Roles`) e de novo no domínio. Um guard esquecido não abre brecha.
- **JWT.** `@nestjs/jwt` com guards próprios. O token carrega `sub` (userId) e `role`. O `JwtAuthGuard` é global, então todo endpoint é protegido por padrão e só o login usa `@Public()`.
- **Zod 4 em todas as entradas.** Body, query e params usam schemas Zod, que também geram a documentação do Swagger. Os DTOs ficam em `interfaces/http/schemas` e nunca chegam ao domínio: o controller converte para o input do use case.
- **Presenters separados dos mappers.** Mappers convertem domínio ↔ Prisma; presenters convertem domínio → JSON da API. Mudar o banco não muda a API, e vice-versa.

### Frontend

- **Sessão em cookie `httpOnly`.** O login é uma Server Action que chama a API e grava o JWT num cookie `httpOnly` com `sameSite=lax` (e `secure` em produção), que expira junto com o token. O JavaScript da página nunca lê o token, o que protege contra XSS. O middleware consegue ler o cookie para proteger as rotas, e toda chamada à API sai do servidor do Next com o header `Authorization`. Se a API responder 401 (token expirado), a sessão é encerrada.
- **Middleware.** Protege `/reservations/*` e redireciona para `/login?next=...`. Ele só confere a expiração do token, sem validar a assinatura, porque quem valida de verdade é a API em cada requisição.
- **Server vs Client Components.** Páginas, listagem, filtros, paginação e detalhe são Server Components: buscam dados no servidor e não mandam JS para o browser. Só são Client Components:
  - o formulário de login;
  - o formulário de criação (validação imediata e estado de envio);
  - as ações do detalhe (estado de envio e diálogo de confirmação);
  - o link ativo do menu;
  - o `error.tsx` (o Next exige que seja Client).
- **Filtros como `<form method="get">`.** O filtro vai para a URL e o Server Component renderiza de novo. Funciona sem JavaScript, e a URL filtrada pode ser compartilhada.
- **Paginação em vez de scroll infinito.** Numa operação de terminal, o usuário procura uma reserva específica, volta para a mesma página e compartilha links. A paginação por URL (`?page=2`) permite tudo isso, roda inteira no servidor e combina com o filtro por GET. O scroll infinito precisaria de estado no cliente e perderia a posição ao voltar do detalhe.
- **Validação com Zod 4 nos dois lados.** O mesmo schema valida o formulário no browser (resposta imediata) e de novo na Server Action, porque o servidor não confia no cliente. Os erros da API aparecem por campo (a partir de `errors[]`) ou no topo do formulário, com mensagens em português escolhidas pelo `code`.
- **Cache.**
  - `cache()` do React em `getSession` e `getReservation`: o layout, a página e o `generateMetadata` compartilham uma única leitura por requisição.
  - Reservas não entram no Data Cache, porque são autenticadas, mudam com frequência e são lidas logo depois de uma alteração.
  - Recursos e passageiros quase não mudam e são iguais para todos, então usam `force-cache` com `revalidate: 3600` e a tag `catalog` (dá para invalidar sob demanda com `revalidateTag('catalog')`).
  - Depois de criar, confirmar, fazer check-in ou cancelar, `revalidatePath` atualiza a lista e o detalhe.
- **Loading e erros.** `loading.tsx` mostra skeletons enquanto o servidor busca os dados. Uma falha de rede vira um erro tipado (`API_UNAVAILABLE`), sem quebrar a página. Erros transitórios (5xx/rede) vão para o `error.tsx`, que tem o botão "Tentar novamente". Erros 4xx aparecem no próprio formulário ou página, e id inexistente mostra a página 404.

### Horários: UTC no banco, horário de Brasília na tela

O banco e a API trabalham só em UTC. O frontend mostra e recebe horários no fuso de Brasília (`America/Sao_Paulo`) e converte para UTC no envio. O filtro por data manda `utcOffset=-03:00`, para que "dia 14" signifique o dia 14 em Brasília (de 03:00Z a 03:00Z), e não em UTC.

**Trade-off:** o offset `-03:00` é fixo. Isso vale porque o Brasil não tem horário de verão desde 2019, mas não serviria para um terminal em outro fuso.

---

## O que eu faria com mais tempo

- **Refresh token** com rotação, em vez de um único access token de 1 hora.
- **Outbox transacional** para os domain events: hoje o evento é publicado em memória depois de salvar. Se o processo cair nesse intervalo, o evento se perde.
- **Concluir reservas automaticamente.** `COMPLETED` existe no domínio (`complete()`), mas não tem endpoint; um job marcaria como concluídas as reservas com check-in cujo slot já terminou.
- **Fuso por terminal**, configurável e com suporte a horário de verão, no lugar do offset fixo.
- **Testes no frontend:** componentes com Testing Library e alguns fluxos E2E com Playwright.
- **CI** rodando lint, typecheck e testes (com PostgreSQL de serviço) a cada push.
- **Regras de domínio mais completas:** horário de funcionamento por recurso, capacidade de salas, reservas de mais de 1 hora.
- Rate limit no login e logs estruturados.
