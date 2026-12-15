// TEMPORARY STOCK PHOTOS for the client preview only.
// Openly licensed (Creative Commons / CC0) photos from Wikimedia Commons, Flickr and The Met, so the preview isn't all grey.
// They show real people and other makers' cloth, not Asòòkè Palace products: replace them all with the client's own photos
// before launch. Set useStockPhotos to false to go back to the grey placeholders everywhere.
export const useStockPhotos = false

type Credit = { creator: string; license: string; source: string; url: string }

/** Credits are required by the CC BY / BY-SA licences and are listed on /credits. */
export const photoCredits: Record<string, Credit> = {
  'alaari-fila': { creator: 'Aduagba3687', license: 'CC BY-SA 4.0', source: 'Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:Orisirisi_fila.jpg' },
  'alaari-gele': { creator: 'Jamie Tubers', license: 'CC BY-SA 4.0', source: 'Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:A_Nigerian_Yoruba_bride_in_a_lace_Buba_blouse,_with_Ipele_and_the_gele_headtie_made_from_contemporary_Aso_Oke.jpg' },
  'alaari-ipele': { creator: 'Pet002', license: 'CC BY 4.0', source: 'Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:Aso_oke_making_process111.jpg' },
  'cat-agbada': { creator: 'Benbaahi', license: 'CC BY-SA 4.0', source: 'Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:ADEWALE_STEPHEN_IN_AGBADA.jpg' },
  'cat-aso-ebi': { creator: 'Jamie Tubers', license: 'CC BY-SA 4.0', source: 'Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:A_Nigerian_Yoruba_woman_in_a_lace_Buba_blouse,_with_Ipele_and_the_gele_headtie_made_from_contemporary_Aso_Oke_and_A_man_in_Agbada2.jpg' },
  'cat-fila': { creator: 'Oramfe', license: 'CC BY-SA 4.0', source: 'Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:Fila_Onide_caps_of_Yoruba_men.jpg' },
  'cat-gele': { creator: 'Jamie Tubers', license: 'CC BY-SA 4.0', source: 'Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:A_Nigerian_Yoruba_bride_in_a_lace_buba_blouse_and_the_gele_Headtie_made_from_contemporary_Aso_oke.jpg' },
  'cat-ipele': { creator: 'Bibiire1', license: 'CC BY-SA 4.0', source: 'Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:Yoruba_traditional_attire.jpg' },
  'cat-iro': { creator: 'Timiadekola', license: 'CC BY-SA 4.0', source: 'Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:Osogbo_Ogun_Festival_2026_(%C3%8Cy%C3%A1_%E1%BB%8C%E1%B9%A3un_of_%E1%BB%8C%E1%B9%A3ogboland).jpg' },
  'ebi-agbada': { creator: 'Tajudeen riliwan', license: 'CC BY-SA 4.0', source: 'Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:My_Agbada.jpg' },
  'ebi-couple': { creator: 'Laolu Steel', license: 'CC BY-SA 4.0', source: 'Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:Nigerian_Culture.jpg' },
  'ebi-fila': { creator: 'Aduagba3687', license: 'CC BY-SA 4.0', source: 'Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:Fila_Yoruba_lorisirisi.jpg' },
  'ebi-gele': { creator: 'selectastyle', license: 'CC BY-SA 2.0', source: 'Flickr', url: 'https://www.flickr.com/photos/131913051@N02/18264879095' },
  'ebi-gele-ipele': { creator: 'Jamie Tubers', license: 'CC BY-SA 4.0', source: 'Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:A_Nigerian_Yoruba_woman_in_a_lace_Buba_blouse,_with_Ipele_and_the_gele_headtie_made_from_contemporary_Aso_Oke_and_A_man_in_Agbada.jpg' },
  'ebi-ipele': { creator: 'Ayonitemi22', license: 'CC BY-SA 4.0', source: 'Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:Nigerian_made_mats.jpg' },
  'ebi-iro-buba': { creator: 'Bamjos', license: 'CC BY-SA 4.0', source: 'Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:Yoruba_Traditional_wedding_attire.jpg' },
  'ebi-iro-ipele': { creator: 'Bibiire1', license: 'CC BY-SA 4.0', source: 'Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:Yoruba_traditonal_attire_display1.jpg' },
  'etu-agbada': { creator: 'Ayobami99', license: 'CC BY-SA 4.0', source: 'Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:Nigerian_Agbada.jpg' },
  'etu-fila': { creator: 'Wiseremi', license: 'CC BY-SA 4.0', source: 'Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:Yoruba_Fila_style.jpg' },
  'etu-gele': { creator: 'Bamjos', license: 'CC BY-SA 4.0', source: 'Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:Yoruba_Traditional_wedding_attire_2.jpg' },
  'etu-iro': { creator: 'Oramfe', license: 'CC BY-SA 4.0', source: 'Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:Aso_Owo_(Aso_Oke)_of_Etu_Style2.jpg' },
  'gold-gele': { creator: 'Fhadekhemmy', license: 'CC BY-SA 4.0', source: 'Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:A_Nigerian_Yoruba_veiled_Bride_Wedding.JPG' },
  'hero': { creator: 'Bibiire1', license: 'CC BY-SA 4.0', source: 'Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:Yoruba_traditonal_attire_display2.jpg' },
  'sanyan-agbada': { creator: 'Samuel Tobbytex007', license: 'CC BY-SA 4.0', source: 'Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:SEE_ME_SEE_AGBADA.jpg' },
  'sanyan-ipele': { creator: 'themet', license: 'CC0 1.0', source: 'The Metropolitan Museum of Art (via rawpixel)', url: 'https://www.rawpixel.com/image/8080187/womans-shawl-aso-oke' },
  'sanyan-set': { creator: 'Pet002', license: 'CC BY 4.0', source: 'Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:Aso_oke_making_process_a_RAW.jpg' },
}

/** Path to the stock photo for a slot key (product id, "cat-<slug>", banner or page key), if there is one. */
export const stockPhoto = (key: string) => (useStockPhotos && key in photoCredits ? `/stock/${key}.jpg` : undefined)

// Brand images generated for this site (Codex). Any src/assets/brand/<key>.jpg is used for that slot,
// regardless of the stock switch. They take priority over stock photos.
const brandFiles = import.meta.glob('../assets/brand/*.jpg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
const brandPhotos: Record<string, string> = Object.fromEntries(
  Object.entries(brandFiles).map(([path, url]) => [path.split('/').pop()!.replace('.jpg', ''), url]),
)

/** The photo for a slot key: a generated brand image, else a stock photo (if switched on), else nothing (grey placeholder). */
export const photoFor = (key: string) => brandPhotos[key] ?? stockPhoto(key)
