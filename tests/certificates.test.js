jest.mock('pdfkit', () => {
  const { PassThrough } = require('node:stream');
  const methods = [
    'lineWidth',
    'strokeColor',
    'rect',
    'stroke',
    'fillColor',
    'fontSize',
    'text',
    'moveDown',
    'moveTo',
    'lineTo',
  ];

  return jest.fn().mockImplementation(() => {
    const document = new PassThrough();
    for (const method of methods) {
      document[method] = jest.fn().mockReturnValue(document);
    }
    document.y = 500;
    const finish = document.end.bind(document);
    document.end = jest.fn(() => finish(Buffer.from('%PDF-mock')));
    return document;
  });
});

const { unlink, readFile } = require('node:fs/promises');
const PDFDocument = require('pdfkit');
const { generateCertificate } = require('../server/certificates');

describe('generateCertificate', () => {
  let generatedFilePath;

  afterEach(async () => {
    if (generatedFilePath) {
      await unlink(generatedFilePath);
      generatedFilePath = undefined;
    }
    jest.clearAllMocks();
  });

  test('gera e salva um certificado em PDF com os dados informados', async () => {
    const issuedDate = new Date('2026-12-10T12:00:00.000Z');
    const certificate = await generateCertificate(
      'Ana Exemplo',
      'JavaScript',
      issuedDate,
    );
    generatedFilePath = certificate.filePath;

    const pdf = await readFile(certificate.filePath);
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
    expect(certificate.studentName).toBe('Ana Exemplo');
    expect(certificate.completedTrail).toBe('JavaScript');
    expect(certificate.issuedAt).toBe(issuedDate.toISOString());
    expect(PDFDocument.mock.results[0].value.text).toHaveBeenCalledWith(
      'Ana Exemplo',
      { align: 'center' },
    );
  });

  test('exige o nome do aluno e a trilha concluída', async () => {
    await expect(
      generateCertificate('', 'JavaScript'),
    ).rejects.toThrow('Informe o nome do aluno');
    await expect(
      generateCertificate('Ana', ' '),
    ).rejects.toThrow('Informe a trilha concluída');
  });
});
