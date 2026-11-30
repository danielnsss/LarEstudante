
import base64

import pytest
from sqlalchemy import select

from app.core import storage
from app.modules.imagens.models import ImagemRepublica

PNG_VALIDO = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk"
    "YPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="
)
JPEG_VALIDO = b"\xff\xd8\xff\xe0" + b"\x00" * 64
WEBP_VALIDO = b"RIFF" + b"\x24\x00\x00\x00" + b"WEBP" + b"VP8 " + b"\x00" * 32

LIMITE_BYTES = 5 * 1024 * 1024


def criar_conta_e_token(cliente, email, tipo):
    cadastro = cliente.post(
        "/usuarios",
        json={
            "nome": "Usuario de Teste",
            "email": email,
            "senha": "Teste1234!",
            "tipo": tipo
        }
    )

    assert cadastro.status_code == 201

    login = cliente.post(
        "/login",
        json={
            "email": email,
            "senha": "Teste1234!"
        }
    )

    assert login.status_code == 200

    return {
        "Authorization": f"Bearer {login.json()['access_token']}"
    }


def criar_republica(cliente, headers):
    resposta = cliente.post(
        "/republicas",
        json={
            "titulo": "República Universitária Centro",
            "descricao": "Moradia estudantil em Picos.",
            "preco": "650.00",
            "localizacao": "Picos - PI",
            "genero_republica": "mista",
            "numero_moradores": 3,
            "vagas_disponiveis": 2,
            "comodidades": ["wi-fi"]
        },
        headers=headers
    )

    assert resposta.status_code == 201

    return resposta.json()["id"]


def enviar(cliente, republica_id, headers, conteudo=PNG_VALIDO,
           nome="foto.png", tipo="image/png"):
    return cliente.post(
        f"/republicas/{republica_id}/imagens",
        files={"arquivo": (nome, conteudo, tipo)},
        headers=headers
    )


def arquivos_salvos():
    return sorted(
        item.name
        for item in storage.obter_diretorio_upload().iterdir()
    )


def preparar_locador(cliente, email="locador@example.com"):
    headers = criar_conta_e_token(cliente, email, "locador")
    republica_id = criar_republica(cliente, headers)

    return headers, republica_id


def test_locador_envia_imagem_valida_e_ela_e_exibida(cliente_api):
    cliente, _ = cliente_api
    headers, republica_id = preparar_locador(cliente)

    resposta = enviar(cliente, republica_id, headers)

    assert resposta.status_code == 201

    dados = resposta.json()

    assert dados["url"].startswith("/imagens/")
    assert dados["url"].endswith(".png")
    assert "foto" not in dados["url"]

    arquivo = cliente.get(dados["url"])

    assert arquivo.status_code == 200
    assert arquivo.headers["content-type"] == "image/png"
    assert arquivo.headers["x-content-type-options"] == "nosniff"
    assert arquivo.content == PNG_VALIDO


def test_imagem_aparece_em_listagem_detalhes_e_minhas(cliente_api):
    cliente, _ = cliente_api
    headers, republica_id = preparar_locador(cliente)

    url = enviar(cliente, republica_id, headers).json()["url"]

    detalhe = cliente.get(f"/republicas/{republica_id}").json()
    busca = cliente.get("/republicas").json()
    minhas = cliente.get(
        "/republicas/minhas",
        headers=headers
    ).json()

    assert [i["url"] for i in detalhe["imagens"]] == [url]
    assert [i["url"] for i in busca[0]["imagens"]] == [url]
    assert [i["url"] for i in minhas[0]["imagens"]] == [url]


def test_republica_sem_imagens_retorna_lista_vazia(cliente_api):
    cliente, _ = cliente_api
    _, republica_id = preparar_locador(cliente)

    detalhe = cliente.get(f"/republicas/{republica_id}").json()

    assert detalhe["imagens"] == []


@pytest.mark.parametrize(
    "conteudo, nome, tipo, extensao",
    [
        (JPEG_VALIDO, "foto.jpg", "image/jpeg", ".jpg"),
        (JPEG_VALIDO, "foto.jpeg", "image/jpeg", ".jpg"),
        (PNG_VALIDO, "foto.png", "image/png", ".png"),
        (WEBP_VALIDO, "foto.webp", "image/webp", ".webp"),
    ]
)
def test_formatos_permitidos(cliente_api, conteudo, nome, tipo, extensao):
    cliente, _ = cliente_api
    headers, republica_id = preparar_locador(cliente)

    resposta = enviar(
        cliente, republica_id, headers,
        conteudo=conteudo, nome=nome, tipo=tipo
    )

    assert resposta.status_code == 201
    assert resposta.json()["url"].endswith(extensao)

    arquivo = cliente.get(resposta.json()["url"])

    assert arquivo.status_code == 200
    assert arquivo.headers["content-type"] == tipo


