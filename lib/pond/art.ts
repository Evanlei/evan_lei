// The painted art in public/pond/: the pond picture (day and night), seven koi
// and a few plants. The koi and plants were cut out of flat backdrops, so they
// have transparent edges. Everything loads in the background; the code-drawn
// versions show until it arrives, and stay if loading fails.

export type Art = {
  pond: HTMLImageElement;
  koi: HTMLImageElement[];
  pads: HTMLImageElement[];
  lotus: HTMLImageElement;
  maple: HTMLImageElement;
};

const BASE = "/pond/";

function load(name: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`could not load ${name}`));
    img.src = BASE + name;
  });
}

/** Everything needed for the daytime pond. Resolves to null if any of it fails. */
export async function loadArt(): Promise<Art | null> {
  try {
    const [pond, lotus, maple, ...rest] = await Promise.all([
      load("pond.jpg"),
      load("lotus.webp"),
      load("maple.webp"),
      ...[1, 2, 3, 4, 5, 6, 7].map((i) => load(`koi${i}.webp`)),
      load("pad1.webp"),
      load("pad2.webp"),
    ]);
    return { pond, lotus, maple, koi: rest.slice(0, 7), pads: rest.slice(7) };
  } catch {
    return null;
  }
}

/** The night pond is only needed after dark, so it loads separately. */
export function loadNightPond(): Promise<HTMLImageElement | null> {
  return load("pond-night.jpg").catch(() => null);
}
