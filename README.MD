# 📌 Sistema de Gerenciamento Pessoal com Gamificação  
**API RESTful desenvolvida por Thiago Ritt**

Este projeto implementa um sistema completo de gerenciamento pessoal com foco em listas de tarefas e gamificação.  
A cada tarefa concluída, o usuário acumula pontos, permitindo acompanhar sua evolução e produtividade.

Toda a API utiliza **autenticação JWT**, e todos os dados são persistidos em um **banco de dados PostgreSQL**, garantindo segurança, estrutura e escalabilidade.

---

## 🚀 Tecnologias Utilizadas

- **Node.js**
- **Express**
- **PostgreSQL (PgAdmin4)**
- **JWT (jsonwebtoken)**
- **pg (node-postgres)**
- **Insomnia** — testes das rotas

---

## 🌐 Arquitetura da API

A API é dividida em:

- **Usuários**
- **Listas de Tarefas**
- **Tarefas**
- **Autenticação**
- **Regra de Gamificação**

Todo o sistema está integrado ao PostgreSQL, com tabelas relacionadas e lógica de negócio dentro das rotas.

---

# 🗄️ Banco de Dados (PostgreSQL)

Banco criado: **missoes**

---

## 🔹 Tabela `usuarios`

| Campo        | Tipo    | Descrição |
|--------------|---------|-----------|
| id           | serial  | PK |
| nomeCompleto | text    | Nome do usuário |
| email        | text    | Único, usado no login |
| senha        | text    | Senha em texto simples (exigência do trabalho) |
| totalPontos  | int     | Pontos acumulados |

---

## 🔹 Tabela `listas`

| Campo     | Tipo   | Descrição |
|-----------|--------|-----------|
| id        | serial | PK |
| nome      | text   | Nome da lista |
| usuarioId | int    | FK → usuarios |

---

## 🔹 Tabela `tarefas`

| Campo     | Tipo     | Descrição |
|-----------|----------|-----------|
| id        | serial   | PK |
| titulo    | text     | Título da tarefa |
| descricao | text     | Texto opcional |
| listaId   | int      | FK → listas |
| pontuacao | int      | Quantos pontos ela vale |
| status    | varchar  | pendente, andamento ou concluida |

---

# 🔐 Autenticação com JWT

A API usa **login + JWT**.

Após o login, o usuário recebe um token e deve enviá-lo em todas as requisições protegidas:



Authorization: Bearer SEU_TOKEN_AQUI


Sem token → 401  
Token inválido → 401  
Tentativa de acessar dados de outro usuário → 403

---

# 🎮 Regra de Gamificação

### ✔ Quando o usuário conclui uma tarefa:

- O status passa para **concluida**
- **A pontuação da tarefa é somada automaticamente ao totalPontos do usuário**

Exemplo de lógica:

```js
if (status === 'concluida' && antiga.status !== 'concluida') {
  await pool.query(
    "UPDATE usuarios SET totalPontos = totalPontos + $1 WHERE id = $2",
    [antiga.pontuacao, req.userId]
  );
}

📡 Rotas Principais
👤 Usuários
Método	Rota	Descrição
POST	/usuarios	Criar usuário
GET	/usuarios/:id	Ver usuário
POST	/login	Login (gera JWT)
🗂️ Listas (JWT obrigatório)
Método	Rota	Descrição
POST	/listas	Criar lista
GET	/listas	Listar listas do usuário
PUT	/listas/:id	Editar lista
DELETE	/listas/:id	Remover lista
📝 Tarefas (JWT obrigatório)
Método	Rota	Descrição
POST	/tarefas	Criar tarefa
GET	/tarefas	Listar tarefas do usuário
PUT	/tarefas/:id	Editar tarefa
PATCH	/tarefas/:id/status	Alterar status
DELETE	/tarefas/:id	Excluir tarefa
🧪 Testes no Insomnia

O projeto inclui um arquivo pronto para importação:

insomnia_thiago_api.json

Com testes na ordem correta:

Criar Thiago

Criar usuário teste

Login do Thiago

Criar lista

Criar tarefa

Listar tarefas

Concluir tarefa (somar pontos)

Verificar pontos no PGAdmin

Testar permissão negada (403)

Deletar tarefa

Listar tarefas novamente

👉 Todos esses testes atualizam de verdade o banco PostgreSQL.

▶️ Como rodar o projeto
1. Instalar dependências
npm install

2. Configure seu db.js
user: 'postgres',
password: 'apitrab1',
database: 'missoes'

3. Rodar servidor
node server.js

✔ Autor

Thiago A. Ritt

🏆 Observações finais

Este projeto atende totalmente os requisitos:

CRUD simples

CRUD com relacionamento

Autenticação JWT

Regras de negócio (gamificação)

Persistência em PostgreSQL

Testes completos no Insomnia

Apresentação do banco ao vivo