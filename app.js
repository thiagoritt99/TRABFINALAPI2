const express = require('express');
const jwt = require('jsonwebtoken');
const pool = require('./db'); // conexão PostgreSQL
const app = express();

app.use(express.json());

const SECRET = "seu-segredo-super-seguro";

// Mapeando ordem do status (igual ao original)
const statusOrder = {
  pendente: 1,
  andamento: 2,
  concluida: 3
};

/* -------------------------------------------------------
    🔐 MIDDLEWARE JWT
--------------------------------------------------------*/
function authMiddleware(req, res, next) {
  const authHeader = req.headers['authorization'];

  if (!authHeader)
    return res.status(401).json({ error: "Token não informado." });

  const [scheme, token] = authHeader.split(" ");

  if (scheme !== "Bearer")
    return res.status(401).json({ error: "Token mal formatado." });

  jwt.verify(token, SECRET, (err, decoded) => {
    if (err) return res.status(401).json({ error: "Token inválido." });

    req.userId = decoded.id; // ID do usuário autenticado
    next();
  });
}

/* -------------------------------------------------------
    👤 ROTAS DE USUÁRIOS
--------------------------------------------------------*/
app.post('/usuarios', async (req, res) => {
  const { nomeCompleto, email, senha } = req.body;

  if (!nomeCompleto || !email || !senha)
    return res.status(400).json({ error: 'nomeCompleto, email e senha são obrigatórios.' });

  try {
    const existe = await pool.query("SELECT id FROM usuarios WHERE email = $1", [email]);

    if (existe.rows.length > 0)
      return res.status(409).json({ error: 'E-mail já cadastrado.' });

    const novo = await pool.query(
      `INSERT INTO usuarios (nomeCompleto, email, senha, totalPontos)
       VALUES ($1, $2, $3, 0) RETURNING *`,
      [nomeCompleto, email, senha]
    );

    res.status(201).json(novo.rows[0]);
  } catch (e) {
    res.status(500).json(e);
  }
});

app.get('/usuarios', async (req, res) => {
  const result = await pool.query("SELECT * FROM usuarios ORDER BY id");
  res.json(result.rows);
});

app.get('/usuarios/:id', async (req, res) => {
  const result = await pool.query("SELECT * FROM usuarios WHERE id = $1", [req.params.id]);

  if (result.rows.length === 0)
    return res.status(404).json({ error: 'Usuário não encontrado.' });

  res.json(result.rows[0]);
});

app.put('/usuarios/:id', async (req, res) => {
  const { nomeCompleto, email, senha } = req.body;

  const usuario = await pool.query("SELECT * FROM usuarios WHERE id = $1", [req.params.id]);

  if (usuario.rows.length === 0)
    return res.status(404).json({ error: 'Usuário não encontrado.' });

  const atual = usuario.rows[0];

  if (email && email !== atual.email) {
    const emailExiste = await pool.query("SELECT id FROM usuarios WHERE email = $1", [email]);
    if (emailExiste.rows.length > 0)
      return res.status(409).json({ error: 'E-mail já está em uso.' });
  }

  const result = await pool.query(
    `UPDATE usuarios
     SET nomeCompleto = $1, email = $2, senha = $3
     WHERE id = $4
     RETURNING *`,
    [nomeCompleto || atual.nomecompleto, email || atual.email, senha || atual.senha, req.params.id]
  );

  res.json(result.rows[0]);
});

app.delete('/usuarios/:id', async (req, res) => {
  const result = await pool.query("SELECT * FROM usuarios WHERE id = $1", [req.params.id]);

  if (result.rows.length === 0)
    return res.status(404).json({ error: 'Usuário não encontrado.' });

  await pool.query("DELETE FROM usuarios WHERE id = $1", [req.params.id]);
  res.status(204).send();
});

