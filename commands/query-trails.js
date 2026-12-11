const readline = require('node:readline');
const { displayTrail } = require('../server/trails');

const terminal = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

terminal.question('Informe o nome da trilha: ', async (trailName) => {
  terminal.close();

  try {
    await displayTrail(trailName);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
});
