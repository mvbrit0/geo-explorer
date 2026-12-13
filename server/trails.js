const { getTechnology, getTechnologies } = require('./geodata');

async function getTrails() {
  const technologies = await getTechnologies();
  return Promise.all(
    technologies.map(async ({ nome }) => {
      const technology = await getTechnology(nome);
      return {
        id: nome.toLocaleLowerCase('pt-BR').replace(/[^a-z0-9]+/g, '-'),
        name: nome,
        description: technology.descricao,
        levels: Object.fromEntries(
          Object.entries(technology.trilhas).map(([level, modules]) => [
            level,
            { modules },
          ]),
        ),
      };
    }),
  );
}

async function displayTrail(trailName, output = console.log) {
  if (typeof trailName !== 'string' || trailName.trim() === '') {
    throw new TypeError('Informe o nome de uma trilha.');
  }

  const technology = await getTechnology(trailName);
  const trail = {
    tecnologia: technology.name,
    descricao: technology.descricao,
    trilhas: technology.trilhas,
  };

  output(JSON.stringify(trail, null, 2));
  return trail;
}

module.exports = { displayTrail, getTrails };
