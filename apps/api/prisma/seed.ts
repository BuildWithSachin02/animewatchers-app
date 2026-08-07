import "dotenv/config";
import { PrismaClient, AnimeType, AnimeStatus, Role } from "@prisma/client";
import { hashPassword } from "../src/lib/password";

const prisma = new PrismaClient();

const GENRES = [
  "Action", "Adventure", "Comedy", "Drama", "Fantasy", "Horror",
  "Mystery", "Romance", "Sci-Fi", "Slice of Life", "Sports", "Supernatural",
  "Thriller", "Mecha", "Psychological", "Historical", "Music", "Seinen",
];

const STUDIOS = [
  { name: "Studio Sunrise", country: "Japan", founded: 1972 },
  { name: "MAPPA", country: "Japan", founded: 2011 },
  { name: "Wit Studio", country: "Japan", founded: 2012 },
  { name: "Bones", country: "Japan", founded: 1998 },
  { name: "ufotable", country: "Japan", founded: 2000 },
  { name: "CloverWorks", country: "Japan", founded: 2018 },
  { name: "Madhouse", country: "Japan", founded: 1972 },
  { name: "Kyoto Animation", country: "Japan", founded: 1981 },
];

interface SeedAnime {
  title: string;
  titleEnglish: string;
  titleJapanese: string;
  synopsis: string;
  type: AnimeType;
  status: AnimeStatus;
  season: "WINTER" | "SPRING" | "SUMMER" | "FALL";
  year: number;
  durationPerEpisode: number;
  rating: number;
  popularity: number;
  views: number;
  trendingScore: number;
  source: string;
  director: string;
  studio: string;
  genres: string[];
  countries: string[];
  languages: string[];
  tags: string[];
  episodeCount: number;
  characters: { name: string; role: string; va: string }[];
}

