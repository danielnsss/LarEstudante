import { consultarPerfil, obterToken, requisitarJson } from "./autenticacao.js";

const elemento = id => document.getElementById(id);
const token = obterToken();
let perfil = null;
let haDestinatarios = false;
let enviando = false;
const nomesDestinatarios = new Map();
const grupoEstrelas = elemento("avaliacao-estrelas");
const opcoesNota = [...grupoEstrelas.querySelectorAll('input[name="nota"]')];
const abas = [...document.querySelectorAll(".av-aba")];

function notaSelecionada() {
    return Number(opcoesNota.find(opcao => opcao.checked)?.value ?? 0);
}

function pintarEstrelas(valor) {
    for (const opcao of opcoesNota) {
        const acesa = Number(opcao.value) <= valor;
        const rotulo = opcao.closest("label");
        rotulo.classList.toggle("acesa", acesa);
        rotulo.querySelector("span").textContent = acesa ? "★" : "☆";
    }
    elemento("nota-descricao").textContent = valor
        ? `${valor} de 5 ${valor === 1 ? "estrela selecionada" : "estrelas selecionadas"}`
        : "Selecione uma nota de 1 a 5 estrelas";
}

for (const opcao of opcoesNota) {
    opcao.addEventListener("change", () => pintarEstrelas(notaSelecionada()));
    opcao.closest("label").addEventListener("pointerenter", evento => {
        if (evento.pointerType === "mouse") pintarEstrelas(Number(opcao.value));
    });
}
grupoEstrelas.addEventListener("pointerleave", () => pintarEstrelas(notaSelecionada()));
pintarEstrelas(0);

function selecionarAba(alvo, focar = false) {
    for (const aba of abas) {
        const ativa = aba.dataset.alvo === alvo;
        aba.setAttribute("aria-selected", String(ativa));
        aba.tabIndex = ativa ? 0 : -1;
        elemento(`av-painel-${aba.dataset.alvo}`).hidden = !ativa;
        if (ativa && focar) aba.focus();
    }
}
for (const [indice, aba] of abas.entries()) {
    aba.addEventListener("click", () => selecionarAba(aba.dataset.alvo));
    aba.addEventListener("keydown", evento => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(evento.key)) return;
        evento.preventDefault();
        let proxima = indice;
        if (evento.key === "ArrowRight") proxima = (indice + 1) % abas.length;
        if (evento.key === "ArrowLeft") proxima = (indice - 1 + abas.length) % abas.length;
        if (evento.key === "Home") proxima = 0;
        if (evento.key === "End") proxima = abas.length - 1;
        selecionarAba(abas[proxima].dataset.alvo, true);
    });
}
selecionarAba("recebidas");

function mostrarRetorno(id, mensagem, erro = false) {
    const campo = elemento(id);
    campo.textContent = mensagem;
    campo.dataset.erro = String(erro);
}

async function carregarDestinatarios() {
    const seletor = elemento("destinatario");
    const pessoas = await requisitarJson("/avaliacoes/destinatarios", { token });
    const perfilDestino = perfil.tipo === "estudante" ? "locador" : "estudante";
    const contagem = new Map();

    for (const pessoa of pessoas) {
        contagem.set(pessoa.nome, (contagem.get(pessoa.nome) ?? 0) + 1);
    }

    seletor.replaceChildren(new Option(
        pessoas.length ? `Selecione um ${perfilDestino}` : `Nenhum ${perfilDestino} disponível para avaliação`,
        ""
    ));
    nomesDestinatarios.clear();
    for (const pessoa of pessoas) {
        const nome = contagem.get(pessoa.nome) > 1
            ? `${pessoa.nome} (conta ${pessoa.id})`
            : pessoa.nome;
        nomesDestinatarios.set(pessoa.id, nome);
        seletor.add(new Option(nome, String(pessoa.id)));
    }

    haDestinatarios = pessoas.length > 0;
    seletor.disabled = !haDestinatarios;
    elemento("enviar").disabled = !haDestinatarios;
    elemento("av-ajuda-destinatario").textContent = haDestinatarios
        ? `Escolha um ${perfilDestino} na lista para registrar sua avaliação.`
        : `Não há ${perfilDestino}s disponíveis para avaliação no momento.`;
}

function criarElemento(tag, classe, texto) {
    const novo = document.createElement(tag);
    if (classe) novo.className = classe;
    if (texto !== undefined) novo.textContent = texto;
    return novo;
}

function dataLegivel(valor) {
    const data = new Date(valor);
    if (!Number.isFinite(data.getTime())) return "";
    return data.toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
}

