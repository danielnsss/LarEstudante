
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.modules.imagens.models import ImagemRepublica


def buscar_imagem(
    db: Session,
    republica_id: int,
    imagem_id: int
) -> ImagemRepublica | None:
    consulta = select(ImagemRepublica).where(
        ImagemRepublica.id == imagem_id,
        ImagemRepublica.republica_id == republica_id
    )

    return db.scalar(consulta)


def criar_imagem(
    db: Session,
    republica_id: int,
    caminho: str
) -> ImagemRepublica:
    imagem = ImagemRepublica(
        republica_id=republica_id,
        caminho=caminho
    )

    db.add(imagem)

    try:
        db.commit()
        db.refresh(imagem)
    except SQLAlchemyError:
        db.rollback()
        raise

    return imagem


def excluir_imagem(
    db: Session,
    imagem: ImagemRepublica
) -> None:
    try:
        db.delete(imagem)
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise
