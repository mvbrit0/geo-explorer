const path = require('node:path');
const { readFile } = require('node:fs/promises');

const trailsFile = path.join(__dirname, '..', 'data', 'trilhas.json');

async function getTrails() {
  const fileContent = await readFile(trailsFile, 'utf8');
  return JSON.parse(fileContent);
}

async function displayTrail(trailName, output = console.log) {
  if (typeof trailName !== 'string' || trailName.trim() === '') {
    throw new TypeError('Informe o nome de uma trilha.');
  }

  const trails = await getTrails();
  const searchName = trailName.trim().toLocaleLowerCase('pt-BR');
  const trail = trails.find(({ id, name }) =>
    [id, name].some(
      (value) =>
        typeof value === 'string' &&
        value.toLocaleLowerCase('pt-BR') === searchName,
    ),
  );

  if (!trail) {
    throw new Error(`Trilha "${trailName}" não encontrada.`);
  }

  output(JSON.stringify(trail, null, 2));
  return trail;
}

module.exports = { displayTrail, getTrails };
