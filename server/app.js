const express = require('express');
const { timingSafeEqual } = require('node:crypto');
const { rateLimit } = require('express-rate-limit');
const path = require('node:path');
const { getTrails } = require('./trails');
const {
  selectRandomChallenge,
  ChallengeNotFoundError,
} = require('./challenges');
const { generateCertificate } = require('./certificates');

function createApp({
  apiToken = process.env.API_TOKEN,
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
      if (error instanceof ChallengeNotFoundError) {
        return response.status(404).json({ error: error.message });
      }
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

  app.use((request, response) => {
    response.status(404).json({ error: 'Rota não encontrada.' });
  });

  app.use((error, request, response, next) => {
    if (response.headersSent) {
      return next(error);
    }

    const statusCode =
      Number.isInteger(error.status) &&
      error.status >= 400 &&
      error.status < 500
        ? error.status
        : 500;

    if (statusCode === 500) {
      console.error(error);
    }

    response.status(statusCode).json({
      error:
        statusCode === 500 ? 'Erro interno do servidor.' : error.message,
    });
  });

  return app;
}

module.exports = createApp();
module.exports.createApp = createApp;
