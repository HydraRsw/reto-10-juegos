import { expect, it } from 'vitest';
import { pickCover, smallImage } from './covers';

const g = (name: string, image: string | null) => ({
  name, added: 0, released: null, metacritic: null,
  background_image: image && `https://media.rawg.io/media/games/${image}.jpg`,
});
const small = (image: string) => `https://media.rawg.io/media/crop/600/400/games/${image}.jpg`;

it('prefiere el título exacto y si no uno parecido', () => {
  expect(pickCover([g('Hades II', 'b'), g('Hades', 'a')], 'Hades')).toBe(small('a'));
  expect(pickCover([g('Pokémon Ruby, Sapphire, Emerald', 'c')], 'Pokémon Esmeralda')).toBe(small('c'));
  expect(pickCover([g('Otra cosa', 'd')], 'Mi juego')).toBeNull();
  expect(pickCover([g('Hades', null)], 'Hades')).toBeNull();
});

it('solo acepta imágenes de RAWG', () => {
  expect(smallImage('https://otro.sitio/media/games/a.jpg')).toBeNull();
  expect(smallImage(null)).toBeNull();
});
