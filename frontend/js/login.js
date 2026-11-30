
import {
    autenticarUsuario,
    consultarPerfil,
    guardarToken
} from "./autenticacao.js";

const formulario = document.getElementById("form-login");
const mensagem = document.getElementById("mensagem-login");
const botao = formulario.querySelector('button[type="submit"]');


function mostrarMensagem(texto, tipo) {
    mensagem.textContent = texto;
    mensagem.className = `mensagem-form ${tipo}`;
}


formulario.addEventListener("submit", async evento => {
    evento.preventDefault();

    const email = document.getElementById("email").value.trim();
    const senha = document.getElementById("senha").value;

    botao.disabled = true;
    botao.textContent = "Entrando...";
    mostrarMensagem("", "");

    try {
        const resposta = await autenticarUsuario(email, senha);

        if (!resposta?.access_token) {
            throw new Error(
                "A API não retornou um token de autenticação."
            );
        }

        const perfil = await consultarPerfil(
            resposta.access_token
        );

        let destino;

        if (perfil?.tipo === "estudante") {
            destino = "./explorar.html";

        } else if (perfil?.tipo === "locador") {
            destino = "./minhas-republicas.html";

        } else {
            throw new Error(
                "Perfil de usuário não reconhecido."
            );
        }

        guardarToken(resposta.access_token);

        document.dispatchEvent(
            new Event("larestudante:sessao")
        );

        window.location.replace(destino);
        return;

    } catch (erro) {
        mostrarMensagem(
            erro.message || "Não foi possível realizar o login.",
            "erro"
        );

    } finally {
        botao.disabled = false;
        botao.textContent = "Entrar";
    }
});
