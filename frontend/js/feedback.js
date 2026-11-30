
import { obterToken, requisitarJson } from "./autenticacao.js";

const ROTULOS = {
    sugestao: "Sugestão",
    problema: "Problema",
    elogio: "Elogio"
};

const LIMITE_MENSAGEM = 1000;
const MINIMO_MENSAGEM = 10;

const avisoAcesso = document.getElementById("aviso-acesso");
const textoAcesso = document.getElementById("texto-acesso");
const conteudo = document.getElementById("conteudo-feedback");

const formulario = document.getElementById("form-feedback");
const categoria = document.getElementById("categoria");
const mensagem = document.getElementById("mensagem");
const contador = document.getElementById("contador-mensagem");
const botao = document.getElementById("botao-enviar");
const retorno = document.getElementById("mensagem-feedback");

const estadoLista = document.getElementById("estado-lista");
const lista = document.getElementById("lista-feedbacks");

const formatadorData = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short"
});


function mostrarRetorno(texto, tipo) {
    retorno.textContent = texto;
    retorno.className = `mensagem-form ${tipo}`;
}


function mostrarAcessoNegado(texto) {
    conteudo.hidden = true;
    avisoAcesso.hidden = false;
    textoAcesso.textContent = texto;
}


function atualizarContador() {
    contador.textContent =
        `${mensagem.value.length}/${LIMITE_MENSAGEM} caracteres`;
}


function formatarData(valor) {
    const data = new Date(valor);

    return Number.isNaN(data.getTime())
        ? ""
        : formatadorData.format(data);
}


function criarItem(feedback) {
    const item = document.createElement("article");
    item.className = "feedback-item";

    const cabecalho = document.createElement("div");
    cabecalho.className = "feedback-item-cabecalho";

    const etiqueta = document.createElement("span");
    etiqueta.className = `feedback-categoria feedback-${feedback.categoria}`;
    etiqueta.textContent =
        ROTULOS[feedback.categoria] ?? feedback.categoria;

    const data = document.createElement("time");
    data.textContent = formatarData(feedback.criado_em);

    cabecalho.append(etiqueta, data);

    const texto = document.createElement("p");
    texto.textContent = feedback.mensagem;

    item.append(cabecalho, texto);

    return item;
}


async function carregarFeedbacks() {
    estadoLista.hidden = false;
    estadoLista.textContent = "Carregando seus feedbacks...";

    try {
        const feedbacks = await requisitarJson("/feedbacks/meus", {
            token: obterToken()
        });

        lista.replaceChildren();

        if (!Array.isArray(feedbacks) || feedbacks.length === 0) {
            estadoLista.textContent =
                "Você ainda não enviou nenhum feedback.";
            return;
        }

        estadoLista.hidden = true;

        for (const feedback of feedbacks) {
            lista.appendChild(criarItem(feedback));
        }

    } catch (erro) {
        lista.replaceChildren();
        estadoLista.textContent = erro.message;
    }
}


async function enviarFeedback(evento) {
    evento.preventDefault();

    const texto = mensagem.value.trim();

    if (!categoria.value) {
        mostrarRetorno("Selecione uma categoria.", "erro");
        return;
    }

    if (texto.length < MINIMO_MENSAGEM) {
        mostrarRetorno(
            `A mensagem deve ter pelo menos ${MINIMO_MENSAGEM} caracteres.`,
            "erro"
        );
        return;
    }

    botao.disabled = true;
    botao.textContent = "Enviando...";
    mostrarRetorno("", "");

    try {
        await requisitarJson("/feedbacks", {
            method: "POST",
            token: obterToken(),
            body: {
                categoria: categoria.value,
                mensagem: texto
            }
        });

        formulario.reset();
        atualizarContador();

        mostrarRetorno(
            "Feedback enviado com sucesso. Obrigado pela contribuição!",
            "sucesso"
        );

        await carregarFeedbacks();

    } catch (erro) {
        mostrarRetorno(erro.message, "erro");

    } finally {
        botao.disabled = false;
        botao.textContent = "Enviar feedback";
    }
}


function inicializar() {
    if (!obterToken()) {
        mostrarAcessoNegado(
            "Faça login para enviar e acompanhar seus feedbacks."
        );
        return;
    }

    avisoAcesso.hidden = true;
    conteudo.hidden = false;

    atualizarContador();
    carregarFeedbacks();
}


mensagem.addEventListener("input", atualizarContador);
formulario.addEventListener("submit", enviarFeedback);

inicializar();
