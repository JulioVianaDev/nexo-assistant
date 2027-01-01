import { serviceDeskArticles } from 'src/modules/seed/data/service-desk.seed';
import { HelpCenterService } from './help-center.service';

describe('HelpCenterService', () => {
  const service = new HelpCenterService({
    getAll: async () =>
      serviceDeskArticles.map((article) => ({
        ...article,
        id: article.code,
        createdAt: new Date(),
      })),
  });

  it.each([
    ['vpn erro 809', 'KB-001'],
    ['Qual o horário de atendimento?', 'KB-002'],
    ['minha conta do SAP está bloqueada', 'KB-004'],
    ['quero instalar um programa', 'KB-007'],
  ])('"%s" → %s first', async (query, code) => {
    const [first] = await service.search(query);
    expect(first.code).toBe(code);
  });

  it('returns nothing for unrelated subjects', async () => {
    await expect(
      service.search('ar-condicionado da sala'),
    ).resolves.toEqual([]);
  });
});
