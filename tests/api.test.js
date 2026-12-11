jest.mock('../server/certificates', () => ({
  generateCertificate: jest.fn().mockResolvedValue({
    studentName: 'Ana Silva',
    completedTrail: 'JavaScript',
    issuedAt: '2026-12-10T12:00:00.000Z',
    filePath: 'C:\\certificates\\certificate-test.pdf',
  }),
}));

const { once } = require('node:events');
const { generateCertificate } = require('../server/certificates');
const appModule = require('../server/app');

const TEST_API_TOKEN = 'test-only-api-token-with-at-least-32-bytes';
const authHeaders = { Authorization: `Bearer ${TEST_API_TOKEN}` };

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

  test('GET /trilhas retorna as trilhas cadastradas', async () => {
    const response = await fetch(`${baseUrl}/trilhas`, {
      headers: authHeaders,
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.trilhas.map(({ name }) => name)).toEqual([
      'JavaScript',
      'Python',
      'Java',
    ]);
  });

  test('GET /desafio retorna um desafio para tecnologia e nível', async () => {
    const response = await fetch(
      `${baseUrl}/desafio?tecnologia=Python&nivel=iniciante`,
      { headers: authHeaders },
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.id).toMatch(/^py-/);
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

  test('rejeita requisições sem token válido', async () => {
    const response = await fetch(`${baseUrl}/trilhas`, {
      headers: { Authorization: 'Bearer token-invalido' },
    });
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error).toMatch(/Autenticação necessária/);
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
