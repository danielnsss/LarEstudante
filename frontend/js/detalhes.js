
const estado = document.getElementById("estado-detalhes");
const conteudo = document.getElementById("conteudo-detalhes");

const imagemPrincipal = document.getElementById("imagem-principal");
const semImagens = document.getElementById("sem-imagens");
const miniaturas = document.getElementById("miniaturas");

const formatadorPreco = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL"
});


function definirTexto(id, texto) {
    document.getElementById(id).textContent = texto;
}


function obterIdDaUrl() {
    const valor = new URLSearchParams(window.location.search).get("id");

    if (!/^[1-9][0-9]*$/.test(valor ?? "")) {
        return null;
    }

    return Number(valor);
}


function selecionarImagem(url, titulo, botaoAtivo) {
    imagemPrincipal.src = url;
    imagemPrincipal.alt = `Foto de ${titulo}`;

    for (const botao of miniaturas.children) {
        botao.setAttribute(
            "aria-pressed",
            String(botao === botaoAtivo)
        );
    }
}


function montarGaleria(republica) {
    const titulo = republica.titulo ?? "república";

    const urls = (republica.imagens ?? [])
        .map(item => item?.url)
        .filter(Boolean);

    miniaturas.replaceChildren();

    if (urls.length === 0) {
        imagemPrincipal.hidden = true;
        semImagens.hidden = false;
        return;
    }

    semImagens.hidden = true;
    imagemPrincipal.hidden = false;

    urls.forEach((url, indice) => {
        const botao = document.createElement("button");
        botao.type = "button";
        botao.className = "detalhes-miniatura";
        botao.setAttribute(
            "aria-label",
            `Mostrar foto ${indice + 1} de ${urls.length}`
        );

        const imagem = document.createElement("img");
        imagem.src = url;
        imagem.alt = "";
        imagem.loading = "lazy";

        botao.appendChild(imagem);

        botao.addEventListener("click", () => {
            selecionarImagem(url, titulo, botao);
        });

        miniaturas.appendChild(botao);
    });

    // Com uma única foto não há o que escolher.
    miniaturas.hidden = urls.length === 1;

    selecionarImagem(urls[0], titulo, miniaturas.firstElementChild);
}


function exibirRepublica(republica) {
    definirTexto(
        "detalhe-vagas",
        `${republica.vagas_disponiveis} vaga(s) disponível(is)`
    );

    definirTexto(
        "detalhe-titulo",
        republica.titulo ?? "República sem título"
    );

    definirTexto(
        "detalhe-preco",
        Number.isFinite(Number(republica.preco))
            ? `${formatadorPreco.format(Number(republica.preco))} / mês`
            : "Preço não informado"
    );

    definirTexto(
        "detalhe-localizacao",
        republica.localizacao ?? "Não informada"
    );

    definirTexto(
        "detalhe-genero",
        republica.genero_republica ?? "Não informado"
    );

    definirTexto(
        "detalhe-moradores",
        String(republica.numero_moradores ?? "Não informado")
    );

    const comodidades = (republica.comodidades ?? [])
        .map(item => item?.nome)
        .filter(Boolean);

    definirTexto(
        "detalhe-comodidades",
        comodidades.length
            ? comodidades.join(", ")
            : "Nenhuma comodidade informada"
    );

    definirTexto(
        "detalhe-descricao",
        republica.descricao || "O locador não incluiu uma descrição."
    );

    document.title = `${republica.titulo} — LarEstudante`;

    montarGaleria(republica);

    estado.hidden = true;
    conteudo.hidden = false;
}


async function carregar() {
    const id = obterIdDaUrl();

    if (id === null) {
        estado.textContent = "Anúncio inválido.";
        return;
    }

    try {
        const resposta = await fetch(`/republicas/${id}`, {
            headers: { Accept: "application/json" }
        });

        if (resposta.status === 404) {
            estado.textContent = "República não encontrada.";
            return;
        }

        if (!resposta.ok) {
            throw new Error(`HTTP ${resposta.status}`);
        }

        exibirRepublica(await resposta.json());

    } catch (erro) {
        console.error(erro);
        estado.textContent =
            "Não foi possível carregar o anúncio. Tente novamente.";
    }
}


carregar();
