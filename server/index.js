const app = require('./app');

const host = process.env.HOST || '127.0.0.1';
const port = process.env.PORT === undefined ? 3000 : Number(process.env.PORT);

if (!Number.isInteger(port) || port < 0 || port > 65535) {
  throw new RangeError('PORT deve ser um inteiro entre 0 e 65535.');
}

const server = app.listen(port, host, () => {
  const address = server.address();
  const activePort =
    address && typeof address === 'object' ? address.port : port;
  console.log(`Geo-Explorer API disponível em http://${host}:${activePort}`);
});
