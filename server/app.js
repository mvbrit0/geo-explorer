const express = require('express');
const path = require('node:path');
const { getTrails } = require('./trails');
const {
  selectRandomChallenge,
  ChallengeNotFoundError,
} = require('./challenges');
const { generateCertificate } = require('./certificates');

const app = express();

app.use(express.json());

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
    Number.isInteger(error.status) && error.status >= 400 && error.status < 500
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

module.exports = app;
