
from pathlib import Path
from typing import BinaryIO
from uuid import uuid4

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core import storage
from app.core.exceptions import (
    ConflitoPersistenciaError,
    ImagemGrandeDemaisError,
    ImagemInvalidaError,
    ImagemNaoEncontradaError,
    LimiteImagensError
)
from app.modules.imagens import repository
from app.modules.imagens.models import ImagemRepublica
from app.modules.republicas.service import (
    consultar_republica_do_locador
)
from app.modules.usuarios.models import Usuario

TAMANHO_MAXIMO_BYTES = 5 * 1024 * 1024
LIMITE_IMAGENS_POR_REPUBLICA = 5

EXTENSAO_POR_TIPO = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp"
}

EXTENSOES_PERMITIDAS = {".jpg", ".jpeg", ".png", ".webp"}


def detectar_tipo(conteudo: bytes) -> str | None:
    """Identifica o formato real pelos bytes iniciais do arquivo."""

    if conteudo.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"

    if conteudo.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"

    if conteudo[:4] == b"RIFF" and conteudo[8:12] == b"WEBP":
        return "image/webp"

    return None


def validar_arquivo(
    nome_original: str | None,
    tipo_mime: str | None,
    conteudo: bytes
) -> str:
    """Valida extensão, MIME declarado e conteúdo real.

    Retorna o tipo MIME confirmado.
    """

    extensao = Path(nome_original or "").suffix.lower()

    if extensao and extensao not in EXTENSOES_PERMITIDAS:
        raise ImagemInvalidaError(
            "Extensão não permitida. Use JPEG, PNG ou WebP"
        )

    tipo_declarado = (
        (tipo_mime or "").split(";")[0].strip().lower()
    )

    if tipo_declarado not in EXTENSAO_POR_TIPO:
        raise ImagemInvalidaError(
            "Tipo de arquivo não permitido. Use JPEG, PNG ou WebP"
        )

    tipo_real = detectar_tipo(conteudo)

    if tipo_real is None or tipo_real != tipo_declarado:
        raise ImagemInvalidaError(
            "O conteúdo do arquivo não corresponde a uma "
            "imagem JPEG, PNG ou WebP válida"
        )

    return tipo_real


def adicionar_imagem(
    db: Session,
    republica_id: int,
    usuario: Usuario,
    nome_original: str | None,
    tipo_mime: str | None,
    arquivo: BinaryIO
) -> ImagemRepublica:
    republica = consultar_republica_do_locador(
        db,
        republica_id,
        usuario
    )

    if len(republica.imagens) >= LIMITE_IMAGENS_POR_REPUBLICA:
        raise LimiteImagensError(
            "Cada anúncio pode ter no máximo "
            f"{LIMITE_IMAGENS_POR_REPUBLICA} imagens"
        )

    conteudo = arquivo.read(TAMANHO_MAXIMO_BYTES + 1)

    if len(conteudo) > TAMANHO_MAXIMO_BYTES:
        raise ImagemGrandeDemaisError(
            "A imagem excede o limite de 5 MB"
        )

    if not conteudo:
        raise ImagemInvalidaError("O arquivo enviado está vazio")

    tipo = validar_arquivo(nome_original, tipo_mime, conteudo)

    # O nome vem do servidor; o nome enviado pelo cliente é descartado.
    nome = f"{uuid4().hex}{EXTENSAO_POR_TIPO[tipo]}"

    storage.salvar_arquivo(nome, conteudo)

    try:
        return repository.criar_imagem(
            db,
            republica.id,
            nome
        )
    except Exception as erro:
        storage.remover_arquivo(nome)

        if isinstance(erro, IntegrityError):
            raise ConflitoPersistenciaError(
                "Conflito ao salvar a imagem"
            ) from erro

        raise


def remover_imagem(
    db: Session,
    republica_id: int,
    imagem_id: int,
    usuario: Usuario
) -> None:
    republica = consultar_republica_do_locador(
        db,
        republica_id,
        usuario
    )

    imagem = repository.buscar_imagem(
        db,
        republica.id,
        imagem_id
    )

    if imagem is None:
        raise ImagemNaoEncontradaError("Imagem não encontrada")

    caminho = imagem.caminho

    repository.excluir_imagem(db, imagem)

    storage.remover_arquivo(caminho)
