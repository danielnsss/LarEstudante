
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.dependencies import obter_usuario_atual
from app.database.session import get_db
from app.modules.feedbacks import service
from app.modules.feedbacks.schemas import (
    FeedbackCriar,
    FeedbackResposta
)
from app.modules.usuarios.models import Usuario

router = APIRouter(
    prefix="/feedbacks",
    tags=["Feedbacks"]
)


@router.post(
    "",
    response_model=FeedbackResposta,
    status_code=status.HTTP_201_CREATED
)
def enviar_feedback(
    dados: FeedbackCriar,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(obter_usuario_atual)
):
    return service.enviar_feedback(
        db,
        dados,
        usuario
    )


@router.get(
    "/meus",
    response_model=list[FeedbackResposta]
)
def listar_meus_feedbacks(
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(obter_usuario_atual)
):
    return service.listar_meus_feedbacks(
        db,
        usuario
    )
