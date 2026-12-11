const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { createWriteStream } = require('node:fs');
const { mkdir } = require('node:fs/promises');
const { pipeline } = require('node:stream/promises');
const PDFDocument = require('pdfkit');

const certificatesDirectory = path.join(__dirname, '..', 'certificates');

async function generateCertificate(studentName, completedTrail, date = new Date()) {
  if (typeof studentName !== 'string' || studentName.trim() === '') {
    throw new TypeError('Informe o nome do aluno.');
  }
  if (typeof completedTrail !== 'string' || completedTrail.trim() === '') {
    throw new TypeError('Informe a trilha concluída.');
  }
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new TypeError('A data do certificado deve ser uma data válida.');
  }

  const student = studentName.trim();
  const trail = completedTrail.trim();
  const issuedAt = date.toISOString();
  const formattedDate = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(date);
  const filePath = path.join(
    certificatesDirectory,
    `certificate-${randomUUID()}.pdf`,
  );

  await mkdir(certificatesDirectory, { recursive: true });

  const document = new PDFDocument({
    size: 'A4',
    layout: 'landscape',
    margin: 56,
  });
  const writeComplete = pipeline(document, createWriteStream(filePath));

  document
    .lineWidth(2)
    .strokeColor('#1e3a8a')
    .rect(24, 24, 794, 547)
    .stroke();
  document
    .fillColor('#1e3a8a')
    .fontSize(18)
    .text('GEO-EXPLORER', { align: 'center', characterSpacing: 2 });
  document.moveDown(2);
  document
    .fillColor('#111827')
    .fontSize(32)
    .text('Certificado de Conclusão', { align: 'center' });
  document.moveDown(1);
  document.fontSize(16).text('Certificamos que', { align: 'center' });
  document.moveDown(0.5);
  document
    .fillColor('#2563eb')
    .fontSize(30)
    .text(student, { align: 'center' });
  document.moveDown(1);
  document
    .fillColor('#111827')
    .fontSize(16)
    .text('concluiu a trilha de aprendizagem', { align: 'center' });
  document.moveDown(0.5);
  document.fontSize(22).text(trail, { align: 'center' });
  document.moveDown(1);
  document
    .fontSize(14)
    .text(`Emitido em ${formattedDate}`, { align: 'center' });
  document.moveDown(2);
  document
    .moveTo(330, document.y)
    .lineTo(510, document.y)
    .strokeColor('#6b7280')
    .stroke();
  document
    .moveDown(0.3)
    .fillColor('#4b5563')
    .fontSize(11)
    .text('Geo-Explorer', { align: 'center' });

  document.end();
  await writeComplete;

  return {
    studentName: student,
    completedTrail: trail,
    issuedAt,
    filePath,
  };
}

module.exports = { generateCertificate };
