const form = document.getElementById("formChamado");
const titulo = document.getElementById("titulo");
const categoria = document.getElementById("categoria");
const prioridade = document.getElementById("prioridade");
const descricao = document.getElementById("descricao");
const mensagem = document.getElementById("mensagem");

function mostrarErro(campo, texto) {
    campo.classList.add("campo-invalido");
    document.getElementById("erro-" + campo.id).textContent = texto;
}

function limparErro(campo) {
    campo.classList.remove("campo-invalido");
    document.getElementById("erro-" + campo.id).textContent = "";
}

form.addEventListener("submit", function(event) {
    event.preventDefault();
    let valido = true;

    limparErro(titulo);
    limparErro(categoria);
    limparErro(prioridade);
    limparErro(descricao);
    mensagem.textContent = "";
    mensagem.className = "mensagem";

    if(titulo.value.trim() === "") {
        mostrarErro(titulo, "Digite um título para o chamado.");
        valido = false;
    } else if (titulo.value.trim().length < 5) {
        mostrarErro(titulo, "O título deve conter pelo menos 5 letras.");
        valido = false;
    }

    if(categoria.value === "") {
        mostrarErro(categoria, "Escolha uma categoria.");
        valido = false;
    }

    if(prioridade.value === "") {
        mostrarErro(prioridade, "Escolha uma prioridade.");
        valido = false;
    }

    if (descricao.value.trim().length < 10) {
        mostrarErro(descricao, "Descreva o problema com pelo menos 10 carateres.");
        valido = false;
    }

    if(valido) {
        //Back: manter esse objeto (é o formato que a tabela envia.)
        const chamado = {
            titulo: titulo.value.trim(),
            categoria: categoria.value,
            prioridade: prioridade.value,
            descricao: descricao.value.trim()
        };

        // BACK-END: SUBSTITUIR o console.log pelo envio à API
        // Rota sugerida: POST /api/chamados
        // Envia: { titulo, categoria, prioridade, descricao }
        // Recebe: o chamado criado (com id, status e data)
        // A API define sozinha: id, solicitante (usuário logado), status inicial e data de abertura.
        // Se a API devolver erro: mostrar o erro em "mensagem" com a classe "erro-geral" e não limpar o formulário.
        console.log(chamado);
        
        // BACK-END: MANTER, mas só executar depois que a API responder com sucesso.
        mensagem.textContent = "Chamado aberto com sucesso!";
        mensagem.classList.add("sucesso");
        form.reset();
    }
});