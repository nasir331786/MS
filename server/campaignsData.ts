export interface CollectionCampaignSeed {
  slug: string;
  title: string;
  titleI18n: Record<string, string>;
  subtitle: string;
  subtitleI18n: Record<string, string>;
  editorialStory: string;
  inspirationNote: string;
  craftFocus: string;
  heroImage: string;
  secondaryImage: string;
  productSlugs: string[];
  isPrivePreview: boolean;
  earlyAccessDate: string;
  published: boolean;
  sortOrder: number;
}

export const INITIAL_COLLECTION_CAMPAIGNS: CollectionCampaignSeed[] = [
  {
    slug: "signature-collection",
    title: "The Signature Collection",
    titleI18n: {
      en: "The Signature Collection",
      ar: "مجموعة الدار الأيقونية",
      fr: "La Collection Signature",
    },
    subtitle: "Architectural Nidha silhouettes, draped satin coats, and the foundational grammar of MAISON SHAMIMA.",
    subtitleI18n: {
      en: "Architectural Nidha silhouettes, draped satin coats, and the foundational grammar of MAISON SHAMIMA.",
      ar: "قصات هندسية من قماش الندى والساتان المنسدل تجسد هوية شَمِيمَة.",
      fr: "Silhouettes architecturales en Nidha et manteaux en satin drapé.",
    },
    editorialStory:
      "Conceived as the enduring wardrobe of the house, The Signature Collection distils effortless movement into calibrated shoulder lines, sweeping cape sleeves, and balanced hem weight. Every silhouette is drafted for poised all-day fluidity—moving seamlessly from sunlit courtyard receptions to formal evening hospitality.",
    inspirationNote: "Inspired by sunlit colonnades, calligraphic drapery, and classic Gulf evening tailoring.",
    craftFocus: "Matt Korean Nidha, pleated chiffon movement, and pearl-scattered satin lapels.",
    heroImage: "/src/assets/images/maison_model_banner_1796404218737.jpg",
    secondaryImage: "/assets/products/fairouz-pearl-satin-open-abaya.jpg",
    productSlugs: [
      "yalwa-luxury-lace-abaya-set",
      "mahra-luxury-abaya-set",
      "shams-rainbow-crystal-abaya-set",
      "olive-aura-plisse-balloon-sleeve-abaya",
      "fairouz-pearl-scatter-satin-abaya",
      "loujain-collar-luxury-abaya-set",
      "rahma-pleated-luxury-abaya-set",
    ],
    isPrivePreview: false,
    earlyAccessDate: "",
    published: true,
    sortOrder: 1,
  },
  {
    slug: "crystal-collection",
    title: "The Crystal Collection",
    titleI18n: {
      en: "The Crystal Collection",
      ar: "مجموعة الكريستال",
      fr: "La Collection Cristal",
    },
    subtitle: "Faceted Swarovski work, sovereign jewel collars, and luminous refraction cut by hand.",
    subtitleI18n: {
      en: "Faceted Swarovski work, sovereign jewel collars, and luminous refraction cut by hand.",
      ar: "تطريزات كريستال سواروفسكي وياقات مرصعة تنعكس مع الضوء بأناقة مترفة.",
      fr: "Cristaux taillés à la main, cols souverains et broderies lumineuses.",
    },
    editorialStory:
      "Light sits at the centre of The Crystal Collection. Rather than overwhelming the garment, claw-set crystals and silver-cut glass beads trace high necklines, cape shoulders, and fine French lace cuffs so every gesture catches warm evening illumination.",
    inspirationNote: "Drawn from refracted lantern light across pale stone and deep cobalt evening skies.",
    craftFocus: "Multi-faceted crystal collars, tonal bead framing, and silk-crepe lining balance.",
    heroImage: "/assets/products/collection-crystal-lace-abayas.png",
    secondaryImage: "/assets/aistudio/image_2980f215.png",
    productSlugs: [
      "thana-pure-silk-swarovski",
      "queen-mother-luxury-lace-abaya-set",
      "saa-gold-lace-luxury-abaya-set",
      "shams-saffron-cape-crystal-kaftan",
      "neelam-cobalt-sapphire-sovereign-kaftan",
      "azzurra-cerulean-hooded-shield-kaftan",
      "samaa-periwinkle-silver-crest-kaftan",
    ],
    isPrivePreview: false,
    earlyAccessDate: "",
    published: true,
    sortOrder: 2,
  },
  {
    slug: "evening-collection",
    title: "The Evening Collection",
    titleI18n: {
      en: "The Evening Collection",
      ar: "مجموعة السهرة الفاخرة",
      fr: "La Collection Soirée",
    },
    subtitle: "Obsidian pearl capes, crimson silk plissé, and velvet jewel collars tailored for grand receptions.",
    subtitleI18n: {
      en: "Obsidian pearl capes, crimson silk plissé, and velvet jewel collars tailored for grand receptions.",
      ar: "عباءات مخملية وكابات سوداء مرصعة باللؤلؤ لأمسيات الضيافة والمناسبات الكبرى.",
      fr: "Capes noires ornées de perles, soie plissée carmin et cols bijoux de soirée.",
    },
    editorialStory:
      "When dusk settles over private receptions and gala dinners, presence shifts toward deeper saturated tones and sculptural drapery. The Evening Collection pairs pitch-black pearl cascades and cowl capes with crimson silk plissé and blush velvet collars.",
    inspirationNote: "Nocturnal poise in obsidian black, deep crimson, and luminous rose velvet.",
    craftFocus: "Cowl-back pearl cascading, velvet jewel yokes, and weighted evening chiffon sleeves.",
    heroImage: "/assets/products/layali-noir-pearl-cape-abaya.jpg",
    secondaryImage: "/src/assets/images/kaftan_noir_lifestyle_1796631336608.jpg",
    productSlugs: [
      "samira-midnight-cowl-cape-abaya",
      "soraya-cascading-pearl-open-cape",
      "zaynab-imperial-beaded-capelet-abaya",
      "layali-noir-pearl-cape-abaya",
      "qirmiz-crimson-silk-plisse-kaftan",
      "layla-obsidian-crystal-collar-kaftan",
      "nargis-blush-velvet-jewel-collar-kaftan",
    ],
    isPrivePreview: false,
    earlyAccessDate: "",
    published: true,
    sortOrder: 3,
  },
  {
    slug: "bridal-collection",
    title: "The Bridal Collection",
    titleI18n: {
      en: "The Bridal Collection",
      ar: "مجموعة العرائس",
      fr: "La Collection Nuptiale",
    },
    subtitle: "Luminous alabaster capes, winged pearl lace, and ceremonial couture crafted for sacred milestones.",
    subtitleI18n: {
      en: "Luminous alabaster capes, winged pearl lace, and ceremonial couture crafted for sacred milestones.",
      ar: "تصاميم عرائسية بيضاء وعاجية بالكابات المطرزة باللؤلؤ والكريستال.",
      fr: "Capes d'albâtre lumineuses, dentelle perlée et silhouettes nuptiales d'apparat.",
    },
    editorialStory:
      "Designed for nikkah ceremonies, katb el-kitab mornings, and white-tie family celebrations, The Bridal Collection balances regal train lengths and cathedral capelets with weightless ivory silks and pearl embroidery that move like heirloom veil work.",
    inspirationNote: "Quiet radiance in warm alabaster, pearl ivory, and champagne-gold botanical reliefs.",
    craftFocus: "Scalloped pearl capelets, crystal-leaf bridal cloaks, and double-lined opaque crepes.",
    heroImage: "/assets/products/collection-bridal-abayas.png",
    secondaryImage: "/assets/products/nura-crystal-veil-bridal-abaya.jpg",
    productSlugs: [
      "al-kimba-bridal-abaya-set",
      "queen-mother-bridal-abaya-set",
      "jawhara-scalloped-pearl-capelet-abaya",
      "nura-crystal-leaf-bridal-cloak-set",
      "safiya-draped-pearl-capelet-abaya",
      "yasmin-blossom-couture-cape-abaya",
      "aliyah-cathedral-chevron-cape-abaya",
      "amina-alabaster-onyx-rose-belted-kaftan",
      "firdous-ivory-botanical-gold-coat-kaftan",
    ],
    isPrivePreview: false,
    earlyAccessDate: "",
    published: true,
    sortOrder: 4,
  },
  {
    slug: "kaftan-edit",
    title: "The Kaftan Edit",
    titleI18n: {
      en: "The Kaftan Edit",
      ar: "مختارات القفطان الملكي",
      fr: "L'Édition Caftan",
    },
    subtitle: "Fluid silk capes, saturated saffron and fuchsia drapery, and modern heirloom kaftans.",
    subtitleI18n: {
      en: "Fluid silk capes, saturated saffron and fuchsia drapery, and modern heirloom kaftans.",
      ar: "قفاطين حريرية منسدلة بألوان الزعفران والوردي والتركواز مع تطريز يدوي متقن.",
      fr: "Caftans fluides en soie, cape safran et broderies joyaux contemporaines.",
    },
    editorialStory:
      "Created as an independent chapter alongside our abayas, The Kaftan Edit celebrates effortless resort grandeur and formal majesty. Rich mineral shades—from saffron gold and fuchsia silk to serene turquoise mist—are anchored by sculptural collar embellishment.",
    inspirationNote: "Coastal palaces, twilight courtyards, and heritage silk dyeing.",
    craftFocus: "Cape-overlaid bodices, jacquard bronze trims, and jewel-encrusted necklines.",
    heroImage: "/src/assets/images/kaftan_collection_hero_1796631338591.jpg",
    secondaryImage: "/assets/aistudio/image_1b54ab36.png",
    productSlugs: [
      "shams-saffron-cape-crystal-kaftan",
      "gulbahar-fuchsia-gold-tassel-kaftan",
      "firoza-cream-turquoise-mist-kaftan",
      "noor-ivory-jacquard-bronze-beaded-kaftan",
      "qirmiz-crimson-silk-plisse-kaftan",
      "nargis-blush-velvet-jewel-collar-kaftan",
    ],
    isPrivePreview: false,
    earlyAccessDate: "",
    published: true,
    sortOrder: 5,
  },
  {
    slug: "art-of-hand-beading",
    title: "The Art of Hand-Beading",
    titleI18n: {
      en: "The Art of Hand-Beading",
      ar: "فن التطريز والشك اليدوي",
      fr: "L'Art de la Broderie Main",
    },
    subtitle: "Dedicated to intensive artisan needlework, bronze seed-bead shading, and delicate metallic thread.",
    subtitleI18n: {
      en: "Dedicated to intensive artisan needlework, bronze seed-bead shading, and delicate metallic thread.",
      ar: "تكريم لأيادي الحرفيين المهرة في التطريز اليدوي بالخرز والمعدن والخيوط الدقيقة.",
      fr: "Savoir-faire d'atelier dédié à la broderie perlée et aux fils métalliques.",
    },
    editorialStory:
      "Each garment in this study honours hours of steady hand-guided stitching over wooden tambour frames. Bronze seed beads, freshwater-toned pearls, and botanical thread reliefs create tactile depth engineered never to catch or distort the drape.",
    inspirationNote: "Slow craft, tonal gradient beading, and heritage embroidery discipline.",
    craftFocus: "Hand-sewn cuff medallions, shoulder cape beading, and fine metallic edging.",
    heroImage: "/assets/products/collection-handbeaded-abayas.jpg",
    secondaryImage: "/assets/products/fairouz-pearl-satin-detail.jpg",
    productSlugs: [
      "haya-handbeaded-abaya-set",
      "dhahab-gold-luxury-abaya-set",
      "hind-dainty-lace-abaya-set",
      "nana-dainty-luxury-lace-abaya-set",
      "maryam-botanical-lace-cape-abaya",
      "gulbahar-fuchsia-gold-tassel-kaftan",
      "noor-ivory-jacquard-bronze-beaded-kaftan",
    ],
    isPrivePreview: false,
    earlyAccessDate: "",
    published: true,
    sortOrder: 6,
  },
  {
    slug: "exclusive-limited-editions",
    title: "Exclusive Limited Editions",
    titleI18n: {
      en: "Exclusive Limited Editions",
      ar: "الإصدارات المحدودة الحصرية",
      fr: "Éditions Limitées Exclusives",
    },
    subtitle: "Small-batch creations cut from scarce silks and finite crystal trims — presented with Maison Privé priority.",
    subtitleI18n: {
      en: "Small-batch creations cut from scarce silks and finite crystal trims — presented with Maison Privé priority.",
      ar: "تصاميم نادرة بكميات محدودة من أفخم الحرير والتطريز اليدوي بأولوية خاصة لأعضاء الدار.",
      fr: "Pièces en série limitée taillées dans des soies rares avec accès prioritaire Maison Privé.",
    },
    editorialStory:
      "Certain fabrics and antique crystal lots enter the atelier in strictly numbered quantities. Once these bolt lengths and artisanal trims are exhausted, each piece closes into the archive—offering collectors enduring rarity and bespoke fitting consultations.",
    inspirationNote: "Finite atelier bolts, numbered handwork, and collector silhouettes.",
    craftFocus: "Pure silk overlays, botanical gold-crystal coats, and cathedral trains.",
    heroImage: "/src/assets/images/maison_salon_showcase_1796404219340.jpg",
    secondaryImage: "/assets/aistudio/image_4346bbda.png",
    productSlugs: [
      "thana-pure-silk-swarovski",
      "firdous-ivory-botanical-gold-coat-kaftan",
      "neelam-cobalt-sapphire-sovereign-kaftan",
      "aliyah-cathedral-chevron-cape-abaya",
      "layali-noir-pearl-cape-abaya",
    ],
    isPrivePreview: true,
    earlyAccessDate: "Maison Privé Salon Priority",
    published: true,
    sortOrder: 7,
  },
];
