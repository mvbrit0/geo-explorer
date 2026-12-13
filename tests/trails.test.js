const { displayTrail } = require('../server/trails');

describe('displayTrail', () => {
  test('exibe a trilha informada sem diferenciar maiúsculas e minúsculas', async () => {
    const output = jest.fn();
    const trail = await displayTrail('pYtHoN', output);

    expect(trail.tecnologia).toBe('Python');
    expect(JSON.parse(output.mock.calls[0][0]).tecnologia).toBe('Python');
  });

  test('informa quando a trilha não existe', async () => {
    await expect(displayTrail('Ruby', jest.fn())).rejects.toThrow(
      'Tecnologia não encontrada',
    );
  });
});
