import { expect, it } from 'vitest';
import { rank, type RawgGame } from './rawg';

const g = (name: string, added: number, over: Partial<RawgGame> = {}): RawgGame => ({
  name, added, released: null, metacritic: null, ...over,
});

it('pone primero los conocidos que contienen lo buscado', () => {
  const found = rank([g('Zelda Alpha', 0), g('Mario', 9000), g("The Legend of Zelda: Majora's Mask", 1139)], 'zelda');
  expect(found.map((x) => x.title)).toEqual(["The Legend of Zelda: Majora's Mask", 'Zelda Alpha', 'Mario']);
});

it('une repetidos, arma el detalle y recorta títulos largos', () => {
  const nintendo = [{ platform: { name: 'Nintendo' } }];
  const found = rank(
    [g('Hades', 5, { released: '2020-09-17', metacritic: 93, parent_platforms: nintendo }), g('HADES', 1), g('Hades '.repeat(30), 0)],
    'hades',
  );
  expect(found).toHaveLength(2);
  expect(found[0]).toEqual({ id: 'hades', title: 'Hades', detail: '2020 · Nintendo', metacritic: 93 });
  expect(found[1].title.length).toBeLessThanOrEqual(80);
});
