
from fastapi import (
    APIRouter,
    Depends,
    File,
    Path,
    UploadFile,
    status
)
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.api.dependencies import obter_usuario_atual
from app.core import storage
from app.core.exceptions import ImagemNaoEncontradaError
from app.database.session import get_db
from app.modules.imagens import service
from app.modules.imagens.schemas import ImagemResposta
from app.modules.usuarios.models import Usuario

router = APIRouter(tags=["Imagens"])

TIPO_POR_EXTENSAO = {
    ".jpg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp"
}


@router.post(
    "/republicas/{republica_id}/imagens",
    response_model=ImagemResposta,
    status_code=status.HTTP_201_CREATED
)
def enviar_imagem(
    republica_id: int = Path(ge=1),
    arquivo: UploadFile = File(...),
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(obter_usuario_atual)
):
    return service.adicionar_imagem(
        db,
        republica_id,
        usuario,
        nome_original=arquivo.filename,
        tipo_mime=arquivo.content_type,
        arquivo=arquivo.file
    )


@router.delete(
    "/republicas/{republica_id}/imagens/{imagem_id}",
    status_code=status.HTTP_204_NO_CONTENT
)
def excluir_imagem(
    republica_id: int = Path(ge=1),
    imagem_id: int = Path(ge=1),
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(obter_usuario_atual)
):
    service.remover_imagem(
        db,
        republica_id,
        imagem_id,
        usuario
    )


@router.get("/imagens/{nome_arquivo}")
def baixar_imagem(nome_arquivo: str):
    caminho = storage.caminho_arquivo(nome_arquivo)

    if caminho is None or not caminho.is_file():
        raise ImagemNaoEncontradaError("Imagem não encontrada")

    return FileResponse(
        caminho,
        media_type=TIPO_POR_EXTENSAO[caminho.suffix],
        headers={
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "public, max-age=86400"
        }
    )
