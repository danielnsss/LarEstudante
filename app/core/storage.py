import logging
import os
import re

from pathlib import Path

logger = logging.getLogger(__name__)

# Nomes gerados pelo servidor: 32 caracteres hexadecimais + extensão.
# Qualquer outro nome é recusado, o que impede path traversal.
PADRAO_NOME_ARQUIVO = re.compile(r"^[0-9a-f]{32}\.(jpg|png|webp)$")


def obter_diretorio_upload() -> Path:
    diretorio = Path(
        os.environ.get("UPLOAD_DIR", "uploads")
    ).resolve()

    diretorio.mkdir(parents=True, exist_ok=True)

    return diretorio


def caminho_arquivo(nome: str) -> Path | None:
    if not PADRAO_NOME_ARQUIVO.fullmatch(nome):
        return None

    return obter_diretorio_upload() / nome


def salvar_arquivo(nome: str, conteudo: bytes) -> None:
    destino = caminho_arquivo(nome)

    if destino is None:
        raise ValueError("Nome de arquivo inválido")

    with open(destino, "xb") as arquivo:
        arquivo.write(conteudo)


def remover_arquivo(nome: str) -> None:
    destino = caminho_arquivo(nome)

    if destino is None:
        return

    try:
        destino.unlink(missing_ok=True)
    except OSError:
        logger.exception(
            "Não foi possível remover o arquivo %s",
            nome
        )