def test_imagens_persistem_no_banco_e_no_disco(cliente_api):
    cliente, fabrica_sessao = cliente_api
    headers, republica_id = preparar_locador(cliente)

    url = enviar(cliente, republica_id, headers).json()["url"]
    nome = url.rsplit("/", 1)[1]

    # Nova sessão e novo acesso ao diretório simulam a leitura
    # dos dados depois de reiniciar a aplicação.
    with fabrica_sessao() as db:
        imagem = db.scalar(select(ImagemRepublica))

        assert imagem is not None
        assert imagem.caminho == nome
        assert imagem.republica_id == republica_id

    assert arquivos_salvos() == [nome]


def test_outro_locador_nao_adiciona_imagem(cliente_api):
    cliente, _ = cliente_api
    _, republica_id = preparar_locador(cliente)

    outro = criar_conta_e_token(
        cliente, "outro@example.com", "locador"
    )

    resposta = enviar(cliente, republica_id, outro)

    assert resposta.status_code == 403
    assert arquivos_salvos() == []


def test_outro_locador_nao_remove_imagem(cliente_api):
    cliente, _ = cliente_api
    headers, republica_id = preparar_locador(cliente)

    imagem = enviar(cliente, republica_id, headers).json()

    outro = criar_conta_e_token(
        cliente, "outro@example.com", "locador"
    )

    resposta = cliente.delete(
        f"/republicas/{republica_id}/imagens/{imagem['id']}",
        headers=outro
    )

    assert resposta.status_code == 403
    assert len(arquivos_salvos()) == 1
    assert cliente.get(imagem["url"]).status_code == 200


def test_estudante_nao_envia_imagem(cliente_api):
    cliente, _ = cliente_api
    _, republica_id = preparar_locador(cliente)

    estudante = criar_conta_e_token(
        cliente, "estudante@example.com", "estudante"
    )

    resposta = enviar(cliente, republica_id, estudante)

    assert resposta.status_code == 403


def test_envio_e_exclusao_exigem_autenticacao(cliente_api):
    cliente, _ = cliente_api
    headers, republica_id = preparar_locador(cliente)

    imagem = enviar(cliente, republica_id, headers).json()

    envio = cliente.post(
        f"/republicas/{republica_id}/imagens",
        files={"arquivo": ("foto.png", PNG_VALIDO, "image/png")}
    )
    exclusao = cliente.delete(
        f"/republicas/{republica_id}/imagens/{imagem['id']}"
    )

    assert envio.status_code == 401
    assert exclusao.status_code == 401


def test_envio_para_republica_inexistente(cliente_api):
    cliente, _ = cliente_api
    headers = criar_conta_e_token(
        cliente, "locador@example.com", "locador"
    )

    resposta = enviar(cliente, 999999, headers)

    assert resposta.status_code == 404


def test_rejeita_conteudo_que_nao_e_imagem(cliente_api):
    cliente, _ = cliente_api
    headers, republica_id = preparar_locador(cliente)

    # Nome e MIME de imagem, mas o conteúdo é um script.
    resposta = enviar(
        cliente, republica_id, headers,
        conteudo=b"<script>alert(1)</script>",
        nome="foto.png",
        tipo="image/png"
    )

    assert resposta.status_code == 415
    assert arquivos_salvos() == []


@pytest.mark.parametrize(
    "conteudo, nome, tipo",
    [
        (b"GIF89a" + b"\x00" * 32, "foto.gif", "image/gif"),
        (PNG_VALIDO, "foto.svg", "image/png"),
        (PNG_VALIDO, "foto.png", "text/html"),
        (PNG_VALIDO, "foto.png", "image/jpeg"),
        (PNG_VALIDO, "foto.php", "image/png"),
    ]
)
def test_rejeita_tipo_extensao_ou_mime_invalidos(
    cliente_api, conteudo, nome, tipo
):
    cliente, _ = cliente_api
    headers, republica_id = preparar_locador(cliente)

    resposta = enviar(
        cliente, republica_id, headers,
        conteudo=conteudo, nome=nome, tipo=tipo
    )

    assert resposta.status_code == 415
    assert arquivos_salvos() == []