/* -------------------------------------------------------
    🔐 LOGIN (gera JWT)
--------------------------------------------------------*/
app.post('/login', async (req, res) => {
  const { email, senha } = req.body;

  const user = await pool.query(
    "SELECT * FROM usuarios WHERE email = $1 AND senha = $2",
    [email, senha]
  );

  if (user.rows.length === 0)
    return res.status(401).json({ error: "Credenciais inválidas." });

  const token = jwt.sign({ id: user.rows[0].id }, SECRET, { expiresIn: "1h" });

  res.json({ message: "Login realizado", token });
});

/* -------------------------------------------------------
    📋 LISTAS DE TAREFAS
--------------------------------------------------------*/
app.post('/listas', authMiddleware, async (req, res) => {
  const { nome } = req.body;

  if (!nome) return res.status(400).json({ error: 'nome é obrigatório.' });

  const nova = await pool.query(
    "INSERT INTO listas (nome, usuarioId) VALUES ($1, $2) RETURNING *",
    [nome, req.userId]
  );

  res.status(201).json(nova.rows[0]);
});

app.get('/listas', authMiddleware, async (req, res) => {
  const listas = await pool.query(
    "SELECT * FROM listas WHERE usuarioId = $1",
    [req.userId]
  );

  for (let lista of listas.rows) {
    const tarefas = await pool.query(
      "SELECT * FROM tarefas WHERE listaId = $1 ORDER BY status",
      [lista.id]
    );
    lista.tarefas = tarefas.rows;
  }

  res.json(listas.rows);
});

app.get('/listas/:id', authMiddleware, async (req, res) => {
  const lista = await pool.query(
    "SELECT * FROM listas WHERE id = $1 AND usuarioId = $2",
    [req.params.id, req.userId]
  );

  if (lista.rows.length === 0)
    return res.status(404).json({ error: 'Lista não encontrada.' });

  const tarefas = await pool.query(
    "SELECT * FROM tarefas WHERE listaId = $1 ORDER BY status",
    [req.params.id]
  );

  res.json({ ...lista.rows[0], tarefas: tarefas.rows });
});

app.put('/listas/:id', authMiddleware, async (req, res) => {
  const { nome } = req.body;

  if (!nome) return res.status(400).json({ error: 'nome é obrigatório.' });

  const existe = await pool.query(
    "SELECT * FROM listas WHERE id = $1 AND usuarioId = $2",
    [req.params.id, req.userId]
  );

  if (existe.rows.length === 0)
    return res.status(404).json({ error: 'Lista não encontrada.' });

  const updated = await pool.query(
    "UPDATE listas SET nome = $1 WHERE id = $2 RETURNING *",
    [nome, req.params.id]
  );

  res.json(updated.rows[0]);
});

app.delete('/listas/:id', authMiddleware, async (req, res) => {
  const existe = await pool.query(
    "SELECT * FROM listas WHERE id = $1 AND usuarioId = $2",
    [req.params.id, req.userId]
  );

  if (existe.rows.length === 0)
    return res.status(404).json({ error: 'Lista não encontrada.' });

  await pool.query("DELETE FROM listas WHERE id = $1", [req.params.id]);

  res.status(204).send();
});

