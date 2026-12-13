# Geo-Explorer

## O que é

Geo-Explorer é um projeto de portfólio para explorar trilhas de aprendizagem e
sortear desafios de programação para Java, JavaScript e Python. A experiência
principal é uma CLI com Commander; o projeto também oferece uma API Express e
uma interface web como integrações complementares. É possível gerar
certificados demonstrativos em PDF.

> **Projeto de portfólio:** conteúdos e certificados são exemplos educacionais;
> não representam credenciais oficiais.

## Melhorias realizadas

- Catálogo JSON único em `data/geodata.json`.
- Três níveis de aprendizagem por tecnologia: iniciante, intermediário e
  avançado, com cinco módulos ordenados em cada nível.
- Dois desafios por tecnologia e nível, com descrição, objetivo e habilidades.
- Comandos Commander para consultar trilhas, sortear desafios e gerar
  certificados.
- Certificados PDF salvos localmente em `certificates/`.
- Testes Jest para funções, API e geração real de PDF.
- API Express com autenticação Bearer e limite de requisições, além de uma
  interface Bootstrap 5 que consome a API.

## Requisitos

- Node.js 22.12.0 ou superior
- npm

## Instalação

Na raiz do repositório, instale as dependências:

```sh
npm install
```

## Como executar

Para usar os comandos CLI, consulte a ajuda ou execute diretamente os exemplos
da seção [Como usar os comandos](#como-usar-os-comandos). A CLI não exige
inicializar o servidor.

Para iniciar a API e a interface web, defina `API_TOKEN` (pelo menos 32 bytes)
e inicie o servidor:

```powershell
$env:API_TOKEN = node -p "require('node:crypto').randomBytes(32).toString('hex')"
npm run server
```

O servidor escuta em `http://127.0.0.1:3000` por padrão. Acesse essa URL para
abrir a interface. Clique em **Conectar API** e informe o mesmo token. O token
fica somente na memória da página aberta e não é gravado no navegador.

É possível configurar a porta e o endereço de escuta com `PORT` e `HOST`.
Mantenha `HOST=127.0.0.1` para uso local. Se a interface for hospedada em uma
origem diferente da API, configure `WEB_ORIGIN` com a origem exata permitida:

```powershell
$env:WEB_ORIGIN = "https://frontend.example"
npm run server
```

Uma lista separada por vírgulas também é aceita. Não use `*` com a API
autenticada. Servir a página pelo próprio Express é a configuração recomendada
e não requer CORS. Para hospedar a interface em uma origem diferente, configure
`WEB_ORIGIN` no servidor e defina o conteúdo da meta tag
`<meta name="api-base-url" content="https://api.example">` em
`public/index.html` para apontar à API.

## Interface web

Com o servidor ativo, abra `http://127.0.0.1:3000`. Depois de conectar com o
token:

1. As tecnologias e trilhas são carregadas do catálogo pela API.
2. Selecione uma tecnologia e um nível para sortear um desafio.
3. Preencha o nome e a tecnologia concluída para gerar um PDF.
4. Use **Baixar PDF** para obter o certificado emitido.

Abra a interface pela URL do servidor, não diretamente por `file://`. Se houver
falha de rede, a interface exibe uma orientação amigável e o console do
navegador registra detalhes para diagnóstico.

Se o navegador não conseguir conectar, confirme que o comando `npm run server`
continua ativo e que o terminal exibiu `Geo-Explorer API disponível em
http://127.0.0.1:3000`. O servidor encerra a inicialização se `API_TOKEN` não
estiver definido. A interface indica a API como desconectada quando uma chamada
falha e volta a conectá-la quando uma resposta válida chega.

## Como usar os comandos

Os comandos usam Commander e são executados com `npm run geo-explorer --`:

```sh
npm run geo-explorer -- --help
npm run geo-explorer -- trilha JavaScript
npm run geo-explorer -- desafio Python iniciante
npm run geo-explorer -- desafio Java intermediário
npm run geo-explorer -- certificado "Ana Silva" JavaScript
```

Os comandos de trilha e desafio usam `data/geodata.json`. O comando
`certificado` salva o PDF em `certificates/` e informa o caminho.

## API REST

Todas as rotas abaixo exigem `Authorization: Bearer <API_TOKEN>`. Em
PowerShell, prepare o cabeçalho:

```powershell
$headers = @{ Authorization = "Bearer $env:API_TOKEN" }
```

As tecnologias são resolvidas sem diferenciar maiúsculas/minúsculas. Os níveis
aceitam tanto `intermediario` quanto `intermediário`; as chaves de catálogo
retornadas são `iniciante`, `intermediario` e `avancado`.

### `GET /tecnologias`

Lista as tecnologias e seus níveis:

```powershell
Invoke-RestMethod -Uri http://127.0.0.1:3000/tecnologias -Headers $headers
```

Exemplo de resposta:

```json
{
  "tecnologias": [
    {
      "nome": "Java",
      "descricao": "Aprenda Java com a plataforma JVM...",
      "niveis": ["iniciante", "intermediario", "avancado"]
    }
  ]
}
```

### `GET /trilha/:tecnologia`

Retorna todos os módulos por nível. Exemplo: `GET /trilha/JavaScript`.

O objeto JSON retornado contém `tecnologia`, `descricao` e `trilhas`; em
`trilhas`, cada um dos três níveis contém uma lista de cinco módulos com
`titulo` e `descricao`. Para consultar diretamente a lista de um nível, use a
rota seguinte.

### `GET /trilha/:tecnologia/:nivel`

Retorna os módulos de um nível específico. Exemplo:
`GET /trilha/JavaScript/intermediario`.

```json
{
  "tecnologia": "JavaScript",
  "nivel": "intermediario",
  "modulos": [
    {
      "titulo": "Métodos de arrays e imutabilidade",
      "descricao": "Transforme coleções com map, filter, reduce..."
    }
  ]
}
```

### `GET /desafio/:tecnologia/:nivel`

Seleciona aleatoriamente um desafio. Exemplo:
`GET /desafio/Python/iniciante`.

```json
{
  "titulo": "Resumo de trilha no terminal",
  "descricao": "Receba o nome de uma trilha e uma lista de módulos...",
  "objetivo": "Consolidar entrada, coleções e formatação...",
  "habilidades": ["strings", "listas", "funções", "f-strings"]
}
```

### `GET /certificado/:nome/:tecnologia`

Gera e salva um certificado demonstrativo e retorna os metadados. Exemplo:
`GET /certificado/Ana%20Silva/JavaScript`. Esta rota GET tem efeito colateral,
pois cria um arquivo; clientes que não desejam essa semântica podem usar
`POST /certificado`.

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

### Rotas de compatibilidade e download

- `GET /trilhas`: formato legado para clientes anteriores.
- `GET /desafio?tecnologia=Python&nivel=iniciante`: formato legado da seleção
  de desafios.
- `POST /certificado`: recebe `{"nomeAluno":"Ana Silva","trilhaConcluida":"JavaScript"}` e
  retorna metadados do PDF criado.
- `GET /certificados/:arquivo`: baixa o PDF emitido.

Os PDFs ficam no diretório local `certificates/`, ignorado pelo Git.

### Erros

Tecnologia inexistente:

```json
{ "erro": "Tecnologia não encontrada" }
```

Nível inexistente:

```json
{ "erro": "Nível não encontrado" }
```

Nível sem desafios disponíveis:

```json
{ "erro": "Nenhum desafio disponível" }
```

Esses erros de catálogo retornam status HTTP `404`. Requisições sem token válido
retornam `401`; limite excedido retorna `429`.

## Testes com navegador e Postman

### Navegador

1. Inicie o servidor como descrito acima.
2. Abra `http://127.0.0.1:3000` e conecte usando `API_TOKEN`.
3. Consulte trilhas e sorteie desafios pela interface.
4. Para depuração, abra as ferramentas de desenvolvedor (`F12`) e observe as
   abas **Console** e **Network**. Confirme que as chamadas vão para a mesma
   origem e que as respostas são JSON.

### Postman

1. Crie uma variável de ambiente `baseUrl` com valor
   `http://127.0.0.1:3000` e `apiToken` com o token definido no servidor.
2. Em cada requisição, selecione **Authorization → Bearer Token** e use
   `{{apiToken}}`.
3. Envie `GET {{baseUrl}}/tecnologias`,
   `GET {{baseUrl}}/trilha/C%23/intermediario` e
   `GET {{baseUrl}}/desafio/JavaScript/avancado`.
4. Teste o certificado com `GET {{baseUrl}}/certificado/Ana%20Silva/JavaScript`.
   Para o endpoint POST alternativo, use **Body → raw → JSON** com
   `{"nomeAluno":"Ana Silva","trilhaConcluida":"JavaScript"}`.

## Como executar os testes

Execute:

```sh
npm test
```

A suíte cobre leitura do catálogo, seleção de desafios, contratos e erros da
API, autenticação, rate limit, CORS configurável e emissão de certificado. O
teste de integração de certificados cria e valida um PDF real.

## O que aprendi

- Organizar dados em JSON e compartilhar a mesma fonte entre CLI e API.
- Dividir o projeto em comandos, regras de domínio, servidor e interface.
- Validar entradas e tratar erros sem esconder falhas de operações assíncronas.
- Testar funções e endpoints com Jest e verificar a geração de um PDF real.
- Proteger rotas com autenticação, limitar requisições e evitar versionar
  certificados ou tokens.

## Estrutura

```text
bin/geo-explorer.js       CLI Commander
data/geodata.json         Catálogo de tecnologias, trilhas e desafios
server.js                 Entrada do servidor
server/app.js             Rotas Express, autenticação e CORS
server/geodata.js         Acesso e normalização do catálogo
server/trails.js          Consulta e apresentação de trilhas
server/challenges.js      Seleção de desafios
server/certificates.js    Geração de PDF
public/index.html         Interface Bootstrap 5
public/script.js          Comunicação frontend–API
public/styles.css         Estilos da interface
tests/                    Testes Jest
docs/                     Documentação complementar
certificates/             PDFs locais gerados
```

## Possíveis causas do erro encontrado

O `Failed to fetch` observado não era causado por uma resposta JSON inválida nem
por uma rota de desafio inexistente. Na sessão investigada, a página tentava
acessar `127.0.0.1:41742`, mas não havia servidor escutando nessa porta. Como a
falha ocorria antes de existir uma resposta HTTP, o navegador apresentava um
erro de transporte genérico. O servidor Geo-Explorer usa `3000` por padrão.

Também poderia ocorrer uma falha semelhante ao abrir o HTML por `file://` ou
servi-lo em outra origem: a autenticação Bearer pode acionar uma requisição
preflight CORS, e origens externas não são permitidas por padrão. As correções
aplicadas foram:

- Atualizar a interface para usar os endpoints existentes no catálogo
  unificado, carregando tecnologia e nível dinamicamente.
- Servir a interface e a API pela mesma origem e documentar o endereço correto
  (`http://127.0.0.1:3000`).
- Adicionar configuração opcional de CORS por allowlist (`WEB_ORIGIN`) para
  instalações com frontend separado.
- Converter falhas de rede e respostas inválidas em mensagens claras para o
  usuário, com logs diagnósticos no console.
- Padronizar erros de tecnologia, nível e disponibilidade de desafios em JSON.