def test_rejeita_arquivo_vazio(cliente_api):
    cliente, _ = cliente_api
    headers, republica_id = preparar_locador(cliente)

    resposta = enviar(
        cliente, republica_id, headers, conteudo=b""
    )

    assert resposta.status_code in (415, 422)
    assert arquivos_salvos() == []


def test_rejeita_arquivo_acima_de_5_mb(cliente_api):
    cliente, _ = cliente_api
    headers, republica_id = preparar_locador(cliente)

    grande = PNG_VALIDO + b"\x00" * LIMITE_BYTES

    resposta = enviar(cliente, republica_id, headers, conteudo=grande)

    assert resposta.status_code == 413
    assert arquivos_salvos() == []


def test_aceita_arquivo_no_limite_de_5_mb(cliente_api):
    cliente, _ = cliente_api
    headers, republica_id = preparar_locador(cliente)

    no_limite = PNG_VALIDO + b"\x00" * (LIMITE_BYTES - len(PNG_VALIDO))

    resposta = enviar(cliente, republica_id, headers, conteudo=no_limite)

    assert resposta.status_code == 201


def test_limite_de_cinco_imagens_por_anuncio(cliente_api):
    cliente, _ = cliente_api
    headers, republica_id = preparar_locador(cliente)

    for _ in range(5):
        assert enviar(cliente, republica_id, headers).status_code == 201

    sexta = enviar(cliente, republica_id, headers)

    assert sexta.status_code == 409
    assert len(arquivos_salvos()) == 5


def test_nomes_de_arquivo_sao_gerados_pelo_servidor(cliente_api):
    cliente, _ = cliente_api
    headers, republica_id = preparar_locador(cliente)

    urls = {
        enviar(
            cliente, republica_id, headers,
            nome="../../etc/passwd.png"
        ).json()["url"]
        for _ in range(2)
    }

    assert len(urls) == 2

    for url in urls:
        nome = url.rsplit("/", 1)[1]

        assert "passwd" not in nome
        assert len(nome) == 36


def test_exclui_imagem_remove_registro_e_arquivo(cliente_api):
    cliente, fabrica_sessao = cliente_api
    headers, republica_id = preparar_locador(cliente)

    imagem = enviar(cliente, republica_id, headers).json()

    resposta = cliente.delete(
        f"/republicas/{republica_id}/imagens/{imagem['id']}",
        headers=headers
    )

    assert resposta.status_code == 204
    assert arquivos_salvos() == []
    assert cliente.get(imagem["url"]).status_code == 404
    assert cliente.get(
        f"/republicas/{republica_id}"
    ).json()["imagens"] == []

    with fabrica_sessao() as db:
        assert db.scalar(select(ImagemRepublica)) is None


def test_exclui_imagem_inexistente_ou_de_outro_anuncio(cliente_api):
    cliente, _ = cliente_api
    headers, primeira_id = preparar_locador(cliente)
    segunda_id = criar_republica(cliente, headers)

    imagem = enviar(cliente, primeira_id, headers).json()

    inexistente = cliente.delete(
        f"/republicas/{primeira_id}/imagens/999999",
        headers=headers
    )
    outro_anuncio = cliente.delete(
        f"/republicas/{segunda_id}/imagens/{imagem['id']}",
        headers=headers
    )

    assert inexistente.status_code == 404
    assert outro_anuncio.status_code == 404
    assert len(arquivos_salvos()) == 1


def test_excluir_anuncio_remove_registros_e_arquivos(cliente_api):
    cliente, fabrica_sessao = cliente_api
    headers, republica_id = preparar_locador(cliente)

    enviar(cliente, republica_id, headers)
    enviar(cliente, republica_id, headers, conteudo=JPEG_VALIDO,
           nome="foto.jpg", tipo="image/jpeg")

    assert len(arquivos_salvos()) == 2

    resposta = cliente.delete(
        f"/republicas/{republica_id}",
        headers=headers
    )

    assert resposta.status_code == 204
    assert arquivos_salvos() == []

    with fabrica_sessao() as db:
        assert db.scalar(select(ImagemRepublica)) is None


@pytest.mark.parametrize(
    "nome",
    [
        "..%2F..%2Fetc%2Fpasswd",
        "arquivo.html",
        "inexistente.png",
        "0123456789abcdef0123456789abcdef.png",
    ]
)
def test_acesso_a_arquivos_invalidos_retorna_404(cliente_api, nome):
    cliente, _ = cliente_api

    assert cliente.get(f"/imagens/{nome}").status_code == 404
