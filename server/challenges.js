const { CatalogError, getTechnology, normalizeLevel } = require('./geodata');

class ChallengeNotFoundError extends CatalogError {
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

  const catalogTechnology = await getTechnology(technology);
  const normalizedLevel = normalizeLevel(level);
  const challenges = catalogTechnology.desafios[normalizedLevel];
  if (!Array.isArray(challenges) || challenges.length === 0) {
    throw new ChallengeNotFoundError('Nenhum desafio disponível');
  }

  const randomIndex = Math.floor(Math.random() * challenges.length);
  return challenges[randomIndex];
}

module.exports = {
  selectRandomChallenge,
  ChallengeNotFoundError,
  normalizeLevel,
};
