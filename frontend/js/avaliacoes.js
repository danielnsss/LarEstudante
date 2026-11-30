import { consultarPerfil, obterToken, requisitarJson } from "./autenticacao.js";

const elemento = id => document.getElementById(id);
const token = obterToken();
let perfil;

const nomesDestinatarios = new Map();
const grupoEstrelas = elemento("avaliacao-estrelas");
const opcoesNota = [...grupoEstrelas.querySelectorAll("input[name=nota]")];

function notaSelecionada() {
    return Number(opcoesNota.find(opcao => opcao.checked)?.value || 0);
}

function pintarEstrelas(valor) {
    for (const opcao of opcoesNota) {
        const acesa = Number(opcao.value) <= valor;
        const label = opcao.closest("label");
        label.classList.toggle("acesa", acesa);
        label.querySelector("span").textContent = acesa ? "★" : "☆";
    }
    elemento("nota-descricao").textContent = valor
        ? `${valor} de 5 ${valor === 1 ? "estrela selecionada" : "estrelas"}`
        : "Escolha de 1 a 5 estrelas";
}

for (const opcao of opcoesNota) {
    opcao.addEventListener("change", () => pintarEstrelas(notaSelecionada()));
    opcao.closest("label").addEventListener("pointerenter", evento => {
        if (evento.pointerType === "mouse") pintarEstrelas(Number(opcao.value));
    });
}
grupoEstrelas.addEventListener("pointerleave", () => pintarEstrelas(notaSelecionada()));
pintarEstrelas(0);

async function carregarDestinatarios() {
    const seletor = elemento("destinatario");
    const pessoas = await requisitarJson("/avaliacoes/destinatarios", { token });
    const perfilDestino = perfil.tipo === "estudante" ? "locador" : "estudante";
    const contagem = new Map();

    for (const pessoa of pessoas) {
        contagem.set(pessoa.nome, (contagem.get(pessoa.nome) || 0) + 1);
    }

    seletor.replaceChildren(new Option(
        pessoas.length ? `Escolha um ${perfilDestino}` : `Nenhum ${perfilDestino} cadastrado`,
        ""
    ));

    for (const pessoa of pessoas) {
        const nome = contagem.get(pessoa.nome) > 1
            ? `${pessoa.nome} (conta ${pessoa.id})`
            : pessoa.nome;
        nomesDestinatarios.set(pessoa.id, nome);
        seletor.add(new Option(nome, String(pessoa.id)));
    }

    seletor.disabled = pessoas.length === 0;
    elemento("enviar").disabled = pessoas.length === 0;
}

function mostrarLista(id, avaliacoes, recebidas) {
    const lista = elemento(id);
    lista.replaceChildren();

    if (avaliacoes.length === 0) {
        const item = document.createElement("li");
        item.textContent = recebidas
            ? "Você ainda não recebeu avaliações."
            : "Você ainda não escreveu avaliações.";
        lista.append(item);
        return;
    }

    for (const avaliacao of avaliacoes) {
        const item = document.createElement("li");
        const pessoa = recebidas
            ? `De ${nomesDestinatarios.get(avaliacao.autor_id) ?? "usuário cadastrado"}`
            : `Para ${nomesDestinatarios.get(avaliacao.avaliado_id) ?? "usuário cadastrado"}`;
        const resumo = document.createElement("div");
        resumo.className = "av-resumo";

        const identificacao = document.createElement("strong");
        identificacao.textContent = pessoa;

        const nota = document.createElement("span");
        nota.className = "av-nota";
        nota.textContent = "★".repeat(avaliacao.nota) + "☆".repeat(5 - avaliacao.nota);
        nota.setAttribute("aria-label", `Nota ${avaliacao.nota} de 5`);
        nota.title = `Nota ${avaliacao.nota} de 5`;

        const comentario = document.createElement("p");
        comentario.className = "av-comentario";
        comentario.textContent = avaliacao.comentario;

        const data = document.createElement("time");
        data.className = "av-data";
        data.dateTime = avaliacao.criado_em;
        data.textContent = new Date(avaliacao.criado_em).toLocaleDateString(
            "pt-BR", { day: "numeric", month: "long", year: "numeric" }
        );

        resumo.append(identificacao, nota);
        item.append(resumo, comentario, data);
        lista.append(item);
    }
}

async function carregarListas() {
    const estado = elemento("estado-listas");
    estado.textContent = "Carregando avaliações…";
    try {
        const [feitas, recebidas] = await Promise.all([
            requisitarJson("/avaliacoes/minhas", { token }),
            requisitarJson(`/usuarios/${perfil.id}/avaliacoes`, { token }),
        ]);
        mostrarLista("feitas", feitas, false);
        mostrarLista("recebidas", recebidas, true);
        estado.textContent = "";
    } catch (erro) {
        estado.textContent = `Falha ao carregar as avaliações: ${erro.message}`;
    }
}

async function iniciar() {
    if (!token) {
        elemento("sessao").textContent = "Entre para escrever e consultar avaliações.";
        elemento("entrar").hidden = false;
        return;
    }
    try {
        perfil = await consultarPerfil(token);
        await carregarDestinatarios();
        elemento("sessao").textContent = `${perfil.nome} · ${perfil.tipo}`;
        elemento("conteudo").hidden = false;
        await carregarListas();
    } catch (erro) {
        elemento("sessao").textContent = erro.message;
        elemento("entrar").hidden = false;
    }
}

elemento("form-avaliacao").addEventListener("submit", async evento => {
    evento.preventDefault();
    const form = evento.currentTarget;
    const botao = elemento("enviar");
    const mensagem = elemento("mensagem");
    const comentario = elemento("comentario").value.trim();

    if (!comentario) {
        mensagem.textContent = "Escreva um comentário antes de enviar.";
        elemento("comentario").focus();
        return;
    }

    botao.disabled = true;
    mensagem.textContent = "Enviando avaliação…";
    try {
        await requisitarJson("/avaliacoes", {
            method: "POST",
            token,
            body: {
                avaliado_id: Number(elemento("destinatario").value),
                nota: notaSelecionada(),
                comentario,
            },
        });
        form.reset();
        pintarEstrelas(0);
        mensagem.textContent = "Avaliação enviada.";
        await carregarListas();
    } catch (erro) {
        mensagem.textContent = erro.message;
    } finally {
        botao.disabled = false;
    }
});

iniciar();


