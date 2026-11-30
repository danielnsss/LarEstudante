import pytest


def criar_conta(cliente, nome, tipo):
    email = f"{nome}@example.com"
    senha = "Teste1234!"
    cadastro = cliente.post("/usuarios", json={
        "nome": nome,
        "email": email,
        "senha": senha,
        "tipo": tipo,
    })
    assert cadastro.status_code == 201, cadastro.text

    login = cliente.post("/login", json={"email": email, "senha": senha})
    assert login.status_code == 200, login.text
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    return cadastro.json()["id"], headers


def dados_avaliacao(destinatario, nota=5):
    return {
        "avaliado_id": destinatario,
        "nota": nota,
        "comentario": "Respondeu todas as perguntas sobre a vaga.",
    }


def test_avaliacao_aparece_nas_duas_consultas(cliente_api):
    cliente, _ = cliente_api
    estudante, login_estudante = criar_conta(cliente, "davi", "estudante")
    locador, login_locador = criar_conta(cliente, "bruno", "locador")
    dados = dados_avaliacao(locador)

    envio = cliente.post("/avaliacoes", json=dados, headers=login_estudante)
    assert envio.status_code == 201, envio.text
    registro = envio.json()
    assert registro["autor_id"] == estudante
    assert registro["avaliado_id"] == locador
    assert registro["nota"] == 5
    assert registro["comentario"] == dados["comentario"]

    feitas = cliente.get("/avaliacoes/minhas", headers=login_estudante)
    recebidas = cliente.get(f"/usuarios/{locador}/avaliacoes", headers=login_locador)
    assert feitas.status_code == recebidas.status_code == 200
    assert feitas.json() == recebidas.json() == [registro]

    feitas_pelo_locador = cliente.get("/avaliacoes/minhas", headers=login_locador)
    assert feitas_pelo_locador.status_code == 200
    assert feitas_pelo_locador.json() == []


def test_bloqueia_duplicada_e_permite_avaliacao_de_volta(cliente_api):
    cliente, _ = cliente_api
    estudante, login_estudante = criar_conta(cliente, "davi", "estudante")
    locador, login_locador = criar_conta(cliente, "bruno", "locador")

    primeira = cliente.post("/avaliacoes", json=dados_avaliacao(locador), headers=login_estudante)
    repetida = cliente.post("/avaliacoes", json=dados_avaliacao(locador), headers=login_estudante)
    volta = cliente.post("/avaliacoes", json=dados_avaliacao(estudante), headers=login_locador)

    assert primeira.status_code == 201
    assert repetida.status_code == 409
    assert volta.status_code == 201
    assert volta.json()["autor_id"] == locador
    assert volta.json()["avaliado_id"] == estudante


@pytest.mark.parametrize("nota", [0, 6])
def test_rejeita_nota_fora_da_faixa(cliente_api, nota):
    cliente, _ = cliente_api
    _, login = criar_conta(cliente, "davi", "estudante")
    locador, _ = criar_conta(cliente, "bruno", "locador")

    resposta = cliente.post("/avaliacoes", json=dados_avaliacao(locador, nota), headers=login)
    assert resposta.status_code == 422


def test_bloqueia_autoavaliacao(cliente_api):
    cliente, _ = cliente_api
    estudante, login = criar_conta(cliente, "davi", "estudante")

    resposta = cliente.post("/avaliacoes", json=dados_avaliacao(estudante), headers=login)
    assert resposta.status_code == 422


def test_bloqueia_avaliacao_entre_estudantes(cliente_api):
    cliente, _ = cliente_api
    _, login = criar_conta(cliente, "davi", "estudante")
    colega, _ = criar_conta(cliente, "ana", "estudante")

    resposta = cliente.post("/avaliacoes", json=dados_avaliacao(colega), headers=login)
    assert resposta.status_code == 422


def test_exige_login_para_enviar_e_consultar(cliente_api):
    cliente, _ = cliente_api

    assert cliente.post("/avaliacoes", json=dados_avaliacao(1)).status_code == 401
    assert cliente.get("/avaliacoes/minhas").status_code == 401
    assert cliente.get("/usuarios/1/avaliacoes").status_code == 401


def test_destinatarios_por_perfil(cliente_api):
    cliente, _ = cliente_api
    estudante, login_estudante = criar_conta(cliente, "davi", "estudante")
    locador, login_locador = criar_conta(cliente, "bruno", "locador")

    rota = "/avaliacoes/destinatarios"
    assert cliente.get(rota).status_code == 401

    para_estudante = cliente.get(rota, headers=login_estudante)
    assert para_estudante.status_code == 200
    assert para_estudante.json() == [{"id": locador, "nome": "bruno"}]

    para_locador = cliente.get(rota, headers=login_locador)
    assert para_locador.status_code == 200
    assert para_locador.json() == [{"id": estudante, "nome": "davi"}]
