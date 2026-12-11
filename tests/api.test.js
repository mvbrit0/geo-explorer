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
const app = require('../server/app');

describe('API Geo-Explorer', () => {
  let server;
  let baseUrl;

  beforeAll(async () => {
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
    const response = await fetch(`${baseUrl}/trilhas`);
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
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.id).toMatch(/^py-/);
  });

  test('GET /desafio valida parâmetros obrigatórios', async () => {
    const response = await fetch(`${baseUrl}/desafio`);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toMatch(/tecnologia e nivel/);
  });

  test('POST /certificado gera certificado e retorna metadados', async () => {
    const response = await fetch(`${baseUrl}/certificado`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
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
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nomeAluno: 'Ana Silva' }),
    });
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toMatch(/nomeAluno e trilhaConcluida/);
  });
});
