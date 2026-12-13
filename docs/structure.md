# Estrutura do projeto

```text
geo-explorer/
├── bin/
│   └── geo-explorer.js
├── certificates/             PDFs gerados localmente (ignorado pelo Git)
├── data/
│   └── geodata.json          Catálogo único de tecnologias e conteúdo
├── docs/
│   └── structure.md
├── public/
│   ├── index.html
│   ├── script.js
│   └── styles.css
├── server/
│   ├── app.js                Aplicação Express, rotas e middleware
│   ├── certificates.js       Geração de certificados PDF
│   ├── challenges.js         Seleção de desafios
│   ├── geodata.js            Acesso e normalização do catálogo
│   ├── index.js              Inicialização e validação de ambiente
│   └── trails.js             Consulta e apresentação de trilhas
├── tests/
│   ├── api.test.js
│   ├── challenges.test.js
│   ├── certificates.test.js
│   └── trails.test.js
├── server.js                 Entrada do servidor (npm run server)
└── package.json
```

## Responsabilidades e dados

- `data/geodata.json` é a fonte única de conteúdo. Cada tecnologia possui
  descrição, trilhas e desafios em três níveis canônicos: `iniciante`,
  `intermediario` e `avancado`.
- Cada nível de trilha contém módulos ordenados com `titulo` e `descricao`.
- Cada desafio contém `titulo`, `descricao`, `objetivo` e `habilidades`.
- `server/geodata.js` concentra leitura de dados e resolução de tecnologia e
  nível; CLI e API usam as mesmas funções de domínio.
- `server/app.js` configura Express, autenticação Bearer, rate limit, CORS
  opcional por allowlist e endpoints REST.
- `server/index.js` verifica `API_TOKEN`, `HOST` e `PORT` antes de iniciar.
  `server.js` é o entrypoint usado pelo script npm.
- `public/` contém a interface Bootstrap 5 e seu cliente HTTP. O token permanece
  somente em memória no navegador.
- `certificates/` guarda PDFs gerados, sem incluí-los no controle de versão.
- `tests/` contém testes Jest para domínio, API e integração de PDF real.

## Comandos CLI

```sh
npm run geo-explorer -- trilha JavaScript
npm run geo-explorer -- desafio Python iniciante
npm run geo-explorer -- certificado "Ana Silva" JavaScript
```

## API

Endpoints principais: `GET /tecnologias`, `GET /trilha/:tecnologia`,
`GET /trilha/:tecnologia/:nivel`, `GET /desafio/:tecnologia/:nivel` e
`GET /certificado/:nome/:tecnologia`. Todas as rotas da API exigem autenticação
Bearer. `WEB_ORIGIN` pode ser definido para permitir uma origem frontend
específica; para uso local, a interface é servida pelo próprio Express.

Consulte [README.md](../README.md) para exemplos de requisição, respostas e
execução com navegador e Postman.
