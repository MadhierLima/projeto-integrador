
const form = document.getElementById("formLogin");
const usuario = document.getElementById("usuario");
const senha = document.getElementById("senha");
const mensagem = document.getElementById("mensagem");
const API_URL = window.location.hostname === "localhost" ||
                window.location.hostname === "127.0.0.1"
    ? "http://localhost:3000/api"
    : "https://sistema-chamados-backend-7bdc.onrender.com/api";

function mostrarErro(campo, texto) {
    campo.classList.add("campo-invalido");
    document.getElementById("erro-" + campo.id).textContent = texto;
}

function limparErro(campo) {
    campo.classList.remove("campo-invalido");
    document.getElementById("erro-" + campo.id).textContent = "";
}

form.addEventListener("submit", async function (event) {
    event.preventDefault();

    let valido = true;

    limparErro(usuario);
    limparErro(senha);

    mensagem.textContent = "";
    mensagem.className = "mensagem";

    if (usuario.value.trim() === "") {
        mostrarErro(usuario, "Digite seu e-mail ou usuário.");
        valido = false;
    }

    if (senha.value === "") {
        mostrarErro(senha, "Digite sua senha.");
        valido = false;
    } else if (senha.value.length < 8) {
        mostrarErro(senha, "A senha deve conter pelo menos 8 caracteres.");
        valido = false;
    }

    if (!valido) return;

    const botao = form.querySelector('button[type="submit"]');
    botao.disabled = true;
    botao.textContent = "Entrando...";

    try {
        const resposta = await fetch(`${API_URL}/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                login: usuario.value.trim(),
                senha: senha.value
            })
        });

        const dados = await resposta.json();

        if (!resposta.ok) {
            throw new Error(dados.mensagem || "Não foi possível realizar o login.");
        }
  
        sessionStorage.setItem("token", dados.token);
        sessionStorage.setItem("perfil", dados.perfil);
        sessionStorage.setItem("nome", dados.nome);

        mensagem.textContent = `Bem-vindo(a), ${dados.nome}!`;
        mensagem.classList.add("sucesso");

        // Redireciona conforme o perfil recebido do backend
        const paginas = {
            funcionario: "dashboard-funcionario.html",
            tecnico: "dashboard-tecnico.html",
            administrador: "dashboard-admin.html"
        };

        const destino = paginas[dados.perfil];

        if (!destino) {
            throw new Error("Perfil de usuário desconhecido.");
        }

        setTimeout(() => {
            window.location.href = destino;
        }, 800);

    } catch (erro) {
    console.error("Erro ao realizar login:", erro);

    if (erro.message === "Failed to fetch") {
        mensagem.textContent = "Não foi possível conectar ao servidor. Tente novamente mais tarde.";
    } else {
        mensagem.textContent = erro.message || "Ocorreu um erro ao realizar o login.";
    }

    mensagem.classList.add("erro-geral");

    } finally {
        botao.disabled = false;
        botao.textContent = "Entrar";
    }
});
