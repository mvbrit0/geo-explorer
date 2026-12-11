# Geo-Explorer

Aplicação de linha de comando e API REST para explorar trilhas de programação,
sortear desafios por tecnologia e nível e emitir certificados de conclusão em
PDF.

> **Status:** projeto demonstrativo de portfólio. Os dados são fictícios e ficam
> em arquivos JSON locais.

## Funcionalidades

- Consulta de trilhas de JavaScript, Python e Java, com conteúdo por nível.
- Seleção aleatória de desafios com descrição, requisitos e exemplos.
- Emissão de certificados PDF com nome do aluno, trilha e data.
- Interface CLI com Commander e API HTTP com Express.
- Testes automatizados com Jest.

## Tecnologias

| Tecnologia | Uso |
| --- | --- |
| Node.js (CommonJS) | Runtime e módulos da aplicação |
| Express 5 | API REST |
| Commander | Interface de linha de comando |
| PDFKit | Geração dos certificados |
| Jest | Testes unitários e de rotas |

## Requisitos

- Node.js 22.12.0 ou superior
- npm

## Instalação

Clone ou baixe o projeto, acesse a pasta e instale as dependências:

```sh
npm install
```

## Uso pela linha de comando

Os comandos usam esta forma:

```sh
npm run geo-explorer -- <comando> [argumentos]
```

Para consultar a ajuda:

```sh
npm run geo-explorer -- --help
```

### Consultar uma trilha

Informe o nome ou identificador. A busca não diferencia maiúsculas de
minúsculas:

```sh
npm run geo-explorer -- trilha JavaScript
npm run geo-explorer -- trilha python
```

Os dados são lidos de `data/trilhas.json`.

### Sortear um desafio

Informe a tecnologia e o nível (`iniciante`, `intermediário` ou `avançado`):

```sh
npm run geo-explorer -- desafio Python iniciante
npm run geo-explorer -- desafio JavaScript intermediário
npm run geo-explorer -- desafio Java avançado
```

O comando seleciona um desafio aleatório de `data/challenges.json`.

### Gerar um certificado

Informe o nome do aluno e a trilha concluída:

```sh
npm run geo-explorer -- certificado "Ana Silva" JavaScript
```

O PDF usa a data atual, recebe um nome de arquivo único e é salvo em
`certificates/`. O comando imprime o caminho do arquivo gerado.

## API REST

Inicie o servidor:

```sh
npm run server
```

Por padrão, a API escuta somente em `127.0.0.1:3000`. É possível alterar a porta
com `PORT` e a interface de rede com `HOST`. No PowerShell:

```powershell
$env:PORT = "3001"
npm run server
```

> A API não tem autenticação nem limitação de requisições. O padrão local é
> intencional; antes de expô-la a uma rede pública, implemente controles de
> acesso e proteção contra abuso.

### `GET /trilhas`

Retorna `{ "trilhas": [...] }` com as trilhas cadastradas:

```powershell
Invoke-RestMethod -Uri http://127.0.0.1:3000/trilhas
```

### `GET /desafio`

Recebe `tecnologia` e `nivel` como parâmetros de consulta:

```powershell
Invoke-RestMethod -Uri "http://127.0.0.1:3000/desafio?tecnologia=Python&nivel=iniciante"
```

Retorna um desafio. Parâmetros ausentes ou vazios recebem `400`; tecnologia ou
nível não encontrados recebem `404`.

### `POST /certificado`

Recebe um JSON com `nomeAluno` e `trilhaConcluida`. Gera o PDF localmente e
retorna o nome do arquivo e os metadados do certificado:

```powershell
$body = @{
  nomeAluno = "Ana Silva"
  trilhaConcluida = "JavaScript"
} | ConvertTo-Json

Invoke-RestMethod -Method Post `
  -Uri http://127.0.0.1:3000/certificado `
  -ContentType "application/json" `
  -Body $body
```

Exemplo de resposta:

```json
{
  "certificado": {
    "nomeAluno": "Ana Silva",
    "trilhaConcluida": "JavaScript",
    "dataEmissao": "2026-12-10T12:00:00.000Z",
    "arquivo": "certificate-<id>.pdf"
  }
}
```

O arquivo fica em `certificates/`, que é ignorada pelo Git para evitar o
versionamento de documentos com dados pessoais.

## Testes

Execute a suíte Jest:

```sh
npm test
```

Os testes cobrem as funções de trilha, desafio e certificado, além das rotas
principais da API. O PDFKit é isolado por mock nos testes unitários; a geração
real pode ser verificada pelo comando `certificado`.

## Estrutura do projeto

```text
bin/geo-explorer.js       Comandos Commander
commands/                 Comandos auxiliares
data/                     Trilhas e desafios em JSON
server/app.js             Rotas Express
server/index.js           Inicialização da API
server/                   Regras de negócio
tests/                    Testes Jest
certificates/             PDFs gerados localmente
docs/                     Documentação complementar
```

## Destaques técnicos e aprendizados

- Separação entre interface de usuário (CLI/API) e funções de domínio.
- Leitura de JSON, validação de entradas e tratamento de erros HTTP.
- Uso de Promises e streams para operações assíncronas e gravação de PDFs.
- Testes de funções e rotas, incluindo isolamento de dependências externas.
- Considerações de privacidade: certificados locais não são versionados.

## Próximas melhorias

- Persistir trilhas, desafios e certificados em um banco de dados.
- Adicionar autenticação, autorização e limitação de requisições à API.
- Criar uma rota segura para baixar certificados emitidos.
- Incluir testes de integração com PDFKit real e validação visual dos PDFs.

## Licença

ISC (conforme declarado em `package.json`).
