const path = require('node:path');
const { readFile } = require('node:fs/promises');

const challengesFile = path.join(__dirname, '..', 'data', 'challenges.json');

class ChallengeNotFoundError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ChallengeNotFoundError';
  }
}

async function selectRandomChallenge(technology, level) {
  if (typeof technology !== 'string' || technology.trim() === '') {
    throw new TypeError('Informe uma tecnologia.');
  }
  if (typeof level !== 'string' || level.trim() === '') {
    throw new TypeError('Informe um nível.');
  }

  const fileContent = await readFile(challengesFile, 'utf8');
  const challengeData = JSON.parse(fileContent);
  const normalizedTechnology = technology.trim().toLocaleLowerCase('pt-BR');
  const normalizedLevel = level.trim().toLocaleLowerCase('pt-BR');
  const language = challengeData.find(
    ({ language: name }) =>
      name.toLocaleLowerCase('pt-BR') === normalizedTechnology,
  );

  if (!language) {
    throw new ChallengeNotFoundError(
      `Tecnologia "${technology}" não encontrada.`,
    );
  }

  const challenges = language.levels[normalizedLevel];
  if (!Array.isArray(challenges) || challenges.length === 0) {
    throw new ChallengeNotFoundError(
      `Nível "${level}" não encontrado ou sem desafios para ${language.language}.`,
    );
  }

  const randomIndex = Math.floor(Math.random() * challenges.length);
  return challenges[randomIndex];
}

module.exports = { selectRandomChallenge, ChallengeNotFoundError };
