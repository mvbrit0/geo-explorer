const challengeData = require('../data/challenges.json');
const { selectRandomChallenge } = require('../server/challenges');

describe('selectRandomChallenge', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('seleciona um desafio da tecnologia e do nível informados', async () => {
    jest.spyOn(Math, 'random').mockReturnValue(0);
    const challenge = await selectRandomChallenge(
      'jAvAsCrIpT',
      'INTERMEDIÁRIO',
    );
    const expectedChallenges = challengeData.find(
      ({ language }) => language === 'JavaScript',
    ).levels.intermediário;

    expect(challenge).toEqual(expectedChallenges[0]);
  });

  test('informa quando a tecnologia não existe', async () => {
    await expect(
      selectRandomChallenge('Ruby', 'iniciante'),
    ).rejects.toThrow('Tecnologia "Ruby" não encontrada');
  });

  test('informa quando o nível não existe para a tecnologia', async () => {
    await expect(
      selectRandomChallenge('Java', 'especialista'),
    ).rejects.toThrow('Nível "especialista" não encontrado');
  });
});
