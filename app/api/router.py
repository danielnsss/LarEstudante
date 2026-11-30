from fastapi import APIRouter

from app.modules.avaliacoes.router import (
    router as avaliacoes_router,
    recebidas_router,
)

from app.modules.autenticacao.router import (
    router as autenticacao_router
)

from app.modules.usuarios.router import (
    router as usuarios_router
)

from app.modules.republicas.router import (
    router as republicas_router
)

from app.modules.busca.router import (
    router as busca_router
)

from app.modules.imagens.router import (
    router as imagens_router
)

from app.modules.feedbacks.router import (
    router as feedbacks_router
)

from app.modules.conversas.router import (
    router as conversas_router
)

api_router = APIRouter()

api_router.include_router(autenticacao_router)
api_router.include_router(usuarios_router)
api_router.include_router(republicas_router)
api_router.include_router(busca_router)
api_router.include_router(imagens_router)
api_router.include_router(feedbacks_router)
api_router.include_router(conversas_router)
api_router.include_router(avaliacoes_router)
api_router.include_router(recebidas_router)