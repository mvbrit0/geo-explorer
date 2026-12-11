#!/usr/bin/env node

const { Command } = require('commander');
const { displayTrail } = require('../server/trails');
const { selectRandomChallenge } = require('../server/challenges');
const { generateCertificate } = require('../server/certificates');

const program = new Command();

program
  .name('geo-explorer')
  .description('Comandos do Geo-Explorer')
  .showHelpAfterError();

program
  .command('trilha')
  .description('Exibe uma trilha pelo nome ou identificador')
  .argument('<nome>', 'nome ou identificador da trilha')
  .action(async (name) => {
    await displayTrail(name);
  });

program
  .command('desafio')
  .description('Seleciona um desafio aleatório por tecnologia e nível')
  .argument('<tecnologia>', 'linguagem de programação')
  .argument('<nível>', 'nível do desafio')
  .action(async (technology, level) => {
    const challenge = await selectRandomChallenge(technology, level);
    console.log(JSON.stringify(challenge, null, 2));
  });

program
  .command('certificado')
  .description('Gera um certificado PDF para uma trilha concluída')
  .argument('<aluno>', 'nome do aluno')
  .argument('<trilha>', 'nome da trilha concluída')
  .action(async (studentName, completedTrail) => {
    const certificate = await generateCertificate(
      studentName,
      completedTrail,
    );
    console.log(`Certificado salvo em: ${certificate.filePath}`);
  });

program.parseAsync(process.argv).catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
