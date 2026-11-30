from sqlalchemy.orm import Session

from app.modules.avaliacoes import repository
from app.modules.avaliacoes.models import Avaliacao
from app.modules.avaliacoes.schemas import AvaliacaoCriar
from app.modules.usuarios.models import Usuario


class DestinatarioInexistenteError(Exception):
    pass


class AvaliacaoInvalidaError(Exception):
    pass


def criar_avaliacao(
    db: Session, autor: Usuario, dados: AvaliacaoCriar
) -> Avaliacao:
    if autor.id == dados.avaliado_id:
        raise AvaliacaoInvalidaError("Você não pode avaliar a si mesmo.")

    destinatario = db.get(Usuario, dados.avaliado_id)
    if destinatario is None:
        raise DestinatarioInexistenteError()

    if autor.tipo == destinatario.tipo:
        raise AvaliacaoInvalidaError(
            "A avaliação deve ocorrer entre um estudante e um locador."
        )

    avaliacao = Avaliacao(
        autor_id=autor.id,
        avaliado_id=destinatario.id,
        nota=dados.nota,
        comentario=dados.comentario,
    )
    return repository.salvar(db, avaliacao)


def listar_feitas(db: Session, autor: Usuario) -> list[Avaliacao]:
    return repository.listar_por_autor(db, autor.id)


def listar_recebidas(db: Session, usuario_id: int) -> list[Avaliacao]:
    if db.get(Usuario, usuario_id) is None:
        raise DestinatarioInexistenteError()
    return repository.listar_por_avaliado(db, usuario_id)
