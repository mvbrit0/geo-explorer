jest.mock('../server/certificates', () => ({
  generateCertificate: jest.fn().mockResolvedValue({
    studentName: 'Ana Silva',
    completedTrail: 'JavaScript',
    issuedAt: '2026-12-10T12:00:00.000Z',
    filePath: 'C:\\certificates\\certificate-test.pdf',
  }),
}));

const { once } = require('node:events');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { mkdir, rm, writeFile } = require('node:fs/promises');
const { generateCertificate } = require('../server/certificates');
const appModule = require('../server/app');

const TEST_API_TOKEN = 'test-only-api-token-with-at-least-32-bytes';
const authHeaders = { Authorization: `Bearer ${TEST_API_TOKEN}` };
const certificatesDirectory = path.join(__dirname, '..', 'certificates');

describe('API Geo-Explorer', () => {
  let server;
  let baseUrl;

  beforeAll(async () => {
    const app = appModule.createApp({ apiToken: TEST_API_TOKEN });
    server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  afterAll(async () => {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  test('serve a interface web sem exigir autenticação da API', async () => {
    const response = await fetch(`${baseUrl}/`);
    const body = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toMatch(/text\/html/);
    expect(body).toContain('Aprender também');
  });

  test('serve o CSS local do Bootstrap 5 sem exigir autenticação', async () => {
    const response = await fetch(
      `${baseUrl}/vendor/bootstrap/css/bootstrap.min.css`,
    );
    const body = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toMatch(/text\/css/);
    expect(body).toContain('.container');
  });

  test('GET /trilhas retorna as trilhas cadastradas', async () => {
    const response = await fetch(`${baseUrl}/trilhas`, {
      headers: authHeaders,
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.trilhas.map(({ name }) => name)).toEqual([
      'Java',
      'JavaScript',
      'Python',
    ]);
  });

  test('GET /tecnologias lista o catálogo e os níveis disponíveis', async () => {
    const response = await fetch(`${baseUrl}/tecnologias`, {
      headers: authHeaders,
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.tecnologias.map(({ nome }) => nome)).toEqual([
      'Java',
      'JavaScript',
      'Python',
    ]);
    expect(body.tecnologias[0]).toMatchObject({
      nome: 'Java',
      niveis: ['iniciante', 'intermediario', 'avancado'],
    });
  });

  test('GET /trilha/:tecnologia retorna os três níveis do catálogo', async () => {
    const response = await fetch(`${baseUrl}/trilha/JavaScript`, {
      headers: authHeaders,
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.tecnologia).toBe('JavaScript');
    expect(Object.keys(body.trilhas)).toEqual([
      'iniciante',
      'intermediario',
      'avancado',
    ]);
    expect(Object.values(body.trilhas).map((modules) => modules.length)).toEqual(
      [5, 5, 5],
    );
  });

  test('GET /trilha/:tecnologia retorna módulos para um nível', async () => {
    const response = await fetch(
      `${baseUrl}/trilha/Python/intermedi%C3%A1rio`,
      { headers: authHeaders },
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.tecnologia).toBe('Python');
    expect(body.nivel).toBe('intermediario');
    expect(body.modulos).toHaveLength(5);
  });

  test('rotas de trilha retornam erros de domínio no formato definido', async () => {
    const unknownTechnology = await fetch(
      `${baseUrl}/trilha/Ruby`,
      { headers: authHeaders },
    );
    const technologyError = await unknownTechnology.json();
    const unknownLevel = await fetch(
      `${baseUrl}/trilha/Java/especialista`,
      { headers: authHeaders },
    );
    const levelError = await unknownLevel.json();

    expect(unknownTechnology.status).toBe(404);
    expect(technologyError).toEqual({ erro: 'Tecnologia não encontrada' });
    expect(unknownLevel.status).toBe(404);
    expect(levelError).toEqual({ erro: 'Nível não encontrado' });
  });

  test('tecnologias removidas não aparecem no catálogo nem nas rotas', async () => {
    const response = await fetch(`${baseUrl}/trilha/React`, {
      headers: authHeaders,
    });
    const body = await response.json();

    expect(response.status).toBe(404);
    expect(body).toEqual({ erro: 'Tecnologia não encontrada' });
  });

  test('GET /desafio/:tecnologia/:nivel retorna os campos do desafio', async () => {
    const response = await fetch(
      `${baseUrl}/desafio/JavaScript/avancado`,
      { headers: authHeaders },
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      titulo: expect.any(String),
      descricao: expect.any(String),
      objetivo: expect.any(String),
      habilidades: expect.any(Array),
    });
  });

  test('GET /desafio/:tecnologia/:nivel normaliza tecnologia e nível', async () => {
    const response = await fetch(
      `${baseUrl}/desafio/Python/intermedi%C3%A1rio`,
      { headers: authHeaders },
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.titulo).toEqual(expect.any(String));
  });

  test('GET /desafio retorna um desafio para tecnologia e nível', async () => {
    const response = await fetch(
      `${baseUrl}/desafio?tecnologia=Python&nivel=iniciante`,
      { headers: authHeaders },
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.titulo).toEqual(expect.any(String));
  });

  test('GET /desafio valida parâmetros obrigatórios', async () => {
    const response = await fetch(`${baseUrl}/desafio`, {
      headers: authHeaders,
    });
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toMatch(/tecnologia e nivel/);
  });

  test('POST /certificado gera certificado e retorna metadados', async () => {
    const response = await fetch(`${baseUrl}/certificado`, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nomeAluno: 'Ana Silva',
        trilhaConcluida: 'JavaScript',
      }),
    });
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(body.certificado).toEqual({
      nomeAluno: 'Ana Silva',
      trilhaConcluida: 'JavaScript',
      dataEmissao: '2026-12-10T12:00:00.000Z',
      arquivo: 'certificate-test.pdf',
    });
    expect(generateCertificate).toHaveBeenCalledWith(
      'Ana Silva',
      'JavaScript',
    );
  });

  test('POST /certificado valida o corpo da requisição', async () => {
    const response = await fetch(`${baseUrl}/certificado`, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ nomeAluno: 'Ana Silva' }),
    });
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toMatch(/nomeAluno e trilhaConcluida/);
  });

  test('GET /certificado/:nome/:tecnologia emite um certificado', async () => {
    const response = await fetch(
      `${baseUrl}/certificado/Ana%20Silva/JavaScript`,
      { headers: authHeaders },
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.certificado.arquivo).toBe('certificate-test.pdf');
    expect(generateCertificate).toHaveBeenCalledWith(
      'Ana Silva',
      'JavaScript',
    );
  });

  test('GET /certificados/:arquivo baixa o PDF de certificado', async () => {
    const filename = `certificate-${randomUUID()}.pdf`;
    const filePath = path.join(certificatesDirectory, filename);
    const expectedContent = '%PDF-integration-test';
    await mkdir(certificatesDirectory, { recursive: true });
    await writeFile(filePath, expectedContent);

    try {
      const response = await fetch(
        `${baseUrl}/certificados/${filename}`,
        { headers: authHeaders },
      );
      const body = await response.text();

      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toMatch(/application\/pdf/);
      expect(body).toBe(expectedContent);
    } finally {
      await rm(filePath, { force: true });
    }
  });

  test('GET /certificados rejeita nomes de arquivo inválidos', async () => {
    const response = await fetch(
      `${baseUrl}/certificados/arquivo.pdf`,
      { headers: authHeaders },
    );
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toMatch(/Nome de arquivo de certificado inválido/);
  });

  test('rejeita requisições sem token válido', async () => {
    const response = await fetch(`${baseUrl}/trilhas`, {
      headers: { Authorization: 'Bearer token-invalido' },
    });
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error).toMatch(/Autenticação necessária/);
  });

  test('responde preflight CORS apenas para a origem configurada', async () => {
    const corsApp = appModule.createApp({
      apiToken: TEST_API_TOKEN,
      webOrigin: 'https://frontend.example',
    });
    const corsServer = corsApp.listen(0, '127.0.0.1');
    await once(corsServer, 'listening');

    try {
      const response = await fetch(
        `http://127.0.0.1:${corsServer.address().port}/tecnologias`,
        {
          method: 'OPTIONS',
          headers: {
            Origin: 'https://frontend.example',
            'Access-Control-Request-Method': 'GET',
            'Access-Control-Request-Headers': 'authorization',
          },
        },
      );
      expect(response.status).toBe(204);
      expect(response.headers.get('access-control-allow-origin')).toBe(
        'https://frontend.example',
      );
      expect(response.headers.get('access-control-allow-headers')).toMatch(
        /authorization/i,
      );
    } finally {
      await new Promise((resolve, reject) => {
        corsServer.close((error) => (error ? reject(error) : resolve()));
      });
    }
  });

  test('recusa requisições quando não há token configurado', async () => {
    const unconfiguredApp = appModule.createApp({ apiToken: '' });
    const unconfiguredServer = unconfiguredApp.listen(0, '127.0.0.1');
    await once(unconfiguredServer, 'listening');

    try {
      const response = await fetch(
        `http://127.0.0.1:${unconfiguredServer.address().port}/trilhas`,
      );
      const body = await response.json();

      expect(response.status).toBe(503);
      expect(body.error).toMatch(/API_TOKEN/);
    } finally {
      await new Promise((resolve, reject) => {
        unconfiguredServer.close((error) =>
          error ? reject(error) : resolve(),
        );
      });
    }
  });

  test('limita requisições pelo endereço IP', async () => {
    const limitedApp = appModule.createApp({
      apiToken: TEST_API_TOKEN,
      rateLimitMax: 1,
      rateLimitWindowMs: 60_000,
    });
    const limitedServer = limitedApp.listen(0, '127.0.0.1');
    await once(limitedServer, 'listening');
    const url = `http://127.0.0.1:${limitedServer.address().port}/trilhas`;

    try {
      const firstResponse = await fetch(url, { headers: authHeaders });
      const limitedResponse = await fetch(url, { headers: authHeaders });
      const body = await limitedResponse.json();

      expect(firstResponse.status).toBe(200);
      expect(limitedResponse.status).toBe(429);
      expect(body.error).toMatch(/Limite de requisições excedido/);
    } finally {
      await new Promise((resolve, reject) => {
        limitedServer.close((error) => (error ? reject(error) : resolve()));
      });
    }
  });
});
