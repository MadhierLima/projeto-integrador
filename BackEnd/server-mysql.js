require('dotenv').config();

const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const conexao = require('./conexao');

const app = express();
const PORT = process.env.PORT || 3000;

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
    throw new Error('A variável JWT_SECRET não foi configurada.');
}

app.use(cors());
app.use(express.json());

function formatarData(data) {
    if (!data) return null;

    const dataTexto = data instanceof Date
        ? data.toISOString().slice(0, 19).replace('T', ' ')
        : String(data);

    const [dataParte, horaParte] = dataTexto.split(' ');
    const [ano, mes, dia] = dataParte.split('-');
    const [hora, minuto] = horaParte.split(':');

    return `${dia}/${mes}/${ano} ${hora}:${minuto}`;
}

app.get('/', (req, res) => {
    res.json({ mensagem: 'API conectada ao MySQL!' });
});


async function autenticar(req, res, next) {
    const cabecalho = req.headers.authorization;

    if (!cabecalho || !cabecalho.startsWith('Bearer ')) {
        return res.status(401).json({
            mensagem: 'Token não informado.'
        });
    }

    const token = cabecalho.split(' ')[1];

    let dadosToken;

    try {
        dadosToken = jwt.verify(token, JWT_SECRET);
    } catch (erro) {
        return res.status(401).json({
            mensagem: 'Token inválido ou expirado.'
        });
    }

    try {
        const [usuarios] = await conexao.query(
            `SELECT id_usuario, nome, email, tipo_usuario, ativo
             FROM usuarios
             WHERE id_usuario = ?`,
            [dadosToken.id]
        );

        if (usuarios.length === 0 || !usuarios[0].ativo) {
            return res.status(401).json({
                mensagem: 'Usuário não encontrado ou inativo.'
            });
        }

        const usuario = usuarios[0];

        req.usuario = {
            id: usuario.id_usuario,
            nome: usuario.nome,
            email: usuario.email,
            perfil: usuario.tipo_usuario
        };

        next();

    } catch (erro) {
        console.error('Erro ao autenticar usuário:', erro);

        return res.status(500).json({
            mensagem: 'Erro interno ao autenticar usuário.'
        });
    }
}

function exigirPerfil(...perfisPermitidos) {
    return (req, res, next) => {
        if (!perfisPermitidos.includes(req.usuario.perfil)) {
            return res.status(403).json({
                mensagem: 'Você não tem permissão para realizar esta ação.'
            });
        }

        next();
    };
}



app.post('/api/login', async (req, res) => {
    try {
        const { login, senha } = req.body;

        if (!login || !senha) {
            return res.status(400).json({
                mensagem: 'Informe o login e a senha.'
            });
        }

        const identificador = login.trim();

        // Primeiro, procura pelo login ou e-mail
        let [usuarios] = await conexao.query(
            `SELECT id_usuario, nome, email, login, senha, tipo_usuario, ativo
             FROM usuarios
             WHERE login = ? OR email = ?`,
            [identificador, identificador]
        );

        // Se não encontrar, procura pelo nome cadastrado
        if (usuarios.length === 0) {
            [usuarios] = await conexao.query(
                `SELECT id_usuario, nome, email, login, senha, tipo_usuario, ativo
                 FROM usuarios
                 WHERE nome = ?`,
                [identificador]
            );
        }

        // Evita escolher uma conta errada quando existem nomes iguais
        if (usuarios.length > 1) {
            return res.status(400).json({
                mensagem: 'Existem usuários com esse nome. Utilize seu e-mail para entrar.'
            });
        }

        if (usuarios.length === 0) {
            return res.status(401).json({
                mensagem: 'Login ou senha incorretos.'
            });
        }

        const usuario = usuarios[0];

        if (!usuario.ativo) {
            return res.status(401).json({
                mensagem: 'Usuário inativo.'
            });
        }

        const senhaCorreta = await bcrypt.compare(senha, usuario.senha);

        if (!senhaCorreta) {
            return res.status(401).json({
                mensagem: 'Login ou senha incorretos.'
            });
        }

        const token = jwt.sign(
            {
                id: usuario.id_usuario,
                perfil: usuario.tipo_usuario,
                nome: usuario.nome
            },
            JWT_SECRET,
            { expiresIn: '8h' }
        );

        return res.json({
            token,
            perfil: usuario.tipo_usuario,
            nome: usuario.nome
        });

    } catch (erro) {
        console.error('Erro no login:', erro);

        return res.status(500).json({
            mensagem: 'Erro interno ao realizar login.'
        });
    }
});



