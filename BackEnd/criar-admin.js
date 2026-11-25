require('dotenv').config({ path: '.env.cloud' });

const readline = require('readline/promises');
const bcrypt = require('bcryptjs');
const conexao = require('./conexao');
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});



async function criarAdministrador() {
    try {
        // Solicitar dados do administrador
        const nome = (await rl.question('Nome: ')).trim();
        const email = (await rl.question('E-mail: ')).trim().toLowerCase();

        // Solicitar senha exibindo os caracteres digitados
        const senha = await rl.question('Senha: ');

        // Validar dados obrigatórios
        if (!nome || !email || !senha.trim()) {
            console.log('Preencha todos os campos obrigatórios.');
            return;
        }

        // Validar tamanho dos campos
        if (
            nome.length < 3 ||
            nome.length > 120 ||
            email.length > 80
        ) {
            console.log('Nome ou e-mail possui tamanho inválido.');
            return;
        }

        const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailValido.test(email)) {
            console.log('Informe um e-mail válido.');
            return;
        }

        if (senha.trim().length < 8) {
            console.log('A senha deve ter pelo menos 8 caracteres.');
            return;
        }

        const senhaCriptografada = await bcrypt.hash(senha, 10);

        // Cadastrar novo administrador
        const [insercao] = await conexao.query(
            `INSERT INTO usuarios
                (nome, login, email, senha, tipo_usuario, ativo)
             VALUES (?, ?, ?, ?, 'administrador', TRUE)`,
            [nome, email, email, senhaCriptografada]
        );

        console.log('Administrador criado com sucesso!');
        console.log('ID:', insercao.insertId);

    } catch (erro) {
        console.error('Erro ao criar administrador:', erro);

        if (erro.code === 'ER_DUP_ENTRY') {
            console.log('Já existe um usuário cadastrado com esse e-mail.');
        }
    } finally {
        rl.close();
        await conexao.end();
    }
}

criarAdministrador();