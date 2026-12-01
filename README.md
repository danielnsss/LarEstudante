# LarEstudante

O **LarEstudante** é uma plataforma web para busca e divulgação de moradias estudantis. Permite consultar e filtrar anúncios, gerenciar repúblicas, trocar mensagens, registrar avaliações e enviar feedbacks.

Projeto da disciplina de **Engenharia de Software II**, do curso de Sistemas de Informação da **UFPI — Campus de Picos (2026)**.

## Tecnologias

- **Backend:** Python e FastAPI.
- **Banco de dados:** PostgreSQL, SQLAlchemy e Alembic.
- **Frontend:** HTML, CSS e JavaScript.
- **Ambiente:** Docker e Docker Compose.

## Como executar

**Pré-requisitos:** Docker Desktop em execução e Git instalado para baixar o código. Abra o PowerShell.

**1. Baixe o projeto e entre na pasta:**

```powershell
git clone https://github.com/danielnsss/LarEstudante.git
cd LarEstudante
```

Se já tiver o projeto baixado, apenas abra o PowerShell na pasta `LarEstudante` e siga para a próxima etapa.

**2. Configure as variáveis de ambiente:**

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
```

No arquivo `.env`, defina valores seguros para `POSTGRES_PASSWORD` e `JWT_SECRET`. Não publique esse arquivo no GitHub.

**3. Inicie o sistema (porta padrão 8000):**

```powershell
docker compose up -d --build
docker compose exec api alembic upgrade head
```

**Se a porta 8000 estiver ocupada**, use a alternativa que publica a API na porta **8013**:

```powershell
docker compose up -d db
docker compose build api
docker compose run --rm api alembic upgrade head
docker compose run -d -p 127.0.0.1:8013:8000 api
```

Execute apenas uma das opções. Para preservar os dados do banco, **não utilize `docker compose down -v`**.

## Como acessar

- **Plataforma:** http://localhost:8000/web/
- **Documentação da API (Swagger):** http://localhost:8000/docs

Se utilizar a porta **8013**, substitua `8000` por `8013` nos endereços acima.

**Repositório:** https://github.com/danielnsss/LarEstudante
