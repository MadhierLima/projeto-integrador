sessionStorage.removeItem("perfil");

const form = document.getElementById("formLogin");
const usuario = document.getElementById("usuario");
const senha = document.getElementById("senha");
const mensagem = document.getElementById("mensagem");

function mostrarErro(campo, texto) {
    campo.classList.add("campo-invalido");
    document.getElementById("erro-" + campo.id).textContent = texto;
}

function limparErro(campo) {
    campo.classList.remove("campo-invalido");
    document.getElementById("erro-" + campo.id).textContent = "";
}

form.addEventListener("submit", function (event) {
    event.preventDefault();
    let valido = true;

    limparErro(usuario);
    limparErro(senha);
    mensagem.textContent = "";
    mensagem.className = "mensagem";

    if(usuario.value.trim() === "") {
        mostrarErro(usuario, "Digite seu e-mail ou usuário.");
        valido = false;
    } 
    
    if (senha.value === "") {
        mostrarErro(senha, "Digite sua senha.")
        valido = false;
    } else if (senha.value.length < 8) {
        mostrarErro(senha, "A senha deve conter pelo menos 8 caracteres.");
        valido = false;
    }

    if(valido) {
        // Back-End: trocar esta chamada pela resposta da api de login
        const perfil = verificarLogin(usuario.value.trim(), senha.value);

        if(perfil === "") {
            mensagem.textContent = "Usuário ou senha incorretos.";
            mensagem.classList.add("erro-geral");
        } else {
            mensagem.textContent = `Login realizado como ${perfil}`;
            mensagem.classList.add("sucesso");
        }

        // Back-End: guardar aqui o que a API devolver (perfil e, se houver, token).
        // Serve só para ajustar a tela. A proteção real das rotas é do Back-end.
        sessionStorage.setItem("perfil", perfil);

        setTimeout(function () {
            if (perfil === "funcionario") {
                window.location.href = "dashboard-funcionario.html";
            } else if (perfil === "tecnico") {
                window.location.href = "dashboard-tecnico.html";
            } else if (perfil === "administrador") {
                window.location.href = "dashboard-admin.html";
            }
        }, 800);
    }
});

// BACK-END: INÍCIO DA SIMULAÇÃO DE LOGIN
// Apagar esta função e trocar pela API (rota sugerida: POST /api/login).
// Enviar: { login, senha }
// Receber: { perfil } com "funcionario", "tecnico" ou "administrador".
// Se o login ou a senha estiverem errados, devolver erro.

function verificarLogin(login, senhaDigitada) {
    if(senhaDigitada !== "12345678") {
        return "";
    } 

    if(login === "funcionario") {
        return "funcionario";
    } else if (login === "tecnico") {
        return "tecnico";
    } else if (login === "admin") {
        return "administrador";
    }

    return "";
}

//Back-end: Fim da simulação.