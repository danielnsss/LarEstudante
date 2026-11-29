from fastapi.staticfiles import StaticFiles
from fastapi import Request
from fastapi.responses import JSONResponse

from app.core.exceptions import (
    RepublicaNaoEncontradaError,
    PermissaoNegadaError,
    ConflitoPersistenciaError,
    ImagemNaoEncontradaError,
    ImagemInvalidaError,
    ImagemGrandeDemaisError,
    LimiteImagensError
)

from fastapi import FastAPI, HTTPException
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.modules.usuarios import models as usuarios_models
from app.modules.republicas import models as republicas_models
from app.modules.imagens import models as imagens_models
from app.modules.feedbacks import models as feedbacks_models
from app.api.router import api_router
from app.database.session import engine

app = FastAPI(
    title="LarEstudante API",
    description="Backend da plataforma web LarEstudante",
    version="1.0.0"
)

app.include_router(api_router)


@app.get("/")
def inicio():
    return {
        "mensagem": "API LarEstudante em execução"
    }


@app.get("/saude")
def verificar_banco():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

    except SQLAlchemyError:
        raise HTTPException(
            status_code=503,
            detail="Banco de dados indisponível"
        )

    return {
        "api": "funcionando",
        "banco": "conectado"
    }

@app.exception_handler(RepublicaNaoEncontradaError)
async def tratar_republica_nao_encontrada(
    request: Request,
    erro: RepublicaNaoEncontradaError
):
    return JSONResponse(
        status_code=404,
        content={"detail": str(erro)}
    )


@app.exception_handler(PermissaoNegadaError)
async def tratar_permissao_negada(
    request: Request,
    erro: PermissaoNegadaError
):
    return JSONResponse(
        status_code=403,
        content={"detail": str(erro)}
    )


@app.exception_handler(ConflitoPersistenciaError)
async def tratar_conflito_persistencia(
    request: Request,
    erro: ConflitoPersistenciaError
):
    return JSONResponse(
        status_code=409,
        content={"detail": str(erro)}
    )


def registrar_erro(classe_erro, codigo_http):
    async def tratar(request: Request, erro: Exception):
        return JSONResponse(
            status_code=codigo_http,
            content={"detail": str(erro)}
        )

    app.add_exception_handler(classe_erro, tratar)


registrar_erro(ImagemNaoEncontradaError, 404)
registrar_erro(ImagemInvalidaError, 415)
registrar_erro(ImagemGrandeDemaisError, 413)
registrar_erro(LimiteImagensError, 409)


app.mount(
    "/web",
    StaticFiles(directory="frontend", html=True),
    name="frontend"
)