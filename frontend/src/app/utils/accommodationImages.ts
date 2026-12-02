function imagePaths(folder: string, images: Array<[string, number[]]>) {
  return images.flatMap(([time, variants]) => variants.map(variant => {
    const suffix = variant ? ` (${variant})` : "";
    const filename = `WhatsApp Image 2026-11-30 at ${time}${suffix}.jpeg`;
    return `/${encodeURIComponent(folder)}/${encodeURIComponent(filename)}`;
  }));
}

export const ACCOMMODATION_GALLERIES: Record<string, string[]> = {
  KAN01: imagePaths("Cabana kanarô", [["23.07.31", [0, 1, 2, 3]], ["23.07.32", [0, 1, 2, 3]], ["23.07.33", [0]]]),
  CAI01: imagePaths("Chalé caiapó", [["23.06.45", [0, 1]], ["23.06.46", [0, 1]]]),
  KAM01: imagePaths("Chalé kamaiurá", [["23.03.57", [0, 1]], ["23.03.58", [0, 1]]]),
  GUA01: imagePaths("Suite guarani", [["23.08.20", [0, 1, 2]]]),
  TIC01: imagePaths("Suite ticuna", [["23.05.44", [0]], ["23.05.45", [0]]]),
};

export const EXTERIOR_IMAGES = imagePaths("Area externa", [["23.08.58", [0, 1]], ["23.08.59", [0, 1, 2, 3]]]);

export function getAccommodationGallery(id: string) {
  return ACCOMMODATION_GALLERIES[id] || [];
}
