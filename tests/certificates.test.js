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

const { execFile } = require('node:child_process');
const path = require('node:path');
const { promisify } = require('node:util');
const { unlink, readFile } = require('node:fs/promises');
const PDFDocument = require('pdfkit');
const { generateCertificate } = require('../server/certificates');

const execFileAsync = promisify(execFile);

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

  test(
    'gera um PDF real e estruturalmente válido em processo Node',
    async () => {
      const script = [
        "const { generateCertificate } = require('./server/certificates');",
        'generateCertificate(process.argv[1], process.argv[2], new Date(process.argv[3]))',
        '.then((certificate) => process.stdout.write(JSON.stringify(certificate)))',
        '.catch((error) => { console.error(error); process.exitCode = 1; });',
      ].join('\n');

      const { stdout } = await execFileAsync(
        process.execPath,
        [
          '-e',
          script,
          'Integration Student',
          'Python',
          '2026-12-10T12:00:00.000Z',
        ],
        { cwd: path.join(__dirname, '..'), windowsHide: true },
      );
      const certificate = JSON.parse(stdout);
      generatedFilePath = certificate.filePath;

      const pdf = await readFile(certificate.filePath);
      const pdfContents = pdf.toString('latin1');
      expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
      expect(pdfContents).toContain('/Type /Page');
      expect(pdfContents).toContain('%%EOF');
      expect(pdf.length).toBeGreaterThan(1000);
      expect(certificate.studentName).toBe('Integration Student');
      expect(certificate.completedTrail).toBe('Python');
    },
    30_000,
  );
});
