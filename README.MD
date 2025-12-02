# Gestor Pessoal Gamificado (Conceito C)

API REST em memória para gerenciamento de **usuários**, **listas de tarefas** e **tarefas**, com **gamificação**:
sempre que uma tarefa é concluída, a pontuação da tarefa é somada ao `totalPontos` do usuário.

Os testes das APIs são realizados **manualmente** via Insomnia/Postman, seguindo um roteiro definido.

---

## ✅ Requisitos atendidos

- API RESTful com CRUD simples, funcionando em **memória**:
  - Entidades: Usuário, Lista de Tarefas, Tarefa.
- Regra de **gamificação**:
  - Ao concluir uma tarefa, a pontuação da tarefa é somada ao `totalPontos` do usuário.
- Testes das APIs realizados via **cliente HTTP** (Insomnia):
  - criação, listagem, atualização e remoção de recursos;
  - verificação de status HTTP;
  - validação da regra de gamificação.
- Uso de **Git/GitHub** recomendado:
  - múltiplos commits;
  - repositório com README.

---

## 🔧 Tecnologias

- Node.js
- Express
- Nodemon (para desenvolvimento)

---

## ▶️ Como executar o projeto

1. Instalar dependências:

```bash
npm install