const ANIME: SeedAnime[] = [
  {
    title: "Crimson Blade Chronicles",
    titleEnglish: "Crimson Blade Chronicles",
    titleJapanese: "紅刃戦記",
    synopsis:
      "In a world where sword clans protect the realm from shadow beasts, a young swordsman discovers he wields the legendary crimson blade — a weapon that both saves and consumes its wielder.",
    type: "TV", status: "ONGOING", season: "SUMMER", year: 2025, durationPerEpisode: 24,
    rating: 8.7, popularity: 98, views: 8452000, trendingScore: 92.4,
    source: "Light Novel", director: "Akira Sato", studio: "MAPPA",
    genres: ["Action", "Adventure", "Fantasy"], countries: ["Japan"], languages: ["Japanese", "English"],
    tags: ["sword", "clans", "dark fantasy", "coming of age"], episodeCount: 12,
    characters: [
      { name: "Ren Kurosawa", role: "MAIN", va: "Yuki Kaji" },
      { name: "Aoi Tachibana", role: "MAIN", va: "Saori Hayami" },
      { name: "Goro Akamine", role: "SUPPORTING", va: "Kenjiro Tsuda" },
    ],
  },
  {
    title: "Stellar Drift",
    titleEnglish: "Stellar Drift",
    titleJapanese: "星間漂流",
    synopsis:
      "After Earth's collapse, a salvage crew drifts through the remains of the solar system, chasing a signal that may hold the key to humanity's rebirth.",
    type: "TV", status: "COMPLETED", season: "FALL", year: 2024, durationPerEpisode: 23,
    rating: 8.9, popularity: 95, views: 12040000, trendingScore: 84.1,
    source: "Original", director: "Haruka Mori", studio: "Bones",
    genres: ["Sci-Fi", "Drama", "Adventure"], countries: ["Japan"], languages: ["Japanese", "English", "Spanish"],
    tags: ["space", "survival", "found family"], episodeCount: 24,
    characters: [
      { name: "Nova Reyes", role: "MAIN", va: "Mamoru Miyano" },
      { name: "Iris Chen", role: "MAIN", va: "Kana Hanazawa" },
      { name: "Chief Okafor", role: "SUPPORTING", va: "Hochu Otsuka" },
    ],
  },
  {
    title: "Mystic Academy",
    titleEnglish: "Mystic Academy",
    titleJapanese: "神秘の学園",
    synopsis:
      "A quirky academy for young mages hides a dangerous secret beneath its halls. Five misfit students must uncover the truth before the barrier protecting the school falls.",
    type: "TV", status: "ONGOING", season: "SUMMER", year: 2025, durationPerEpisode: 24,
    rating: 7.9, popularity: 88, views: 5321000, trendingScore: 76.8,
    source: "Manga", director: "Rin Takahashi", studio: "CloverWorks",
    genres: ["Fantasy", "Comedy", "Mystery"], countries: ["Japan"], languages: ["Japanese"],
    tags: ["school", "magic", "hidden secrets"], episodeCount: 12,
    characters: [
      { name: "Yumi Akaboshi", role: "MAIN", va: "Aoi Yuuki" },
      { name: "Taro Iijima", role: "MAIN", va: "Natsuki Hanae" },
    ],
  },
  {
    title: "Neon Requiem",
    titleEnglish: "Neon Requiem",
    titleJapanese: "ネオン鎮魂曲",
    synopsis:
      "In a rain-soaked cyberpunk city, a detective with a haunted past hunts down a rogue AI that has started taking human form.",
    type: "TV", status: "COMPLETED", season: "WINTER", year: 2023, durationPerEpisode: 25,
    rating: 9.0, popularity: 93, views: 15230000, trendingScore: 79.3,
    source: "Original", director: "Koji Yamada", studio: "Madhouse",
    genres: ["Sci-Fi", "Thriller", "Psychological"], countries: ["Japan", "USA"], languages: ["Japanese", "English"],
    tags: ["cyberpunk", "noir", "ai"], episodeCount: 13,
    characters: [
      { name: "Jin Katsuragi", role: "MAIN", va: "Toshiyuki Toyonaga" },
      { name: "ECHO", role: "MAIN", va: "Shizuka Itou" },
    ],
  },
  {
    title: "Cherry Blossom High",
    titleEnglish: "Cherry Blossom High",
    titleJapanese: "桜ヶ丘高校",
    synopsis:
      "A gentle coming-of-age story following the members of a high school drama club through their last year together — friendships, first loves, and graduation.",
    type: "TV", status: "COMPLETED", season: "SPRING", year: 2024, durationPerEpisode: 23,
    rating: 8.5, popularity: 86, views: 6890000, trendingScore: 71.2,
    source: "Manga", director: "Miho Tanaka", studio: "Kyoto Animation",
    genres: ["Slice of Life", "Drama", "Romance"], countries: ["Japan"], languages: ["Japanese"],
    tags: ["school", "drama club", "heartfelt"], episodeCount: 12,
    characters: [
      { name: "Sakura Hanai", role: "MAIN", va: "Tomoyo Kurosawa" },
      { name: "Kenta Morishita", role: "MAIN", va: "Kaito Ishikawa" },
    ],
  },
  {
    title: "Iron Cyclone",
    titleEnglish: "Iron Cyclone",
    titleJapanese: "鉄の旋風",
    synopsis:
      "An underground racing series pushes pilots and their armored mecha to the absolute limit. Rookie driver Yuzu enters to save her family's failing garage.",
    type: "TV", status: "ONGOING", season: "SPRING", year: 2025, durationPerEpisode: 24,
    rating: 8.1, popularity: 84, views: 4120000, trendingScore: 68.9,
    source: "Manga", director: "Sota Iwasaki", studio: "Wit Studio",
    genres: ["Sports", "Mecha", "Action"], countries: ["Japan"], languages: ["Japanese", "English"],
    tags: ["racing", "mecha", "rivalry"], episodeCount: 12,
    characters: [
      { name: "Yuzu Momochi", role: "MAIN", va: "Rie Takahashi" },
      { name: "Blaze Nakamura", role: "SUPPORTING", va: "Yoshimasa Hosoya" },
    ],
  },
  {
    title: "Spirits of the North",
    titleEnglish: "Spirits of the North",
    titleJapanese: "北方の精霊",
    synopsis:
      "In a frozen frontier, a shrine maiden bonds with ancient spirits to quell the winter that never ends. A breathtaking story of myth, sacrifice, and nature.",
    type: "TV", status: "COMPLETED", season: "FALL", year: 2022, durationPerEpisode: 24,
    rating: 8.8, popularity: 90, views: 9980000, trendingScore: 74.6,
    source: "Novel", director: "Emi Nakamura", studio: "ufotable",
    genres: ["Fantasy", "Drama", "Supernatural"], countries: ["Japan"], languages: ["Japanese"],
    tags: ["spirits", "winter", "mythology"], episodeCount: 24,
    characters: [
      { name: "Kaguya", role: "MAIN", va: "Yui Horie" },
      { name: "Shirogane", role: "MAIN", va: "Takahiro Sakurai" },
    ],
  },
  {
    title: "Quantum Duel",
    titleEnglish: "Quantum Duel",
    titleJapanese: "量子決闘",
    synopsis:
      "Top-tier duelists strap into quantum rigs that bend reality itself. Eight-year champion Akira faces a new challenger who fights without emotion — and without mercy.",
    type: "TV", status: "UPCOMING", season: "FALL", year: 2026, durationPerEpisode: 24,
    rating: 0, popularity: 80, views: 0, trendingScore: 55.0,
    source: "Game", director: "Naoki Ito", studio: "Studio Sunrise",
    genres: ["Action", "Sci-Fi", "Sports"], countries: ["Japan"], languages: ["Japanese"],
    tags: ["dueling", "esports", "vr"], episodeCount: 12,
    characters: [
      { name: "Akira Shima", role: "MAIN", va: "Junya Enoki" },
    ],
  },
  {
    title: "The Last Library",
    titleEnglish: "The Last Library",
    titleJapanese: "最後の図書館",
    synopsis:
      "When all books are burned, one librarian preserves the last library inside her mind — and a young thief must steal the stories before they fade forever.",
    type: "MOVIE", status: "COMPLETED", season: "SUMMER", year: 2024, durationPerEpisode: 110,
    rating: 9.1, popularity: 91, views: 8110000, trendingScore: 82.5,
    source: "Original", director: "Aya Fujisawa", studio: "MAPPA",
    genres: ["Fantasy", "Drama", "Adventure"], countries: ["Japan"], languages: ["Japanese", "English"],
    tags: ["movies", "book", "post-apocalyptic"], episodeCount: 1,
    characters: [
      { name: "Elara", role: "MAIN", va: "Maaya Sakamoto" },
      { name: "Finn", role: "MAIN", va: "Kensho Ono" },
    ],
  },
  {
    title: "Echoes of War",
    titleEnglish: "Echoes of War",
    titleJapanese: "戦の残響",
    synopsis:
      "A war-hardened general receives letters from the future — warnings of a war she must prevent, written in her own hand.",
    type: "OVA", status: "COMPLETED", season: "WINTER", year: 2023, durationPerEpisode: 40,
    rating: 8.3, popularity: 75, views: 2240000, trendingScore: 61.7,
    source: "Manga", director: "Ren Aoki", studio: "Bones",
    genres: ["Action", "Historical", "Drama"], countries: ["Japan"], languages: ["Japanese"],
    tags: ["war", "time", "military"], episodeCount: 4,
    characters: [
      { name: "Serena Voss", role: "MAIN", va: "Miyuki Sawashiro" },
    ],
  },
];

