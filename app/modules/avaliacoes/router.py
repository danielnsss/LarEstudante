from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.dependencies import obter_usuario_atual
from app.database.session import get_db
from app.modules.avaliacoes import service
from app.modules.avaliacoes.repository import AvaliacaoDuplicadaError
from app.modules.avaliacoes.schemas import AvaliacaoCriar, AvaliacaoResposta
from app.modules.usuarios.models import Usuario


router = APIRouter(prefix="/avaliacoes", tags=["Avaliações"])


@router.post("", response_model=AvaliacaoResposta, status_code=status.HTTP_201_CREATED)
def cadastrar_avaliacao(
    dados: AvaliacaoCriar,
    autor: Usuario = Depends(obter_usuario_atual),
    db: Session = Depends(get_db),
):
    try:
        return service.criar_avaliacao(db, autor, dados)
    except service.DestinatarioInexistenteError as erro:
        raise HTTPException(404, "Usuário avaliado não encontrado.") from erro
    except service.AvaliacaoInvalidaError as erro:
        raise HTTPException(422, str(erro)) from erro
    except AvaliacaoDuplicadaError as erro:
        raise HTTPException(409, "Você já avaliou esse usuário.") from erro


@router.get("/minhas", response_model=list[AvaliacaoResposta])
def consultar_minhas_avaliacoes(
    autor: Usuario = Depends(obter_usuario_atual),
    db: Session = Depends(get_db),
):
    return service.listar_feitas(db, autor)


recebidas_router = APIRouter(prefix="/usuarios", tags=["Avaliações"])


@recebidas_router.get("/{usuario_id}/avaliacoes", response_model=list[AvaliacaoResposta])
def consultar_avaliacoes_recebidas(
    usuario_id: int,
    usuario_atual: Usuario = Depends(obter_usuario_atual),
    db: Session = Depends(get_db),
):
    try:
        return service.listar_recebidas(db, usuario_id)
    except service.DestinatarioInexistenteError as erro:
        raise HTTPException(404, "Usuário avaliado não encontrado.") from erro


from app.modules.avaliacoes.repository import listar_destinatarios
from app.modules.avaliacoes.schemas import DestinatarioResposta


@router.get("/destinatarios", response_model=list[DestinatarioResposta])
def consultar_destinatarios(
    autor: Usuario = Depends(obter_usuario_atual),
    db: Session = Depends(get_db),
):
    return listar_destinatarios(db, autor.tipo)
