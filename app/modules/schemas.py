from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, PositiveInt, StringConstraints


class ConversaCriar(BaseModel):
    republica_id: PositiveInt


class ConversaResposta(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    republica_id: int
    titulo_republica: str
    nome_participante: str
    criado_em: datetime


class MensagemCriar(BaseModel):
    conteudo: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)
    ]


class MensagemResposta(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    conversa_id: int
    remetente_id: int
    conteudo: str
    enviado_em: datetime