/* -------------------------------------------------------
    ✅ TAREFAS
--------------------------------------------------------*/
app.post('/tarefas', authMiddleware, async (req, res) => {
  const { titulo, descricao, listaId, pontuacao, status } = req.body;

  if (!titulo || !listaId || pontuacao == null)
    return res.status(400).json({ error: 'titulo, listaId e pontuacao são obrigatórios.' });

  const lista = await pool.query(
    "SELECT * FROM listas WHERE id = $1 AND usuarioId = $2",
    [listaId, req.userId]
  );

  if (lista.rows.length === 0)
    return res.status(400).json({ error: 'Lista inválida para este usuário.' });

  const nova = await pool.query(
    `INSERT INTO tarefas (titulo, descricao, listaId, pontuacao, status)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [titulo, descricao || '', listaId, pontuacao, status || 'pendente']
  );

  if (nova.rows[0].status === 'concluida') {
    await pool.query(
      "UPDATE usuarios SET totalPontos = totalPontos + $1 WHERE id = $2",
      [pontuacao, req.userId]
    );
  }

  res.status(201).json(nova.rows[0]);
});

app.get('/tarefas', authMiddleware, async (req, res) => {
  const listas = await pool.query(
    "SELECT id FROM listas WHERE usuarioId = $1",
    [req.userId]
  );

  const ids = listas.rows.map(l => l.id);

  if (ids.length === 0) return res.json([]);

  const tarefas = await pool.query(
    `SELECT * FROM tarefas WHERE listaId = ANY($1) ORDER BY status`,
    [ids]
  );

  res.json(tarefas.rows);
});

app.put('/tarefas/:id', authMiddleware, async (req, res) => {
  const { titulo, descricao, pontuacao, status } = req.body;

  const tarefa = await pool.query("SELECT * FROM tarefas WHERE id = $1", [req.params.id]);

  if (tarefa.rows.length === 0)
    return res.status(404).json({ error: 'Tarefa não encontrada.' });

  const lista = await pool.query(
    "SELECT * FROM listas WHERE id = $1 AND usuarioId = $2",
    [tarefa.rows[0].listaid, req.userId]
  );

  if (lista.rows.length === 0)
    return res.status(403).json({ error: 'Você não pode alterar esta tarefa.' });

  const antiga = tarefa.rows[0];

  if (status === 'concluida' && antiga.status !== 'concluida') {
    await pool.query(
      "UPDATE usuarios SET totalPontos = totalPontos + $1 WHERE id = $2",
      [antiga.pontuacao, req.userId]
    );
  }

  const atualizada = await pool.query(
    `UPDATE tarefas SET titulo = $1, descricao = $2, pontuacao = $3, status = $4
     WHERE id = $5 RETURNING *`,
    [
      titulo || antiga.titulo,
      descricao || antiga.descricao,
      pontuacao ?? antiga.pontuacao,
      status || antiga.status,
      req.params.id
    ]
  );

  res.json(atualizada.rows[0]);
});

app.patch('/tarefas/:id/status', authMiddleware, async (req, res) => {
  const { status } = req.body;

  if (!status || !['pendente', 'andamento', 'concluida'].includes(status))
    return res.status(400).json({ error: 'status inválido.' });

  const tarefa = await pool.query("SELECT * FROM tarefas WHERE id = $1", [req.params.id]);

  if (tarefa.rows.length === 0)
    return res.status(404).json({ error: 'Tarefa não encontrada.' });

  const lista = await pool.query(
    "SELECT * FROM listas WHERE id = $1 AND usuarioId = $2",
    [tarefa.rows[0].listaid, req.userId]
  );

  if (lista.rows.length === 0)
    return res.status(403).json({ error: 'Você não pode alterar esta tarefa.' });

  if (status === 'concluida' && tarefa.rows[0].status !== 'concluida') {
    await pool.query(
      "UPDATE usuarios SET totalPontos = totalPontos + $1 WHERE id = $2",
      [tarefa.rows[0].pontuacao, req.userId]
    );
  }

  const atualizada = await pool.query(
    "UPDATE tarefas SET status = $1 WHERE id = $2 RETURNING *",
    [status, req.params.id]
  );

  res.json(atualizada.rows[0]);
});

app.delete('/tarefas/:id', authMiddleware, async (req, res) => {
  const tarefa = await pool.query("SELECT * FROM tarefas WHERE id = $1", [req.params.id]);

  if (tarefa.rows.length === 0)
    return res.status(404).json({ error: 'Tarefa não encontrada.' });

  const lista = await pool.query(
    "SELECT * FROM listas WHERE id = $1 AND usuarioId = $2",
    [tarefa.rows[0].listaid, req.userId]
  );

  if (lista.rows.length === 0)
    return res.status(403).json({ error: 'Você não pode apagar esta tarefa.' });

  await pool.query("DELETE FROM tarefas WHERE id = $1", [req.params.id]);

  res.status(204).send();
});

module.exports = app;
