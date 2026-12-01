import { obterToken, requisitarJson } from "./autenticacao.js";

// Mantém os mesmos endpoints e campos usados na versão anterior do LarEstudante.
const ROTULOS = { sugestao: "Sugestão", problema: "Problema", elogio: "Elogio" };
const SIMBOLOS = { sugestao: "✦", problema: "!", elogio: "♥" };
const LIMITE_MENSAGEM = 1000;
const MINIMO_MENSAGEM = 10;

const avisoAcesso = document.getElementById("aviso-acesso");
const textoAcesso = document.getElementById("texto-acesso");
const conteudo = document.getElementById("conteudo-feedback");
const formulario = document.getElementById("form-feedback");
const categoria = document.getElementById("categoria");
const opcoesCategoria = document.querySelectorAll('input[name="selecao-categoria"]');
const mensagem = document.getElementById("mensagem");
const contador = document.getElementById("contador-mensagem");
const progresso = document.getElementById("progresso-mensagem");
const botao = document.getElementById("botao-enviar");
const rotuloBotao = document.getElementById("rotulo-botao-enviar");
const retorno = document.getElementById("mensagem-feedback");
const estadoLista = document.getElementById("estado-lista");
const vazio = document.getElementById("feedback-vazio");
const lista = document.getElementById("lista-feedbacks");
const total = document.getElementById("total-feedbacks");
const atualizar = document.getElementById("atualizar-feedbacks");

const formatadorData = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short", timeStyle: "short"
});

function mostrarRetorno(texto, tipo = "") {
    retorno.textContent = texto;
    retorno.className = `fb-retorno mensagem-form ${tipo}`.trim();
}

function mostrarAcessoNegado(texto) {
    conteudo.hidden = true;
    avisoAcesso.hidden = false;
    textoAcesso.textContent = texto;
}

function sincronizarCategoria() {
    const selecionada = document.querySelector('input[name="selecao-categoria"]:checked');
    categoria.value = selecionada?.value ?? "";
}

function atualizarContador() {
    const tamanho = mensagem.value.length;
    contador.textContent = `${tamanho}/${LIMITE_MENSAGEM} caracteres`;
    progresso.value = tamanho;
    contador.classList.toggle("fb-perto-limite", tamanho >= 950);
}

function formatarData(valor) {
    if (!valor) return "";
    const data = new Date(valor);
    return Number.isNaN(data.getTime()) ? "" : formatadorData.format(data);
}

function criarItem(feedback) {
    const item = document.createElement("article");
    item.className = "feedback-item fb-registro";

    const cabecalho = document.createElement("div");
    cabecalho.className = "feedback-item-cabecalho fb-registro-topo";

    const tipo = ROTULOS[feedback.categoria] ? feedback.categoria : "outro";
    const etiqueta = document.createElement("span");
    etiqueta.className = `feedback-categoria feedback-${tipo} fb-registro-categoria`;
    const icone = document.createElement("span");
    icone.setAttribute("aria-hidden", "true");
    icone.textContent = SIMBOLOS[tipo] ?? "•";
    etiqueta.append(icone, document.createTextNode(` ${ROTULOS[tipo] ?? feedback.categoria ?? "Feedback"}`));

    cabecalho.appendChild(etiqueta);
    const dataFormatada = formatarData(feedback.criado_em);
    if (dataFormatada) {
        const data = document.createElement("time");
        data.dateTime = feedback.criado_em;
        data.textContent = dataFormatada;
        cabecalho.appendChild(data);
    }

    const texto = document.createElement("p");
    texto.textContent = feedback.mensagem ?? "";
    item.append(cabecalho, texto);
    return item;
}

async function carregarFeedbacks() {
    atualizar.disabled = true;
    estadoLista.hidden = false;
    estadoLista.textContent = "Carregando seus feedbacks...";
    vazio.hidden = true;

    try {
        const feedbacks = await requisitarJson("/feedbacks/meus", {
            token: obterToken()
        });
        if (!Array.isArray(feedbacks)) {
            throw new Error("A API retornou um formato inesperado para o histórico.");
        }

        lista.replaceChildren();
        total.textContent = `${feedbacks.length} ${feedbacks.length === 1 ? "feedback enviado" : "feedbacks enviados"}`;
        estadoLista.hidden = true;
        vazio.hidden = feedbacks.length > 0;

        const fragmento = document.createDocumentFragment();
        for (const feedback of feedbacks) {
            fragmento.appendChild(criarItem(feedback));
        }
        lista.appendChild(fragmento);
    } catch (erro) {
        lista.replaceChildren();
        total.textContent = "Seus registros";
        vazio.hidden = true;
        estadoLista.hidden = false;
        estadoLista.textContent = erro.message || "Não foi possível carregar seus feedbacks.";
    } finally {
        atualizar.disabled = false;
    }
}

async function enviarFeedback(evento) {
    evento.preventDefault();
    if (botao.disabled) return;
    sincronizarCategoria();
    const texto = mensagem.value.trim();

    if (!categoria.value) {
        mostrarRetorno("Selecione uma categoria para seu feedback.", "erro");
        opcoesCategoria[0]?.focus();
        return;
    }
    if (texto.length < MINIMO_MENSAGEM) {
        mostrarRetorno(`A mensagem deve ter pelo menos ${MINIMO_MENSAGEM} caracteres.`, "erro");
        mensagem.focus();
        return;
    }
    if (texto.length > LIMITE_MENSAGEM) {
        mostrarRetorno(`A mensagem deve ter no máximo ${LIMITE_MENSAGEM} caracteres.`, "erro");
        mensagem.focus();
        return;
    }

    botao.disabled = true;
    rotuloBotao.textContent = "Enviando...";
    mostrarRetorno("");

    try {
        await requisitarJson("/feedbacks", {
            method: "POST",
            token: obterToken(),
            body: { categoria: categoria.value, mensagem: texto }
        });

        formulario.reset();
        sincronizarCategoria();
        atualizarContador();
        mostrarRetorno("Feedback enviado com sucesso. Obrigado pela contribuição!", "sucesso");
        await carregarFeedbacks();
    } catch (erro) {
        mostrarRetorno(erro.message || "Não foi possível enviar seu feedback.", "erro");
    } finally {
        botao.disabled = false;
        rotuloBotao.textContent = "Enviar feedback";
    }
}

function inicializar() {
    if (!obterToken()) {
        mostrarAcessoNegado("Faça login para enviar e acompanhar seus feedbacks.");
        return;
    }
    avisoAcesso.hidden = true;
    conteudo.hidden = false;
    sincronizarCategoria();
    atualizarContador();
    carregarFeedbacks();
}

for (const opcao of opcoesCategoria) {
    opcao.addEventListener("change", () => {
        sincronizarCategoria();
        if (retorno.classList.contains("erro")) mostrarRetorno("");
    });
}
mensagem.addEventListener("input", atualizarContador);
formulario.addEventListener("submit", enviarFeedback);
atualizar.addEventListener("click", carregarFeedbacks);
inicializar();
