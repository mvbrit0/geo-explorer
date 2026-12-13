const path = require('node:path');
const { readFile } = require('node:fs/promises');

const geodataFile = path.join(__dirname, '..', 'data', 'geodata.json');
const levelNames = ['iniciante', 'intermediario', 'avancado'];

class CatalogError extends Error {
  constructor(message) {
    super(message);
    this.name = 'CatalogError';
    this.status = 404;
  }
}

function normalize(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLocaleLowerCase('pt-BR');
}

async function loadGeodata() {
  const contents = await readFile(geodataFile, 'utf8');
  return JSON.parse(contents);
}

async function getTechnologies() {
  const data = await loadGeodata();
  return Object.entries(data).map(([name, details]) => ({
    nome: name,
    descricao: details.descricao,
    niveis: levelNames.filter((level) =>
      Object.prototype.hasOwnProperty.call(details.trilhas, level),
    ),
  }));
}

async function getTechnology(name) {
  if (typeof name !== 'string' || name.trim() === '') {
    throw new CatalogError('Tecnologia não encontrada');
  }

  const data = await loadGeodata();
  const match = Object.entries(data).find(
    ([technology]) => normalize(technology) === normalize(name),
  );
  if (!match) {
    throw new CatalogError('Tecnologia não encontrada');
  }
  return { name: match[0], ...match[1] };
}

function normalizeLevel(level) {
  if (typeof level !== 'string' || level.trim() === '') {
    throw new CatalogError('Nível não encontrado');
  }

  const normalizedLevel = normalize(level);
  const canonicalLevel = levelNames.find(
    (availableLevel) => availableLevel === normalizedLevel,
  );
  if (!canonicalLevel) {
    throw new CatalogError('Nível não encontrado');
  }
  return canonicalLevel;
}

module.exports = {
  CatalogError,
  getTechnologies,
  getTechnology,
  normalizeLevel,
};
