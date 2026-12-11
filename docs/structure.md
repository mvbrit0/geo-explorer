# Estrutura do projeto

```text
geo-explorer/
├── bin/
│   └── geo-explorer.js
├── commands/
│   └── query-trails.js
├── certificates/
│   └── # PDFs gerados localmente
├── data/
│   ├── challenges.json
│   └── trilhas.json
├── docs/
│   └── structure.md
├── server/
│   ├── app.js
│   ├── index.js
│   ├── trails.js
│   ├── challenges.js
│   └── certificates.js
├── tests/
│   ├── trails.test.js
│   ├── challenges.test.js
│   └── certificates.test.js
└── package.json
```

## Responsabilidades

- `commands/`: comandos auxiliares, incluindo a consulta interativa de trilhas.
- `bin/geo-explorer.js`: define os subcomandos `trilha`, `desafio` e
  `certificado` usando Commander e delega às funções correspondentes em
  `server/`.
- `server/app.js` e `server/index.js`: definem e iniciam a API Express.
- `server/`: regras de negócio e operações reutilizáveis, separadas por domínio.
- `server/challenges.js`: seleção de um desafio aleatório por tecnologia e nível.
- `server/certificates.js`: geração e gravação de certificados em PDF.
- `certificates/`: destino dos PDFs gerados; os arquivos ficam locais e não são
  incluídos no controle de versão.
- `data/`: dados locais em JSON durante a etapa inicial; `trilhas.json` contém
  as trilhas e `challenges.json` contém os desafios por linguagem e nível.
- `tests/`: testes unitários em Jest correspondentes aos módulos de `server/`.
- `docs/`: documentação de uso, decisões e formatos de dados.

## Uso da CLI

```sh
npm run geo-explorer -- trilha JavaScript
npm run geo-explorer -- desafio Python iniciante
npm run geo-explorer -- certificado "Ana Silva" JavaScript
```

O comando `certificado` usa a data atual e imprime o caminho do PDF gerado.

## API Express

Inicie o servidor com `npm run server`. As rotas disponíveis são:

- `GET /trilhas`: retorna `{ "trilhas": [...] }`.
- `GET /desafio?tecnologia=Python&nivel=iniciante`: retorna um desafio aleatório.
- `POST /certificado`: recebe `nomeAluno` e `trilhaConcluida` em JSON e retorna
  os metadados do certificado PDF gerado.
