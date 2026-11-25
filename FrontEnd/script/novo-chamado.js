const API_URL = window.location.hostname === "localhost" ||
                window.location.hostname === "127.0.0.1"
    ? "http://localhost:3000/api"
    : "https://sistema-chamados-backend-7bdc.onrender.com/api";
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

form.addEventListener("submit", async function(event) {
    event.preventDefault();

    let valido = true;

    limparErro(titulo);
    limparErro(categoria);
    limparErro(prioridade);
    limparErro(descricao);

    mensagem.textContent = "";
    mensagem.className = "mensagem";

    if (titulo.value.trim() === "") {
        mostrarErro(titulo, "Digite um título para o chamado.");
        valido = false;
    } else if (titulo.value.trim().length < 5) {
        mostrarErro(titulo, "O título deve conter pelo menos 5 letras.");
        valido = false;
    }

    if (categoria.value === "") {
        mostrarErro(categoria, "Escolha uma categoria.");
        valido = false;
    }

    if (prioridade.value === "") {
        mostrarErro(prioridade, "Escolha uma prioridade.");
        valido = false;
    }

    if (descricao.value.trim().length < 10) {
        mostrarErro(descricao, "Descreva o problema com pelo menos 10 caracteres.");
        valido = false;
    }

    if (!valido) return;

    const token = sessionStorage.getItem("token");
    const perfil = sessionStorage.getItem("perfil");

    if (!token || perfil !== "funcionario") {
        mensagem.textContent = "Sua sessão expirou. Faça login novamente.";
        mensagem.classList.add("erro-geral");
        return;
    }

    const chamado = {
        titulo: titulo.value.trim(),
        categoria: categoria.value,
        prioridade: prioridade.value,
        descricao: descricao.value.trim()
    };

    const botao = form.querySelector('button[type="submit"]');

    botao.disabled = true;
    botao.textContent = "Enviando...";

    try {
        const resposta = await fetch(`${API_URL}/chamados`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify(chamado)
        });

        const dados = await resposta.json();

        if (!resposta.ok) {
            throw new Error(
                dados.mensagem || "Não foi possível abrir o chamado."
            );
        }

        mensagem.textContent = `Chamado #${dados.id} aberto com sucesso!`;
        mensagem.classList.add("sucesso");

        form.reset();

    } catch (erro) {
        console.error("Erro ao abrir chamado:", erro);

        mensagem.textContent = erro.message;
        mensagem.classList.add("erro-geral");

    } finally {
        botao.disabled = false;
        botao.textContent = "Abrir chamado";
    }
});
