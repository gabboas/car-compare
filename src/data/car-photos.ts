/**
 * One free photo per curated model, chosen from Wikidata's picture for the model (Wikimedia Commons file names).
 * Stored here instead of looked up live, so it works everywhere with no server call. Each photo has its own
 * author and licence on its Commons page, which the card links to. Key = "Make Model" as in car-database.ts.
 */
export const CAR_PHOTOS: Record<string, string> = {
  'Volkswagen Golf': "VW Golf GOAL (VIII, Facelift) – f 18042025.jpg",
  'Volkswagen Polo': "2018 Volkswagen Polo SE TSi 1.0 Front.jpg",
  'Volkswagen Passat': "Volkswagen Passat PHEV 001.jpg",
  'Volkswagen Tiguan': "Volkswagen Tiguan III IMG 8388.jpg",
  'Skoda Octavia': "Skoda Octavia IV Combi IMG 2617.jpg",
  'Skoda Fabia': "2018 Skoda Fabia SE MPi 1.0.jpg",
  'Skoda Kodiaq': "2018 Skoda Kodiaq Edition TDi.jpg",
  'Seat Leon': "SEAT Leon Cupra Mk1-2.jpg",
  'Seat Ibiza': "2026 SEAT Ibiza FR 6F Auto Zuerich 2025 DSC 3262.jpg",
  'Toyota Corolla': "2019-2022 Toyota Corolla G-X 1.8 3BA-ZRE212 (20220911).jpg",
  'Toyota Yaris': "2024 Toyota Yaris Hybrid Z.jpg",
  'Toyota RAV4': "2025 Toyota RAV4 Hybrid Z Prototype.jpg",
  'Toyota C-HR': "Toyota C-HR hybrid II GR Sport 1X7A1663.jpg",
  'Ford Focus': "2018 Ford Focus ST-Line X 1.0.jpg",
  'Ford Fiesta': "Ford Fiesta ST Line B479 Chrome Blue (1).jpg",
  'Ford Kuga': "Ford Kuga 2.5 Duratec FHEV AWD Active (III, Facelift) – f 01012025.jpg",
  'Hyundai Tucson': "Hyundai Tucson (NX5) N Line Auto Zuerich 2026 IMG 8704.jpg",
  'Hyundai i30': "2024 Hyundai i30 Wagon Auto Zuerich 2024 DSC 6744.jpg",
  'Hyundai i20': "Hyundai i20 1.0 T-GDI Trend (III, Facelift) – f 09022025.jpg",
  'Kia Sportage': "2025 Kia Sportage (NQ5) Automesse Ludwigsburg 2025 DSC 2532.jpg",
  'Kia Ceed': "2019 Kia Proceed GT ISG S-A 1.6 Front.jpg",
  'Kia Picanto': "2024 Kia Picanto (JA) IAA 2025 DSC 1271.jpg",
  'Nissan Qashqai': "Nissan Qashqai e-Power Automesse Ludwigsburg 2022 1X7A5924.jpg",
  'Nissan Juke': "2013 Nissan Juke Nismo Front Left.png",
  'Renault Clio': "Renault Clio R.S. Line (V) – f 17102021.jpg",
  'Renault Captur': "2024 Renault Captur II IMG 9306.jpg",
  'Peugeot 208': "Peugeot e-208 facelift 1X7A2502.jpg",
  'Peugeot 2008': "Peugeot e-2008 Facelift Autofrühling Ulm IMG 9302.jpg",
  'Peugeot 308': "2022 Peugeot 308 Allure Premium SW PureTech S&S Automatic 1.2 Front.jpg",
  'Citroen C3': "2020 Citroën C3 AIRCROSS front view in Brunei.jpg",
  'Opel Corsa': "Opel Corsa F IMG 5815.jpg",
  'Opel Astra': "Opel Astra L Electric Automesse Ludwigsburg 2023 1X7A0049.jpg",
  'Mazda 3': "Mazda3 (BP) X e-Skyactiv-X IMG 9015 (edit zm).jpg",
  'Mazda CX-5': "Mazda CX-5 (KI) Auto Zuerich 2025 DSC 3493.jpg",
  'Honda Civic': "Honda Civic (FE) Washington DC Metro Area, USA.jpg",
  'Honda Jazz': "2015-2017 Honda Fit Hybrid F Package.jpg",
  'BMW 3 Series': "BMW G20 (2022) 1X7A6120.jpg",
  'BMW 1 Series': "BMW F40 1X7A1835.jpg",
  'Audi A3': "AUDI A3 SEDAN (Typ 8Y) China (3).jpg",
  'Audi A4': "Audi A4 B9 sedans (FL) 1X7A6816.jpg",
  'Mercedes-Benz C-Class': "Mercedes-AMG C 43 (W206) IMG 7393.jpg",
  'Volvo XC60': "2017 Volvo XC60 Momentum T5 AWD Automatic 2.0 Front.jpg",
  'Dacia Sandero': "Dacia Sandero III 1X7A0382.jpg",
  'Dacia Duster': "Dacia Duster Salon de l'Auto.jpg",
  'Suzuki Swift': "Suzuki Swift (2024) hybrid DSC 7922.jpg",
  'Tesla Model 3': "Tesla Model 3 (2023) Autofrühling Ulm IMG 9282.jpg",
};

export type CarPhotoInfo = { url: string; page: string };

/** Photo (480 px wide) and Commons page for a model, or undefined if we have none. */
export function carPhotoFor(make: string, model: string): CarPhotoInfo | undefined {
  const file = CAR_PHOTOS[`${make} ${model}`];
  if (!file) return undefined;
  return {
    url: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=480`,
    page: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replace(/ /g, '_'))}`,
  };
}