app.post('/api/chamados', autenticar, exigirPerfil('funcionario'), async (req, res) => {
    let conexaoTransacao;

    try {
        const { titulo, categoria, prioridade, descricao } = req.body;

        if (typeof titulo !== 'string' || titulo.trim().length < 5) {
            return res.status(400).json({
                mensagem: 'O título deve ter pelo menos 5 caracteres.'
            });
        }

        if (typeof descricao !== 'string' || descricao.trim().length < 10) {
            return res.status(400).json({
                mensagem: 'A descrição deve ter pelo menos 10 caracteres.'
            });
        }

        const categoriasPermitidas = ['hardware', 'software', 'rede', 'outros'];
        const prioridadesPermitidas = ['baixa', 'media', 'alta'];

        if (!categoriasPermitidas.includes(categoria)) {
            return res.status(400).json({
                mensagem: 'Categoria inválida.'
            });
        }

        if (!prioridadesPermitidas.includes(prioridade)) {
            return res.status(400).json({
                mensagem: 'Prioridade inválida.'
            });
        }

        conexaoTransacao = await conexao.getConnection();

        await conexaoTransacao.beginTransaction();

        const [categorias] = await conexaoTransacao.query(
            'SELECT id_categoria FROM categorias WHERE codigo = ?',
            [categoria]
        );

        const [status] = await conexaoTransacao.query(
            'SELECT id_status FROM status_chamado WHERE codigo = ?',
            ['aberto']
        );

        if (categorias.length === 0 || status.length === 0) {
            await conexaoTransacao.rollback();

            return res.status(500).json({
                mensagem: 'Dados de referência não encontrados.'
            });
        }

        const [resultado] = await conexaoTransacao.query(
            `INSERT INTO chamados
            (titulo, descricao, prioridade, id_usuario, id_categoria, id_status)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [
                titulo.trim(),
                descricao.trim(),
                prioridade,
                req.usuario.id,
                categorias[0].id_categoria,
                status[0].id_status
            ]
        );

        await conexaoTransacao.query(
            `INSERT INTO historico
            (id_chamado, id_usuario, observacao)
            VALUES (?, ?, ?)`,
            [
                resultado.insertId,
                req.usuario.id,
                `Chamado aberto por ${req.usuario.nome}.`
            ]
        );

        await conexaoTransacao.commit();

        return res.status(201).json({
            mensagem: 'Chamado criado com sucesso!',
            id: resultado.insertId
        });

    } catch (erro) {
        if (conexaoTransacao) {
            await conexaoTransacao.rollback();
        }

        console.error('Erro ao criar chamado:', erro);

        return res.status(500).json({
            mensagem: 'Erro interno ao criar chamado.'
        });

    } finally {
        if (conexaoTransacao) {
            conexaoTransacao.release();
        }
    }
});

app.get('/api/chamados', autenticar, async (req, res) => {
    try {
        let sql = `
            SELECT
                c.id_chamado AS id,
                c.titulo,
                u.nome AS solicitante,
                cat.codigo AS categoria,
                c.prioridade,
                st.codigo AS status
            FROM chamados c
            INNER JOIN usuarios u ON c.id_usuario = u.id_usuario
            INNER JOIN categorias cat ON c.id_categoria = cat.id_categoria
            INNER JOIN status_chamado st ON c.id_status = st.id_status
        `;

        const parametros = [];

        if (req.usuario.perfil === 'funcionario') {
            sql += ' WHERE c.id_usuario = ?';
            parametros.push(req.usuario.id);
        }

        sql += ' ORDER BY c.id_chamado DESC';

        const [chamados] = await conexao.query(sql, parametros);

        return res.json(chamados);

    } catch (erro) {
        console.error('Erro ao listar chamados:', erro);

        return res.status(500).json({
            mensagem: 'Erro interno ao listar chamados.'
        });
    }
});



app.get('/api/chamados/:id', autenticar, async (req, res) => {
    try {
        const id = req.params.id;

        const [chamados] = await conexao.query(
            `SELECT
                c.id_chamado AS id,
                c.titulo,
                c.descricao,
                cat.codigo AS categoria,
                c.prioridade,
                st.codigo AS status,
                c.id_usuario AS solicitante_id,
                solicitante.nome AS solicitante,
                c.data_abertura AS data,
                c.id_tecnico AS tecnico_id,
                tecnico.nome AS tecnico
            FROM chamados c
            INNER JOIN usuarios solicitante
                ON c.id_usuario = solicitante.id_usuario
            INNER JOIN categorias cat
                ON c.id_categoria = cat.id_categoria
            INNER JOIN status_chamado st
                ON c.id_status = st.id_status
            LEFT JOIN usuarios tecnico
                ON c.id_tecnico = tecnico.id_usuario
            WHERE c.id_chamado = ?`,
            [id]
        );

        if (chamados.length === 0) {
            return res.status(404).json({
                mensagem: 'Chamado não encontrado.'
            });
        }

        const chamado = chamados[0];

        console.log('Data recebida do banco:', chamado.data);
        console.log('Data formatada:', formatarData(chamado.data));
        if (
            req.usuario.perfil === 'funcionario' &&
            chamado.solicitante_id !== req.usuario.id
        ) {
            return res.status(403).json({
                mensagem: 'Você não tem permissão para visualizar este chamado.'
            });
        }

        const [historico] = await conexao.query(
            `SELECT
                data_alteracao AS data,
                observacao AS texto
            FROM historico
            WHERE id_chamado = ?
            ORDER BY id_historico ASC`,
            [id]
        );

        return res.json({
            id: chamado.id,
            titulo: chamado.titulo,
            categoria: chamado.categoria,
            prioridade: chamado.prioridade,
            status: chamado.status,
            solicitante: chamado.solicitante,
            data: formatarData(chamado.data),
            tecnico: chamado.tecnico,
            descricao: chamado.descricao,
            historico: historico.map(item => ({
                data: formatarData(item.data),
                texto: item.texto
            }))
        });

    } catch (erro) {
        console.error('Erro ao consultar chamado:', erro);

        return res.status(500).json({
            mensagem: 'Erro interno ao consultar chamado.'
        });
    }
});


app.get('/api/resumo', autenticar, exigirPerfil('administrador'), async (req, res) => {
    try {
        const [total] = await conexao.query(
            'SELECT COUNT(*) AS total FROM chamados'
        );

        const [porStatus] = await conexao.query(
            `SELECT st.codigo, COUNT(c.id_chamado) AS quantidade
             FROM status_chamado st
             LEFT JOIN chamados c ON c.id_status = st.id_status
             GROUP BY st.codigo`
        );

        const [porCategoria] = await conexao.query(
            `SELECT cat.codigo, COUNT(c.id_chamado) AS quantidade
             FROM categorias cat
             LEFT JOIN chamados c ON c.id_categoria = cat.id_categoria
             GROUP BY cat.codigo`
        );

        const [porPrioridade] = await conexao.query(
            `SELECT prioridade, COUNT(*) AS quantidade
             FROM chamados
             GROUP BY prioridade`
        );

        const montarResumo = (dados, campo) => {
            const resumo = {};

            dados.forEach(item => {
                resumo[item[campo]] = Number(item.quantidade);
            });

            return resumo;
        };

        return res.json({
            total: Number(total[0].total),

            porStatus: {
                aberto: 0,
                analise: 0,
                atendimento: 0,
                encerrado: 0,
                ...montarResumo(porStatus, 'codigo')
            },

            porCategoria: {
                hardware: 0,
                software: 0,
                rede: 0,
                outros: 0,
                ...montarResumo(porCategoria, 'codigo')
            },

            porPrioridade: {
                baixa: 0,
                media: 0,
                alta: 0,
                ...montarResumo(porPrioridade, 'prioridade')
            }
        });

    } catch (erro) {
        console.error('Erro ao gerar resumo:', erro);

        return res.status(500).json({
            mensagem: 'Erro interno ao gerar resumo.'
        });
    }
});

app.post('/api/chamados/:id/assumir', autenticar, exigirPerfil('tecnico'), async (req, res) => {
    let conexaoTransacao;
    let transacaoIniciada = false;

    try {
        conexaoTransacao = await conexao.getConnection();

        await conexaoTransacao.beginTransaction();
        transacaoIniciada = true;

        const [chamados] = await conexaoTransacao.query(
            `SELECT
                c.id_chamado,
                c.id_tecnico,
                st.codigo AS status
             FROM chamados c
             INNER JOIN status_chamado st
                ON c.id_status = st.id_status
             WHERE c.id_chamado = ?
             FOR UPDATE`,
            [req.params.id]
        );

        if (chamados.length === 0) {
            await conexaoTransacao.rollback();
            transacaoIniciada = false;

            return res.status(404).json({
                mensagem: 'Chamado não encontrado.'
            });
        }

        const chamado = chamados[0];

        if (chamado.status === 'encerrado') {
            await conexaoTransacao.rollback();
            transacaoIniciada = false;

            return res.status(400).json({
                mensagem: 'Não é possível assumir um chamado encerrado.'
            });
        }

        if (chamado.id_tecnico !== null) {
            await conexaoTransacao.rollback();
            transacaoIniciada = false;

            return res.status(400).json({
                mensagem: 'Este chamado já possui um técnico responsável.'
            });
        }

        const [statusAnalise] = await conexaoTransacao.query(
            `SELECT id_status
             FROM status_chamado
             WHERE codigo = ?`,
            ['analise']
        );

        if (statusAnalise.length === 0 && chamado.status === 'aberto') {
            await conexaoTransacao.rollback();
            transacaoIniciada = false;

            return res.status(500).json({
                mensagem: 'Status de análise não encontrado.'
            });
        }

        await conexaoTransacao.query(
            `UPDATE chamados
             SET id_tecnico = ?
             WHERE id_chamado = ?`,
            [req.usuario.id, req.params.id]
        );

        if (chamado.status === 'aberto') {
            await conexaoTransacao.query(
                `UPDATE chamados
                 SET id_status = ?
                 WHERE id_chamado = ?`,
                [statusAnalise[0].id_status, req.params.id]
            );
        }

        await conexaoTransacao.query(
            `INSERT INTO historico
             (id_chamado, id_usuario, observacao)
             VALUES (?, ?, ?)`,
            [
                req.params.id,
                req.usuario.id,
                `Chamado assumido por ${req.usuario.nome}.`
            ]
        );

        await conexaoTransacao.commit();
        transacaoIniciada = false;

        const [chamadosAtualizados] = await conexaoTransacao.query(
            `SELECT
                c.id_chamado AS id,
                c.titulo,
                c.descricao,
                cat.codigo AS categoria,
                c.prioridade,
                st.codigo AS status,
                c.id_usuario AS solicitante_id,
                solicitante.nome AS solicitante,
                c.data_abertura AS data,
                c.id_tecnico AS tecnico_id,
                tecnico.nome AS tecnico
            FROM chamados c
            INNER JOIN usuarios solicitante
                ON c.id_usuario = solicitante.id_usuario
            INNER JOIN categorias cat
                ON c.id_categoria = cat.id_categoria
            INNER JOIN status_chamado st
                ON c.id_status = st.id_status
            LEFT JOIN usuarios tecnico
                ON c.id_tecnico = tecnico.id_usuario
            WHERE c.id_chamado = ?`,
            [req.params.id]
        );

        const chamadoAtualizado = chamadosAtualizados[0];

        const [historicoAtualizado] = await conexaoTransacao.query(
            `SELECT
                data_alteracao AS data,
                observacao AS texto
            FROM historico
            WHERE id_chamado = ?
            ORDER BY id_historico ASC`,
            [req.params.id]
        );

        return res.json({
            id: chamadoAtualizado.id,
            titulo: chamadoAtualizado.titulo,
            categoria: chamadoAtualizado.categoria,
            prioridade: chamadoAtualizado.prioridade,
            status: chamadoAtualizado.status,
            solicitante: chamadoAtualizado.solicitante,
            data: formatarData(chamadoAtualizado.data),
            tecnico: chamadoAtualizado.tecnico,
            descricao: chamadoAtualizado.descricao,
            historico: historicoAtualizado.map(item => ({
                data: formatarData(item.data),
                texto: item.texto
            }))
        });

    } catch (erro) {
        if (transacaoIniciada) {
            try {
                await conexaoTransacao.rollback();
            } catch (erroRollback) {
                console.error('Erro ao cancelar transação:', erroRollback);
            }
        }

        console.error('Erro ao assumir chamado:', erro);

        return res.status(500).json({
            mensagem: 'Erro interno ao assumir chamado.'
        });

    } finally {
        if (conexaoTransacao) {
            conexaoTransacao.release();
        }
    }
});

app.patch('/api/chamados/:id/status', autenticar, exigirPerfil('tecnico'), async (req, res) => {
    let conexaoTransacao;
    let transacaoIniciada = false;

    try {
        const { status } = req.body;

        const statusPermitidos = [
            'aberto',
            'analise',
            'atendimento',
            'encerrado'
        ];

        if (!statusPermitidos.includes(status)) {
            return res.status(400).json({
                mensagem: 'Status inválido.'
            });
        }

        conexaoTransacao = await conexao.getConnection();

        await conexaoTransacao.beginTransaction();
        transacaoIniciada = true;

        const [chamados] = await conexaoTransacao.query(
            `SELECT
                c.id_chamado,
                c.id_tecnico,
                st.codigo AS status
             FROM chamados c
             INNER JOIN status_chamado st
                ON c.id_status = st.id_status
             WHERE c.id_chamado = ?
             FOR UPDATE`,
            [req.params.id]
        );

        if (chamados.length === 0) {
            await conexaoTransacao.rollback();
            transacaoIniciada = false;

            return res.status(404).json({
                mensagem: 'Chamado não encontrado.'
            });
        }

        const chamado = chamados[0];

        if (Number(chamado.id_tecnico) !== Number(req.usuario.id)) {
            await conexaoTransacao.rollback();
            transacaoIniciada = false;

            return res.status(403).json({
                mensagem: 'Você não é o responsável por este chamado.'
            });
        }

        if (chamado.status === 'encerrado') {
            await conexaoTransacao.rollback();
            transacaoIniciada = false;

            return res.status(400).json({
                mensagem: 'Este chamado já foi encerrado.'
            });
        }

        const [novoStatus] = await conexaoTransacao.query(
            `SELECT id_status
             FROM status_chamado
             WHERE codigo = ?`,
            [status]
        );

        if (novoStatus.length === 0) {
            await conexaoTransacao.rollback();
            transacaoIniciada = false;

            return res.status(400).json({
                mensagem: 'Status não encontrado no banco de dados.'
            });
        }

        await conexaoTransacao.query(
            `UPDATE chamados
             SET id_status = ?
             WHERE id_chamado = ?`,
            [novoStatus[0].id_status, req.params.id]
        );

        const nomesStatus = {
            aberto: 'Aberto',
            analise: 'Em análise',
            atendimento: 'Em atendimento',
            encerrado: 'Resolvido'
        };

        await conexaoTransacao.query(
            `INSERT INTO historico
             (id_chamado, id_usuario, observacao)
             VALUES (?, ?, ?)`,
            [
                req.params.id,
                req.usuario.id,
                `Status alterado para: ${nomesStatus[status]}.`
            ]
        );

        await conexaoTransacao.commit();
        transacaoIniciada = false;

        const [chamadosAtualizados] = await conexaoTransacao.query(
            `SELECT
                c.id_chamado AS id,
                c.titulo,
                c.descricao,
                cat.codigo AS categoria,
                c.prioridade,
                st.codigo AS status,
                c.id_usuario AS solicitante_id,
                solicitante.nome AS solicitante,
                c.data_abertura AS data,
                c.id_tecnico AS tecnico_id,
                tecnico.nome AS tecnico
            FROM chamados c
            INNER JOIN usuarios solicitante
                ON c.id_usuario = solicitante.id_usuario
            INNER JOIN categorias cat
                ON c.id_categoria = cat.id_categoria
            INNER JOIN status_chamado st
                ON c.id_status = st.id_status
            LEFT JOIN usuarios tecnico
                ON c.id_tecnico = tecnico.id_usuario
            WHERE c.id_chamado = ?`,
            [req.params.id]
        );

        const chamadoAtualizado = chamadosAtualizados[0];

        const [historicoAtualizado] = await conexaoTransacao.query(
            `SELECT
                data_alteracao AS data,
                observacao AS texto
            FROM historico
            WHERE id_chamado = ?
            ORDER BY id_historico ASC`,
            [req.params.id]
        );

        return res.json({
            id: chamadoAtualizado.id,
            titulo: chamadoAtualizado.titulo,
            categoria: chamadoAtualizado.categoria,
            prioridade: chamadoAtualizado.prioridade,
            status: chamadoAtualizado.status,
            solicitante: chamadoAtualizado.solicitante,
            data: formatarData(chamadoAtualizado.data),
            tecnico: chamadoAtualizado.tecnico,
            descricao: chamadoAtualizado.descricao,
            historico: historicoAtualizado.map(item => ({
                data: formatarData(item.data),
                texto: item.texto
            }))
        });
    } catch (erro) {
        if (transacaoIniciada) {
            try {
                await conexaoTransacao.rollback();
            } catch (erroRollback) {
                console.error('Erro ao cancelar transação:', erroRollback);
            }
        }

        console.error('Erro ao atualizar status:', erro);

        return res.status(500).json({
            mensagem: 'Erro interno ao atualizar status.'
        });

    } finally {
        if (conexaoTransacao) {
            conexaoTransacao.release();
        }
    }
});

app.post('/api/chamados/:id/observacoes', autenticar, exigirPerfil('tecnico'), async (req, res) => {
    try {
        const { texto } = req.body;

        if (typeof texto !== 'string' || !texto.trim()) {
            return res.status(400).json({
                mensagem: 'O texto da observação não pode ser vazio.'
            });
        }

        const [chamados] = await conexao.query(
            `SELECT id_chamado, id_tecnico, id_status
             FROM chamados
             WHERE id_chamado = ?`,
            [req.params.id]
        );

        if (chamados.length === 0) {
            return res.status(404).json({
                mensagem: 'Chamado não encontrado.'
            });
        }

        const chamado = chamados[0];

        if (Number(chamado.id_tecnico) !== Number(req.usuario.id)) {
            return res.status(403).json({
                mensagem: 'Apenas o técnico responsável pode adicionar observações.'
            });
        }

        const [status] = await conexao.query(
            'SELECT codigo FROM status_chamado WHERE id_status = ?',
            [chamado.id_status]
        );

        if (status.length === 0 || status[0].codigo === 'encerrado') {
            return res.status(400).json({
                mensagem: 'Chamado encerrado não aceita mais observações.'
            });
        }

        await conexao.query(
            `INSERT INTO historico
             (id_chamado, id_usuario, observacao)
             VALUES (?, ?, ?)`,
            [
                req.params.id,
                req.usuario.id,
                `[Observação - ${req.usuario.nome}]: ${texto.trim()}`
            ]
        );

        const [chamadosAtualizados] = await conexao.query(
            `SELECT
                c.id_chamado AS id,
                c.titulo,
                c.descricao,
                cat.codigo AS categoria,
                c.prioridade,
                st.codigo AS status,
                c.id_usuario AS solicitante_id,
                solicitante.nome AS solicitante,
                c.data_abertura AS data,
                c.id_tecnico AS tecnico_id,
                tecnico.nome AS tecnico
            FROM chamados c
            INNER JOIN usuarios solicitante
                ON c.id_usuario = solicitante.id_usuario
            INNER JOIN categorias cat
                ON c.id_categoria = cat.id_categoria
            INNER JOIN status_chamado st
                ON c.id_status = st.id_status
            LEFT JOIN usuarios tecnico
                ON c.id_tecnico = tecnico.id_usuario
            WHERE c.id_chamado = ?`,
            [req.params.id]
        );

        const chamadoAtualizado = chamadosAtualizados[0];

        const [historicoAtualizado] = await conexao.query(
            `SELECT
                data_alteracao AS data,
                observacao AS texto
            FROM historico
            WHERE id_chamado = ?
            ORDER BY id_historico ASC`,
            [req.params.id]
        );

        return res.json({
            id: chamadoAtualizado.id,
            titulo: chamadoAtualizado.titulo,
            categoria: chamadoAtualizado.categoria,
            prioridade: chamadoAtualizado.prioridade,
            status: chamadoAtualizado.status,
            solicitante: chamadoAtualizado.solicitante,
            data: formatarData(chamadoAtualizado.data),
            tecnico: chamadoAtualizado.tecnico,
            descricao: chamadoAtualizado.descricao,
            historico: historicoAtualizado.map(item => ({
                data: formatarData(item.data),
                texto: item.texto
            }))
        });

    } catch (erro) {
        console.error('Erro ao adicionar observação:', erro);

        return res.status(500).json({
            mensagem: 'Erro interno ao adicionar observação.'
        });
    }
});

app.get('/api/usuarios', autenticar, exigirPerfil('administrador'), async (req, res) => {
    try {
        const [usuarios] = await conexao.query(
            `SELECT
                id_usuario AS id,
                nome,
                email,
                tipo_usuario AS perfil,
                ativo
             FROM usuarios
             ORDER BY id_usuario ASC`
        );

        const lista = usuarios.map(usuario => ({
            id: usuario.id,
            nome: usuario.nome,
            email: usuario.email,
            perfil: usuario.perfil,
            ativo: Boolean(usuario.ativo)
        }));

        return res.json(lista);

    } catch (erro) {
        console.error('Erro ao listar usuários:', erro);

        return res.status(500).json({
            mensagem: 'Erro interno ao listar usuários.'
        });
    }
});

app.post('/api/usuarios', autenticar, exigirPerfil('administrador'), async (req, res) => {
    try {
        const { nome, email, perfil, senha } = req.body;

        // Validar os campos obrigatórios
        if (
            typeof nome !== 'string' ||
            typeof email !== 'string' ||
            typeof perfil !== 'string' ||
            typeof senha !== 'string' ||
            !nome.trim() ||
            !email.trim() ||
            !senha.trim()
        ) {
            return res.status(400).json({
                mensagem: 'Preencha todos os campos obrigatórios corretamente.'
            });
        }

        const nomeFormatado = nome.trim();
        const emailFormatado = email.trim().toLowerCase();

        // Validar tamanho dos campos
        if (nomeFormatado.length > 120 || emailFormatado.length > 80) {
            return res.status(400).json({
                mensagem: 'Nome ou e-mail ultrapassa o limite permitido.'
            });
        }

        // Validar e-mail
        const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailValido.test(emailFormatado)) {
            return res.status(400).json({
                mensagem: 'Informe um e-mail válido.'
            });
        }

        // Validar senha
        if (senha.length < 8) {
            return res.status(400).json({
                mensagem: 'A senha deve ter pelo menos 8 caracteres.'
            });
        }

        // Validar perfil
        const perfisPermitidos = [
            'funcionario',
            'tecnico',
            'administrador'
        ];

        if (!perfisPermitidos.includes(perfil)) {
            return res.status(400).json({
                mensagem: 'Perfil de usuário inválido.'
            });
        }

        // Criptografar a senha
        const senhaCriptografada = await bcrypt.hash(senha, 10);

        // Cadastrar usuário
        const [resultado] = await conexao.query(
            `INSERT INTO usuarios
                (nome, login, email, senha, tipo_usuario, ativo)
             VALUES (?, ?, ?, ?, ?, TRUE)`,
            [
                nomeFormatado,
                emailFormatado,
                emailFormatado,
                senhaCriptografada,
                perfil
            ]
        );

        // Buscar usuário cadastrado
        const [usuarios] = await conexao.query(
            `SELECT
                id_usuario AS id,
                nome,
                email,
                tipo_usuario AS perfil,
                ativo
             FROM usuarios
             WHERE id_usuario = ?`,
            [resultado.insertId]
        );

        const usuario = usuarios[0];

        return res.status(201).json({
            id: usuario.id,
            nome: usuario.nome,
            email: usuario.email,
            perfil: usuario.perfil,
            ativo: Boolean(usuario.ativo)
        });

    } catch (erro) {
        console.error('Erro ao cadastrar usuário:', erro);

        if (erro.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                mensagem: 'Já existe um usuário cadastrado com esse e-mail.'
            });
        }

        return res.status(500).json({
            mensagem: 'Erro interno ao cadastrar usuário.'
        });
    }
});

app.put('/api/usuarios/:id', autenticar, exigirPerfil('administrador'), async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { nome, email, perfil, senha } = req.body;

        // Validar ID
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                mensagem: 'ID de usuário inválido.'
            });
        }

        // Validar campos obrigatórios
        if (
            typeof nome !== 'string' ||
            typeof email !== 'string' ||
            typeof perfil !== 'string' ||
            !nome.trim() ||
            !email.trim() ||
            !perfil
        ) {
            return res.status(400).json({
                mensagem: 'Preencha todos os campos obrigatórios.'
            });
        }

        const nomeFormatado = nome.trim();
        const emailFormatado = email.trim().toLowerCase();

        // Validar tamanho dos campos
        if (
            nomeFormatado.length < 3 ||
            nomeFormatado.length > 120 ||
            emailFormatado.length > 80
        ) {
            return res.status(400).json({
                mensagem: 'Nome ou e-mail possui tamanho inválido.'
            });
        }

        // Validar e-mail
        const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailValido.test(emailFormatado)) {
            return res.status(400).json({
                mensagem: 'Informe um e-mail válido.'
            });
        }

        // Validar perfil
        const perfisPermitidos = [
            'funcionario',
            'tecnico',
            'administrador'
        ];

        if (!perfisPermitidos.includes(perfil)) {
            return res.status(400).json({
                mensagem: 'Perfil de usuário inválido.'
            });
        }

        // Validar senha, caso tenha sido informada
        if (
            senha !== undefined &&
            (
                typeof senha !== 'string' ||
                (senha !== '' && senha.trim().length < 8)
            )
        ) {
            return res.status(400).json({
                mensagem: 'A senha deve ter pelo menos 8 caracteres.'
            });
        }

        // Verificar se o usuário existe
        const [usuariosExistentes] = await conexao.query(
            `SELECT id_usuario, tipo_usuario, ativo
             FROM usuarios
             WHERE id_usuario = ?`,
            [id]
        );

        if (usuariosExistentes.length === 0) {
            return res.status(404).json({
                mensagem: 'Usuário não encontrado.'
            });
        }

        const usuarioAtual = usuariosExistentes[0];

        // Impedir remoção do último administrador ativo
        if (
            usuarioAtual.tipo_usuario === 'administrador' &&
            usuarioAtual.ativo &&
            perfil !== 'administrador'
        ) {
            const [administradores] = await conexao.query(
                `SELECT COUNT(*) AS total
                 FROM usuarios
                 WHERE tipo_usuario = 'administrador'
                 AND ativo = TRUE
                 AND id_usuario <> ?`,
                [id]
            );

            if (Number(administradores[0].total) === 0) {
                return res.status(400).json({
                    mensagem: 'Não é possível remover o último administrador ativo.'
                });
            }
        }

        // Atualizar os dados
        let sql = `
            UPDATE usuarios
            SET nome = ?,
                login = ?,
                email = ?,
                tipo_usuario = ?
        `;

        const parametros = [
            nomeFormatado,
            emailFormatado,
            emailFormatado,
            perfil
        ];

        // Atualizar senha somente se foi informada
        if (senha !== undefined && senha !== '') {
            const senhaCriptografada = await bcrypt.hash(senha, 10);

            sql += ', senha = ?';
            parametros.push(senhaCriptografada);
        }

        sql += ' WHERE id_usuario = ?';
        parametros.push(id);

        await conexao.query(sql, parametros);

        // Buscar usuário atualizado
        const [usuariosAtualizados] = await conexao.query(
            `SELECT
                id_usuario AS id,
                nome,
                email,
                tipo_usuario AS perfil,
                ativo
             FROM usuarios
             WHERE id_usuario = ?`,
            [id]
        );

        const usuario = usuariosAtualizados[0];

        return res.json({
            id: usuario.id,
            nome: usuario.nome,
            email: usuario.email,
            perfil: usuario.perfil,
            ativo: Boolean(usuario.ativo)
        });

    } catch (erro) {
        console.error('Erro ao atualizar usuário:', erro);

        if (erro.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                mensagem: 'Já existe um usuário cadastrado com esse e-mail.'
            });
        }

        return res.status(500).json({
            mensagem: 'Erro interno ao atualizar usuário.'
        });
    }
});

app.patch('/api/usuarios/:id/ativo', autenticar, exigirPerfil('administrador'), async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { ativo } = req.body;

        // Validar ID
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                mensagem: 'ID de usuário inválido.'
            });
        }

        // Validar valor recebido
        if (typeof ativo !== 'boolean') {
            return res.status(400).json({
                mensagem: 'Informe um estado válido para o usuário.'
            });
        }

        // Buscar usuário
        const [usuarios] = await conexao.query(
            `SELECT id_usuario, tipo_usuario, ativo
             FROM usuarios
             WHERE id_usuario = ?`,
            [id]
        );

        if (usuarios.length === 0) {
            return res.status(404).json({
                mensagem: 'Usuário não encontrado.'
            });
        }

        const usuario = usuarios[0];

        // Impedir que o administrador desative a própria conta
        if (id === req.usuario.id && !ativo) {
            return res.status(400).json({
                mensagem: 'Você não pode desativar sua própria conta.'
            });
        }

        // Impedir desativação do último administrador ativo
        if (
            usuario.tipo_usuario === 'administrador' &&
            usuario.ativo &&
            !ativo
        ) {
            const [administradores] = await conexao.query(
                `SELECT COUNT(*) AS total
                 FROM usuarios
                 WHERE tipo_usuario = 'administrador'
                 AND ativo = TRUE
                 AND id_usuario <> ?`,
                [id]
            );

            if (Number(administradores[0].total) === 0) {
                return res.status(400).json({
                    mensagem: 'Não é possível desativar o último administrador ativo.'
                });
            }
        }

        // Atualizar situação do usuário
        await conexao.query(
            `UPDATE usuarios
             SET ativo = ?
             WHERE id_usuario = ?`,
            [ativo, id]
        );

        // Buscar usuário atualizado
        const [usuariosAtualizados] = await conexao.query(
            `SELECT
                id_usuario AS id,
                nome,
                email,
                tipo_usuario AS perfil,
                ativo
             FROM usuarios
             WHERE id_usuario = ?`,
            [id]
        );

        const atualizado = usuariosAtualizados[0];

        return res.json({
            id: atualizado.id,
            nome: atualizado.nome,
            email: atualizado.email,
            perfil: atualizado.perfil,
            ativo: Boolean(atualizado.ativo)
        });

    } catch (erro) {
        console.error('Erro ao alterar situação do usuário:', erro);

        return res.status(500).json({
            mensagem: 'Erro interno ao alterar situação do usuário.'
        });
    }
});

app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
});