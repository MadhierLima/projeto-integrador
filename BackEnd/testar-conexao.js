const conexao = require('./conexao');

async function testarConexao() {
    try {
        const [resultado] = await conexao.query('SELECT DATABASE() AS banco');

        console.log('Conexão realizada com sucesso!');
        console.log('Banco conectado:', resultado[0].banco);

        const [tabelas] = await conexao.query('SHOW TABLES');

        console.log('\nTabelas encontradas:');

        tabelas.forEach(tabela => {
            console.log(Object.values(tabela)[0]);
        });

    } catch (erro) {
        console.error('Erro ao conectar ao MySQL:', erro.message);
    } finally {
        await conexao.end();
    }
}

testarConexao();