async function main() {
  console.log("🌱 Seeding database...");

  for (const name of GENRES) {
    await prisma.genre.upsert({
      where: { name },
      update: {},
      create: { name, slug: slugify(name) },
    });
  }
  console.log(`  ✓ ${GENRES.length} genres`);

  const studioMap = new Map<string, string>();
  for (const s of STUDIOS) {
    const studio = await prisma.studio.upsert({
      where: { name: s.name },
      update: {},
      create: { name: s.name, slug: slugify(s.name), country: s.country, founded: s.founded },
    });
    studioMap.set(s.name, studio.id);
  }
  console.log(`  ✓ ${STUDIOS.length} studios`);

  const characterCache = new Map<string, string>();
  const vaCache = new Map<string, string>();

  async function getCharacter(name: string): Promise<string> {
    if (characterCache.has(name)) return characterCache.get(name)!;
    const c = await prisma.character.create({ data: { name } });
    characterCache.set(name, c.id);
    return c.id;
  }

  async function getVoiceActor(name: string): Promise<string> {
    if (vaCache.has(name)) return vaCache.get(name)!;
    const v = await prisma.voiceActor.create({ data: { name } });
    vaCache.set(name, v.id);
    return v.id;
  }

  for (const a of ANIME) {
    const slug = slugify(a.title);
    const existing = await prisma.anime.findUnique({ where: { slug } });
    if (existing) {
      console.log(`  - skip ${a.title} (exists)`);
      continue;
    }

    const genreConnects = await prisma.genre.findMany({
      where: { name: { in: a.genres } },
      select: { id: true },
    });

    const anime = await prisma.anime.create({
      data: {
        slug,
        title: a.title,
        titleEnglish: a.titleEnglish,
        titleJapanese: a.titleJapanese,
        synopsis: a.synopsis,
        type: a.type,
        status: a.status,
        season: a.season,
        year: a.year,
        releaseDate: new Date(`${a.year}-01-15`),
        durationPerEpisode: a.durationPerEpisode,
        rating: a.rating,
        ratingCount: a.rating > 0 ? Math.floor(a.views / 4000) : 0,
        views: a.views,
        popularity: a.popularity,
        trendingScore: a.trendingScore,
        source: a.source,
        director: a.director,
        studioId: studioMap.get(a.studio),
        countries: a.countries,
        languages: a.languages,
        tags: a.tags,
        isFeatured: a.type === "TV" && a.status === "ONGOING",
        publishedAt: new Date(),
        genres: { create: genreConnects.map((g) => ({ genreId: g.id })) },
      },
    });

    for (let n = 1; n <= a.episodeCount; n++) {
      const released = new Date(a.year, 0, 15);
      released.setDate(released.getDate() + (n - 1) * 7);
      await prisma.episode.create({
        data: {
          animeId: anime.id,
          number: n,
          title: `${a.title} Episode ${n}`,
          synopsis: a.synopsis,
          duration: a.durationPerEpisode * 60,
          releasedAt: released,
          thumbnail: null,
          servers: {
            create: [
              { name: "HLS", url: null, priority: 0 },
              { name: "Mega", url: null, priority: 1 },
            ],
          },
        },
      });
    }

    for (const ch of a.characters) {
      const characterId = await getCharacter(ch.name);
      const vaId = await getVoiceActor(ch.va);
      await prisma.animeCharacter.upsert({
        where: { animeId_characterId: { animeId: anime.id, characterId } },
        update: { role: ch.role },
        create: {
          animeId: anime.id,
          characterId,
          role: ch.role,
          voiceActors: { create: { voiceActorId: vaId } },
        },
      });
    }

    console.log(`  ✓ ${a.title}`);
  }

  // Admin + demo user
  const adminPassword = await hashPassword("Admin123!");
  await prisma.user.upsert({
    where: { email: "admin@animeflix.app" },
    update: {},
    create: {
      email: "admin@animeflix.app",
      username: "admin",
      passwordHash: adminPassword,
      role: Role.ADMIN,
      emailVerified: true,
      provider: "local",
    },
  });

  const demoPassword = await hashPassword("Demo123!");
  await prisma.user.upsert({
    where: { email: "demo@animeflix.app" },
    update: {},
    create: {
      email: "demo@animeflix.app",
      username: "demo",
      passwordHash: demoPassword,
      role: Role.USER,
      emailVerified: true,
      provider: "local",
    },
  });

  console.log("  ✓ admin@animeflix.app / Admin123!");
  console.log("  ✓ demo@animeflix.app / Demo123!");
  console.log("✅ Seed complete");
}

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