function mostrarLista(id, avaliacoes, saoRecebidas) {
    const lista = elemento(id);
    lista.replaceChildren();

    if (!avaliacoes.length) {
        const vazio = criarElemento("li", "av-item-vazio");
        vazio.append(
            criarElemento("span", "av-vazio-icone", "☆"),
            criarElemento("strong", "av-vazio-titulo", saoRecebidas ? "Ainda não há avaliações recebidas" : "Nenhuma avaliação enviada por enquanto"),
            criarElemento("span", "av-vazio-descricao", saoRecebidas
                ? "Quando alguém avaliar sua experiência, a avaliação aparecerá aqui."
                : "As avaliações que você publicar aparecerão neste espaço.")
        );
        lista.append(vazio);
        return;
    }

    for (const avaliacao of avaliacoes) {
        const item = criarElemento("li", "av-item");
        const nome = saoRecebidas
            ? nomesDestinatarios.get(avaliacao.autor_id)
            : nomesDestinatarios.get(avaliacao.avaliado_id);
        const descricao = saoRecebidas ? `De ${nome ?? "usuário cadastrado"}` : `Para ${nome ?? "usuário cadastrado"}`;
        const resumo = criarElemento("div", "av-resumo");
        const notaNumero = Math.max(0, Math.min(5, Number(avaliacao.nota) || 0));
        const nota = criarElemento("span", "av-nota", "★".repeat(notaNumero) + "☆".repeat(5 - notaNumero));
        nota.setAttribute("aria-label", `Nota ${notaNumero} de 5`);
        nota.title = `Nota ${notaNumero} de 5`;
        resumo.append(criarElemento("strong", "", descricao), nota);

        const comentario = criarElemento("p", "av-comentario", avaliacao.comentario ?? "");
        const data = criarElemento("time", "av-data", dataLegivel(avaliacao.criado_em));
        if (avaliacao.criado_em) data.dateTime = avaliacao.criado_em;
        item.append(resumo, comentario, data);
        lista.append(item);
    }
}

async function carregarListas() {
    const atualizar = elemento("atualizar-avaliacoes");
    atualizar.disabled = true;
    mostrarRetorno("estado-listas", "Atualizando avaliações...");
    try {
        const [feitas, recebidas] = await Promise.all([
            requisitarJson("/avaliacoes/minhas", { token }),
            requisitarJson(`/usuarios/${perfil.id}/avaliacoes`, { token })
        ]);
        mostrarLista("feitas", feitas, false);
        mostrarLista("recebidas", recebidas, true);

        elemento("av-total-feitas").textContent = String(feitas.length);
        elemento("av-total-recebidas").textContent = String(recebidas.length);
        elemento("av-contagem-feitas").textContent = String(feitas.length);
        elemento("av-contagem-recebidas").textContent = String(recebidas.length);
        const media = recebidas.length
            ? recebidas.reduce((total, atual) => total + Number(atual.nota || 0), 0) / recebidas.length
            : null;
        elemento("av-media-recebidas").textContent = media === null
            ? "—"
            : media.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
        mostrarRetorno("estado-listas", "");
    } catch (erro) {
        mostrarRetorno("estado-listas", `Não foi possível carregar as avaliações: ${erro.message}`, true);
    } finally {
        atualizar.disabled = false;
    }
}

elemento("atualizar-avaliacoes").addEventListener("click", carregarListas);

async function iniciar() {
    if (!token) {
        elemento("sessao").textContent = "Entre na sua conta para escrever e consultar avaliações.";
        elemento("entrar").hidden = false;
        return;
    }
    try {
        perfil = await consultarPerfil(token);
        elemento("sessao").textContent = `${perfil.nome} · ${perfil.tipo}`;
        elemento("conteudo").hidden = false;
    } catch (erro) {
        elemento("sessao").textContent = `Não foi possível identificar sua conta: ${erro.message}`;
        elemento("entrar").hidden = false;
        return;
    }

    try {
        await carregarDestinatarios();
    } catch (erro) {
        elemento("destinatario").replaceChildren(new Option("Não foi possível carregar os destinatários", ""));
        elemento("destinatario").disabled = true;
        elemento("enviar").disabled = true;
        mostrarRetorno("mensagem", `Erro ao carregar destinatários: ${erro.message}`, true);
    }
    await carregarListas();
}

elemento("form-avaliacao").addEventListener("submit", async evento => {
    evento.preventDefault();
    if (enviando || !haDestinatarios) return;
    const form = evento.currentTarget;
    const botao = elemento("enviar");
    const destino = Number(elemento("destinatario").value);
    const nota = notaSelecionada();
    const comentario = elemento("comentario").value.trim();

    if (!Number.isInteger(destino) || destino <= 0) {
        mostrarRetorno("mensagem", "Selecione a pessoa que deseja avaliar.", true);
        elemento("destinatario").focus();
        return;
    }
    if (nota < 1 || nota > 5) {
        mostrarRetorno("mensagem", "Escolha uma nota de 1 a 5 estrelas.", true);
        return;
    }
    if (!comentario) {
        mostrarRetorno("mensagem", "Escreva um comentário antes de enviar.", true);
        elemento("comentario").focus();
        return;
    }

    enviando = true;
    botao.disabled = true;
    botao.textContent = "Publicando avaliação...";
    mostrarRetorno("mensagem", "Enviando avaliação...");
    try {
        await requisitarJson("/avaliacoes", {
            method: "POST",
            token,
            body: { avaliado_id: destino, nota, comentario }
        });
        form.reset();
        pintarEstrelas(0);
        mostrarRetorno("mensagem", "Avaliação publicada com sucesso!");
        await carregarListas();
        selecionarAba("feitas");
    } catch (erro) {
        mostrarRetorno("mensagem", `Não foi possível publicar: ${erro.message}`, true);
    } finally {
        enviando = false;
        botao.disabled = !haDestinatarios;
        botao.innerHTML = '<span aria-hidden="true">➤</span> Publicar avaliação';
    }
});

iniciar();
