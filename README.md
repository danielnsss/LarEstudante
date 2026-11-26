# LarEstudante

## 1. Sobre o projeto

O **LarEstudante** é uma plataforma web para facilitar a busca por vagas em repúblicas estudantis. Visitantes podem consultar anúncios e aplicar filtros; locadores cadastrados podem criar, editar e excluir seus próprios anúncios.

Projeto desenvolvido na disciplina de **Engenharia de Software II**, do curso de Sistemas de Informação da **UFPI**.

## 2. Tecnologias utilizadas

- **Backend:** Python 3.12, FastAPI e Pydantic.
- **Banco de dados:** PostgreSQL 17, SQLAlchemy e Alembic.
- **Frontend:** HTML, CSS e JavaScript.
- **Autenticação:** JWT.
- **Execução:** Docker e Docker Compose.

## 3. Como executar

**Pré-requisitos:** Docker Desktop com Docker Compose em funcionamento e porta **8000** disponível.

Abra o **PowerShell** na pasta do projeto (onde está o arquivo `compose.yaml`) e execute:

1. Crie o arquivo de configuração local:

   ```powershell
   Copy-Item .env.example .env
   ```

2. Edite o arquivo `.env` e substitua os valores de exemplo de `POSTGRES_PASSWORD` e `JWT_SECRET` por valores seguros. **Não envie esse arquivo ao GitHub.**

3. Construa e inicie os contêineres:

   ```powershell
   docker compose up -d --build
   ```

4. Crie ou atualize as tabelas do banco de dados:

   ```powershell
   docker compose exec api alembic upgrade head
   ```

Para interromper os serviços sem excluir os dados armazenados:

```powershell
docker compose down
```

## 4. Como acessar

Após iniciar os serviços, abra no navegador:

- **Aplicação web:** http://localhost:8000/web/
- **Explorar repúblicas:** http://localhost:8000/web/explorar.html
- **Documentação da API (Swagger):** http://localhost:8000/docs

A consulta de anúncios é pública. Para cadastrar e gerenciar repúblicas, crie uma conta com o perfil **locador** e faça login.
