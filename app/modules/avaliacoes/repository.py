from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.modules.avaliacoes.models import Avaliacao


class AvaliacaoDuplicadaError(Exception):
    pass


def salvar(db: Session, avaliacao: Avaliacao) -> Avaliacao:
    autor_id = avaliacao.autor_id
    avaliado_id = avaliacao.avaliado_id
    db.add(avaliacao)

    try:
        db.commit()
    except IntegrityError as erro:
        db.rollback()
        consulta = select(Avaliacao.id).where(
            Avaliacao.autor_id == autor_id,
            Avaliacao.avaliado_id == avaliado_id,
        )
        if db.scalar(consulta) is not None:
            raise AvaliacaoDuplicadaError() from erro
        raise

    db.refresh(avaliacao)
    return avaliacao


def listar_por_autor(db: Session, autor_id: int) -> list[Avaliacao]:
    consulta = (
        select(Avaliacao)
        .where(Avaliacao.autor_id == autor_id)
        .order_by(Avaliacao.criado_em.desc(), Avaliacao.id.desc())
    )
    return list(db.scalars(consulta))


def listar_por_avaliado(db: Session, avaliado_id: int) -> list[Avaliacao]:
    consulta = (
        select(Avaliacao)
        .where(Avaliacao.avaliado_id == avaliado_id)
        .order_by(Avaliacao.criado_em.desc(), Avaliacao.id.desc())
    )
    return list(db.scalars(consulta))


def listar_destinatarios(db: Session, perfil_autor: str):
    from app.modules.usuarios.models import Usuario

    consulta = (
        select(Usuario.id, Usuario.nome)
        .where(Usuario.tipo != perfil_autor)
        .order_by(Usuario.nome, Usuario.id)
    )
    return db.execute(consulta).mappings().all()
