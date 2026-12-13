const express = require('express');
const cors = require('cors');
const { timingSafeEqual } = require('node:crypto');
const { rateLimit } = require('express-rate-limit');
const path = require('node:path');
const { stat } = require('node:fs/promises');
const { getTrails } = require('./trails');
const { getTechnologies, getTechnology, normalizeLevel, CatalogError } =
  require('./geodata');
const { selectRandomChallenge } = require('./challenges');
const { generateCertificate } = require('./certificates');

const webDirectory = path.join(__dirname, '..', 'public');
const bootstrapDirectory = path.join(
  __dirname,
  '..',
  'node_modules',
  'bootstrap',
  'dist',
);
const certificatesDirectory = path.join(__dirname, '..', 'certificates');

function createApp({
  apiToken = process.env.API_TOKEN,
  webOrigin = process.env.WEB_ORIGIN,
  rateLimitMax = 100,
  rateLimitWindowMs = 15 * 60 * 1000,
} = {}) {
  if (!Number.isInteger(rateLimitMax) || rateLimitMax < 1) {
    throw new RangeError('rateLimitMax deve ser um inteiro positivo.');
  }
  if (!Number.isInteger(rateLimitWindowMs) || rateLimitWindowMs < 1) {
    throw new RangeError('rateLimitWindowMs deve ser um inteiro positivo.');
  }

  const app = express();

  if (webOrigin) {
    const allowedOrigins = new Set(
      webOrigin
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    );
    app.use(
      cors({
        origin: (origin, callback) =>
          callback(null, !origin || allowedOrigins.has(origin)),
        allowedHeaders: ['Authorization', 'Content-Type'],
        methods: ['GET', 'POST', 'OPTIONS'],
      }),
    );
  }

  app.use((request, response, next) => {
    if (
      /^\/(tecnologias|trilha|desafio|certificado|trilhas|certificados)(\/|$)/.test(
        request.path,
      )
    ) {
      console.log(`${request.method} /${request.path.split('/')[1]}`);
    }
    next();
  });

  app.use('/vendor/bootstrap', express.static(bootstrapDirectory));
  app.use(express.static(webDirectory));

  app.use(
    rateLimit({
      windowMs: rateLimitWindowMs,
      limit: rateLimitMax,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      handler: (request, response) => {
        response.status(429).json({
          error: 'Limite de requisições excedido. Tente novamente mais tarde.',
        });
      },
    }),
  );

  app.use((request, response, next) => {
    if (typeof apiToken !== 'string' || apiToken.length === 0) {
      return response.status(503).json({
        error: 'A API não está configurada: defina API_TOKEN no ambiente.',
      });
    }

    const expected = Buffer.from(`Bearer ${apiToken}`, 'utf8');
    const provided = Buffer.from(request.get('authorization') || '', 'utf8');
    if (
      provided.length !== expected.length ||
      !timingSafeEqual(provided, expected)
    ) {
      return response.status(401).json({
        error: 'Autenticação necessária. Envie um token Bearer válido.',
      });
    }

    next();
  });

  app.use(express.json({ limit: '10kb' }));

  app.get('/tecnologias', async (request, response, next) => {
    try {
      response.json({ tecnologias: await getTechnologies() });
    } catch (error) {
      next(error);
    }
  });

  app.get('/trilha/:tecnologia/:nivel', async (request, response, next) => {
    try {
      const technology = await getTechnology(request.params.tecnologia);
      const level = normalizeLevel(request.params.nivel);
      response.json({
        tecnologia: technology.name,
        nivel: level,
        modulos: technology.trilhas[level],
      });
    } catch (error) {
      next(error);
    }
  });

  app.get('/trilha/:tecnologia', async (request, response, next) => {
    try {
      const technology = await getTechnology(request.params.tecnologia);
      response.json({
        tecnologia: technology.name,
        descricao: technology.descricao,
        trilhas: technology.trilhas,
      });
    } catch (error) {
      next(error);
    }
  });

  app.get('/desafio/:tecnologia/:nivel', async (request, response, next) => {
    try {
      const challenge = await selectRandomChallenge(
        request.params.tecnologia,
        request.params.nivel,
      );
      response.json(challenge);
    } catch (error) {
      next(error);
    }
  });

  app.get('/certificado/:nome/:tecnologia', async (request, response, next) => {
    if (request.params.nome.trim() === '') {
      return response.status(400).json({
        error: 'Informe o nome do aluno.',
      });
    }

    try {
      const technology = await getTechnology(request.params.tecnologia);
      const certificate = await generateCertificate(
        request.params.nome,
        technology.name,
      );
      response.json({
        certificado: {
          nomeAluno: certificate.studentName,
          trilhaConcluida: certificate.completedTrail,
          dataEmissao: certificate.issuedAt,
          arquivo: path.basename(certificate.filePath),
        },
      });
    } catch (error) {
      next(error);
    }
  });

  app.get('/trilhas', async (request, response, next) => {
    try {
      response.json({ trilhas: await getTrails() });
    } catch (error) {
      next(error);
    }
  });

  app.get('/desafio', async (request, response, next) => {
    const { tecnologia, nivel } = request.query;
    if (
      typeof tecnologia !== 'string' ||
      tecnologia.trim() === '' ||
      typeof nivel !== 'string' ||
      nivel.trim() === ''
    ) {
      return response.status(400).json({
        error: 'Informe os parâmetros tecnologia e nivel.',
      });
    }

    try {
      const challenge = await selectRandomChallenge(tecnologia, nivel);
      response.json(challenge);
    } catch (error) {
      next(error);
    }
  });

  app.post('/certificado', async (request, response, next) => {
    const { nomeAluno, trilhaConcluida } = request.body || {};
    if (
      typeof nomeAluno !== 'string' ||
      nomeAluno.trim() === '' ||
      typeof trilhaConcluida !== 'string' ||
      trilhaConcluida.trim() === ''
    ) {
      return response.status(400).json({
        error: 'Informe nomeAluno e trilhaConcluida no corpo da requisição.',
      });
    }

    try {
      const certificate = await generateCertificate(
        nomeAluno,
        trilhaConcluida,
      );
      response.status(201).json({
        certificado: {
          nomeAluno: certificate.studentName,
          trilhaConcluida: certificate.completedTrail,
          dataEmissao: certificate.issuedAt,
          arquivo: path.basename(certificate.filePath),
        },
      });
    } catch (error) {
      next(error);
    }
  });

  app.get('/certificados/:arquivo', async (request, response, next) => {
    const { arquivo } = request.params;
    if (!/^certificate-[0-9a-f-]{36}\.pdf$/i.test(arquivo)) {
      return response.status(400).json({
        error: 'Nome de arquivo de certificado inválido.',
      });
    }

    try {
      const filePath = path.join(certificatesDirectory, arquivo);
      const fileStats = await stat(filePath);
      if (!fileStats.isFile()) {
        return response.status(404).json({
          error: 'Certificado não encontrado.',
        });
      }

      response.download(filePath, arquivo, (error) => {
        if (error && !response.headersSent) {
          next(error);
        }
      });
    } catch (error) {
      if (error.code === 'ENOENT') {
        return response.status(404).json({
          error: 'Certificado não encontrado.',
        });
      }
      next(error);
    }
  });

  app.use((request, response) => {
    response.status(404).json({ error: 'Rota não encontrada.' });
  });

  app.use((error, request, response, next) => {
    if (response.headersSent) {
      return next(error);
    }

    const statusCode =
      error instanceof CatalogError
        ? 404
        : Number.isInteger(error.status) &&
            error.status >= 400 &&
            error.status < 500
          ? error.status
          : 500;

    if (statusCode === 500) {
      console.error(error);
    }

    if (error instanceof CatalogError) {
      return response.status(statusCode).json({ erro: error.message });
    }

    response.status(statusCode).json({
      error: statusCode === 500 ? 'Erro interno do servidor.' : error.message,
    });
  });

  return app;
}

module.exports = createApp();
module.exports.createApp = createApp;
