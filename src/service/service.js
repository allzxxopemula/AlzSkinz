import axios from "axios";

const STORAGE_KEY = "alzskinz_saved_v2";
const RECENT_STORAGE_KEY = "alzskinz_recent_v1";
const LIVE_CACHE_PREFIX = "alzskinz_live_verify_v2";
const LIVE_CACHE_TTL = 24 * 60 * 60 * 1000;
const LIVE_FAILURE_TTL = 10 * 60 * 1000;
const LIVE_LOOKUP_BATCH_SIZE = 2;
const liveLookupRequests = new Map();

const playerDbClient = axios.create({
	baseURL: "https://playerdb.co/api/player/minecraft",
	timeout: 8000,
});

export const YOUTUBER_SMP_SERVERS = [
	"Viva SMP / Republic of Viva",
	"Bapak Kau SMP (Season 1-3)",
	"Sans SMP (Season 1-5 & The Origins)",
	"Immocraft (Season 1-6)",
	"Liquid SMP (Season 1-4)",
	"Project S:1",
	"Vsekai SMP",
	"Souls SMP",
	"Orland Hardcore",
];

function makeCategorySkins(usernames, baseDownloads) {
	return usernames.map((username, index) => ({
		username,
		rating: 4.7,
		downloads: baseDownloads - index * 50,
	}));
}

// Tambah skin pada kategori yang sesuai; key kategori otomatis menjadi filter homepage.
export const CUSTOM_SKIN_LIST = {
	Creator: [
		{ username: "Technoblade", rating: 5.0, downloads: 12450 },
		{ username: "Dream", rating: 4.8, downloads: 11200 },
		{ username: "Philza", rating: 4.8, downloads: 7420 },
		{ username: "Grian", rating: 4.9, downloads: 8650 },
		{ username: "Mumbo", rating: 4.7, downloads: 6890 },
		...makeCategorySkins([
			"CaptainSparklez",
			"DanTDM",
			"Stampy",
			"PopularMMOs",
			"LDShadowLady",
			"SmallishBeans",
			"SolidarityGaming",
			"InTheLittleWood",
			"PearlescentMoon",
			"GoodTimesWithScar",
			"EthosLab",
			"BdoubleO100",
			"TangoTek",
			"impulseSV",
			"Xisuma",
		], 6200),
	],
	Esports: [
		{ username: "ClownPierce", rating: 4.8, downloads: 8120 },
		{ username: "Fruitberries", rating: 4.8, downloads: 6540 },
		...makeCategorySkins([
			"Technoblade",
			"Dream",
			"Purpled",
			"FireBreathMan",
			"Feinberg",
			"Antfrost",
			"TapL",
			"Wolfeei",
			"xNestorio",
			"Huahwi",
			"Stimpy",
			"Calvin",
			"Minemanner",
			"Danteh",
			"ItzRealMe",
			"IntelEdits",
			"Zyph",
			"Kqwqii",
		], 5200),
	],
	Classic: [
		{ username: "Notch", rating: 4.9, downloads: 9800 },
		{ username: "jeb_", rating: 4.7, downloads: 5400 },
		{ username: "Dinnerbone", rating: 4.6, downloads: 4920 },
		...makeCategorySkins([
			"MHF_Steve",
			"MHF_Alex",
			"MHF_Creeper",
			"MHF_Enderman",
			"MHF_Zombie",
			"MHF_Skeleton",
			"MHF_Spider",
			"MHF_CaveSpider",
			"MHF_Ghast",
			"MHF_Blaze",
			"MHF_Slime",
			"MHF_MagmaCube",
			"MHF_Witch",
			"MHF_Villager",
			"MHF_PigZombie",
			"MHF_Squid",
			"MHF_IronGolem",
		], 4800),
	],
	Horror: [
		{ username: "Herobrine", rating: 4.9, downloads: 10540 },
		...makeCategorySkins([
			"MHF_Wither",
			"MHF_Bat",
			"MHF_Silverfish",
			"MHF_Endermite",
			"MHF_Guardian",
			"MHF_ElderGuardian",
			"MHF_SnowGolem",
			"MHF_Pig",
			"MHF_Chicken",
			"MHF_Cow",
			"MHF_MushroomCow",
			"MHF_Ocelot",
			"MHF_Wolf",
			"MHF_Rabbit",
			"MHF_Horse",
			"MHF_Cat",
			"MHF_Sheep",
			"MHF_LavaSlime",
			"MHF_Herobrine",
		], 5000),
	],
	Meme: [
		{ username: "TommyInnit", rating: 4.6, downloads: 9300 },
		...makeCategorySkins([
			"GeorgeNotFound",
			"Sapnap",
			"Quackity",
			"BadBoyHalo",
			"Skeppy",
			"WilburSoot",
			"Tubbo",
			"Ranboo",
			"Fundy",
			"Jschlatt",
			"Slogo",
			"Crainer",
			"Unspeakable",
			"PrestonPlayz",
			"Eystreem",
			"Maizen",
			"PopularMMOs",
			"Logdotzip",
			"JeromeASF",
		], 5000),
	],
	Male: makeCategorySkins([
		"Technoblade",
		"Dream",
		"Philza",
		"Grian",
		"Mumbo",
		"CaptainSparklez",
		"DanTDM",
		"Stampy",
		"PopularMMOs",
		"SmallishBeans",
		"SolidarityGaming",
		"InTheLittleWood",
		"GoodTimesWithScar",
		"EthosLab",
		"BdoubleO100",
		"TangoTek",
		"impulseSV",
		"Xisuma",
		"Sapnap",
		"GeorgeNotFound",
	], 6000),
	Female: makeCategorySkins([
		"LDShadowLady",
		"iHasCupquake",
		"StacyPlays",
		"GeminiTay",
		"PearlescentMoon",
		"FalseSymmetry",
		"KatherineElizabeth",
		"Shubble",
		"Aphmau",
		"ItsFunneh",
		"LaurenzSide",
		"MegRae",
		"Nihachu",
		"Valkyrae",
		"Yammy",
		"MeganPlays",
		"ZombieCleo",
		"KaraCorvus",
		"Lilsimsie",
		"JojoSolos",
	], 6000),
	"YouTuber Indonesia": [
		// --- 1. Bakwan Gang / Bakwan SMP ---
		{ username: "BeaconCream", aliases: ["BluzeOG"], creatorName: "BeaconCream", verifiedHandle: "BeaconCream", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan Gang / Bakwan SMP", rating: 4.9, downloads: 11800 },
		{ username: "Mefelz", creatorName: "Mefelz", verifiedHandle: "Mefelz", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan Gang / Bakwan SMP", rating: 4.8, downloads: 8200 },
		{ username: "NightD", creatorName: "NightD", verifiedHandle: "NightD", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan Gang / Bakwan SMP", rating: 4.8, downloads: 7900 },
		{ username: "MoenD", creatorName: "MoenD", verifiedHandle: "MoenD", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan Gang / Bakwan SMP", rating: 4.8, downloads: 7100 },
		{ username: "Kuyung", creatorName: "Kuyung", verifiedHandle: "Kuyung", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan Gang / Bakwan SMP", rating: 4.7, downloads: 5100 },
		{ username: "Megane", creatorName: "Megane", verifiedHandle: "Megane", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan Gang / Bakwan SMP", rating: 4.7, downloads: 5400 },
		{ username: "OdoKentang", creatorName: "Odo Kentang", verifiedHandle: "OdoKentang", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan Gang / Bakwan SMP", rating: 4.7, downloads: 5600 },
		{ username: "Zet22", creatorName: "Zet22", verifiedHandle: "Zet22", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan Gang / Bakwan SMP", rating: 4.7, downloads: 5200 },
		{ username: "Exelicks", creatorName: "Exelicks Gaming", verifiedHandle: "Exelicks", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan Gang / Bakwan SMP", rating: 4.7, downloads: 4900 },
		{ username: "Frederett", creatorName: "Frederett", verifiedHandle: "Frederett", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan Gang / Bakwan SMP", rating: 4.6, downloads: 4200 },
		{ username: "AliaAdelia", creatorName: "Alia Adelia", verifiedHandle: "AliaAdelia", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan Gang / Bakwan SMP", rating: 4.6, downloads: 4100 },
		{ username: "ShanShine", aliases: ["Shanon", "Shinon"], creatorName: "ShanShine", verifiedHandle: "ShanShine", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan Gang / Bakwan SMP", rating: 4.7, downloads: 4800 },
		{ username: "NekoyamaSena", creatorName: "Nekoyama Sena", verifiedHandle: "NekoyamaSena", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan Gang / Bakwan SMP", rating: 4.6, downloads: 3900 },
		{ username: "AndiAdinata", creatorName: "Andi Adinata", verifiedHandle: "AndiAdinata", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan Gang / Bakwan SMP", rating: 4.6, downloads: 3800 },
		{ username: "LilyIfeta", creatorName: "Lily Ifeta", verifiedHandle: "LilyIfeta", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan Gang / Bakwan SMP", rating: 4.6, downloads: 3700 },
		{ username: "KevinVangardo", creatorName: "Kevin Vangardo", verifiedHandle: "KevinVangardo", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan Gang / Bakwan SMP", rating: 4.6, downloads: 3600 },
		{ username: "CokiCola", creatorName: "Coki Cola", verifiedHandle: "CokiCola", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan Gang / Bakwan SMP", rating: 4.6, downloads: 3500 },

		// --- 2. Bakwan: Fight Back ---
		{ username: "BeaconCream", aliases: ["BluzeOG"], creatorName: "BeaconCream", verifiedHandle: "BeaconCream", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Fight Back", rating: 4.9, downloads: 11800 },
		{ username: "Mefelz", creatorName: "Mefelz", verifiedHandle: "Mefelz", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Fight Back", rating: 4.8, downloads: 8200 },
		{ username: "NightD", creatorName: "NightD", verifiedHandle: "NightD", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Fight Back", rating: 4.8, downloads: 7900 },
		{ username: "MoenD", creatorName: "MoenD", verifiedHandle: "MoenD", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Fight Back", rating: 4.8, downloads: 7100 },
		{ username: "Frederett", creatorName: "Frederett", verifiedHandle: "Frederett", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Fight Back", rating: 4.6, downloads: 4200 },
		{ username: "AliaAdelia", creatorName: "Alia Adelia", verifiedHandle: "AliaAdelia", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Fight Back", rating: 4.6, downloads: 4100 },
		{ username: "ArethaKirana", creatorName: "Aretha Kirana", verifiedHandle: "ArethaKirana", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Fight Back", rating: 4.6, downloads: 4000 },
		{ username: "AkuDaiHehe", creatorName: "AkuDaiHehe", verifiedHandle: "AkuDaiHehe", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Fight Back", rating: 4.6, downloads: 3900 },
		{ username: "Otodamsh", creatorName: "Otodamsh", verifiedHandle: "Otodamsh", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Fight Back", rating: 4.7, downloads: 5500 },
		{ username: "OdoKentang", creatorName: "Odo Kentang", verifiedHandle: "OdoKentang", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Fight Back", rating: 4.7, downloads: 5600 },
		{ username: "Shanon", aliases: ["Shinon", "ShanShine"], creatorName: "ShanShine", verifiedHandle: "Shanon", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Fight Back", rating: 4.7, downloads: 4800 },
		{ username: "TeguhSugianto", creatorName: "Teguh Sugianto", verifiedHandle: "TeguhSugianto", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Fight Back", rating: 4.7, downloads: 5300 },
		{ username: "PresidenGaming", creatorName: "Presiden Gaming", verifiedHandle: "PresidenGaming", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Fight Back", rating: 4.6, downloads: 4300 },
		{ username: "AARCH", creatorName: "AARCH", verifiedHandle: "AARCH", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Fight Back", rating: 4.6, downloads: 3800 },
		{ username: "MichanAngel", creatorName: "MichanAngel", verifiedHandle: "MichanAngel", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Fight Back", rating: 4.6, downloads: 4100 },
		{ username: "Hx7e", creatorName: "Hx7e", verifiedHandle: "Hx7e", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Fight Back", rating: 4.7, downloads: 5000 },
		{ username: "JellyKukis", creatorName: "JellyKukis", verifiedHandle: "JellyKukis", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Fight Back", rating: 4.7, downloads: 5300 },
		{ username: "Kazera", creatorName: "Kazera", verifiedHandle: "Kazera", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Fight Back", rating: 4.6, downloads: 4200 },
		{ username: "Peywish", creatorName: "Peywish", verifiedHandle: "Peywish", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Fight Back", rating: 4.6, downloads: 4100 },
		{ username: "Rolfeey", creatorName: "Rolfeey", verifiedHandle: "Rolfeey", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Fight Back", rating: 4.6, downloads: 4200 },
		{ username: "VeraDinita", creatorName: "VeraDinita", verifiedHandle: "VeraDinita", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Fight Back", rating: 4.7, downloads: 4600 },
		{ username: "KaranimueYumi", creatorName: "Karanimue Yumi", verifiedHandle: "KaranimueYumi", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Fight Back", rating: 4.6, downloads: 3700 },
		{ username: "Amarynn", creatorName: "Amarynn", verifiedHandle: "Amarynn", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Fight Back", rating: 4.6, downloads: 4100 },
		{ username: "Exelicks", creatorName: "Exelicks Gaming", verifiedHandle: "Exelicks", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Fight Back", rating: 4.7, downloads: 4900 },
		{ username: "KohAcuk", creatorName: "Koh Acuk", verifiedHandle: "KohAcuk", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Fight Back", rating: 4.6, downloads: 3900 },
		{ username: "RyanWP", creatorName: "Ryan WP", verifiedHandle: "RyanWP", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Fight Back", rating: 4.6, downloads: 3800 },
		{ username: "Fumm", creatorName: "Fumm", verifiedHandle: "Fumm", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Fight Back", rating: 4.6, downloads: 3600 },
		{ username: "BoyDido", creatorName: "BoyDido", verifiedHandle: "BoyDido", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Fight Back", rating: 4.6, downloads: 3500 },
		{ username: "RxRobo", creatorName: "RxRobo", verifiedHandle: "RxRobo", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Fight Back", rating: 4.6, downloads: 3400 },
		{ username: "Megane", creatorName: "Megane", verifiedHandle: "Megane", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Fight Back", rating: 4.7, downloads: 5400 },
		{ username: "NoirSinatra", creatorName: "Noir Sinatra", verifiedHandle: "NoirSinatra", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Fight Back", rating: 4.6, downloads: 3400 },

		// --- 3. Bakwan: Afterfall ---
		{ username: "BeaconCream", aliases: ["BluzeOG"], creatorName: "BeaconCream", verifiedHandle: "BeaconCream", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Afterfall", rating: 4.9, downloads: 11800 },
		{ username: "NightD", creatorName: "NightD", verifiedHandle: "NightD", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Afterfall", rating: 4.8, downloads: 7900 },
		{ username: "Mefelz", creatorName: "Mefelz", verifiedHandle: "Mefelz", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Afterfall", rating: 4.8, downloads: 8200 },
		{ username: "MoenD", creatorName: "MoenD", verifiedHandle: "MoenD", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Afterfall", rating: 4.8, downloads: 7100 },
		{ username: "Frederett", creatorName: "Frederett", verifiedHandle: "Frederett", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Afterfall", rating: 4.6, downloads: 4200 },
		{ username: "Otodamsh", creatorName: "Otodamsh", verifiedHandle: "Otodamsh", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Afterfall", rating: 4.7, downloads: 5500 },
		{ username: "ArethaKirana", creatorName: "Aretha Kirana", verifiedHandle: "ArethaKirana", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Afterfall", rating: 4.6, downloads: 4000 },
		{ username: "Kazera", creatorName: "Kazera", verifiedHandle: "Kazera", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Afterfall", rating: 4.6, downloads: 4200 },
		{ username: "AkuDaiHehe", creatorName: "AkuDaiHehe", verifiedHandle: "AkuDaiHehe", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Afterfall", rating: 4.6, downloads: 3900 },
		{ username: "JellyKukis", creatorName: "JellyKukis", verifiedHandle: "JellyKukis", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Afterfall", rating: 4.7, downloads: 5300 },
		{ username: "KohAcuk", creatorName: "Koh Acuk", verifiedHandle: "KohAcuk", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Afterfall", rating: 4.6, downloads: 3900 },
		{ username: "Peywish", creatorName: "Peywish", verifiedHandle: "Peywish", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Afterfall", rating: 4.6, downloads: 4100 },
		{ username: "AkuArsal", creatorName: "Aku Arsal", verifiedHandle: "AkuArsal", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Afterfall", rating: 4.6, downloads: 3700 },
		{ username: "VeraDinita", creatorName: "VeraDinita", verifiedHandle: "VeraDinita", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Afterfall", rating: 4.7, downloads: 4600 },
		{ username: "Hx7e", creatorName: "Hx7e", verifiedHandle: "Hx7e", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Afterfall", rating: 4.7, downloads: 5000 },
		{ username: "Rolfeey", creatorName: "Rolfeey", verifiedHandle: "Rolfeey", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Afterfall", rating: 4.6, downloads: 4200 },
		{ username: "Amarynn", creatorName: "Amarynn", verifiedHandle: "Amarynn", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Afterfall", rating: 4.6, downloads: 4100 },
		{ username: "Shinon", aliases: ["Shanon", "ShanShine"], creatorName: "ShanShine", verifiedHandle: "Shinon", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Bakwan: Afterfall", rating: 4.7, downloads: 4800 },

		// --- 4. Laper Gang (Lineup Inti) ---
		{ username: "ElestialNdut", aliases: ["ElestialHD"], creatorName: "ElestialHD", verifiedHandle: "ElestialNdut", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Gang", rating: 4.9, downloads: 9600 },
		{ username: "NevinGaming", creatorName: "NevinGaming", verifiedHandle: "NevinGaming", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Gang", rating: 4.6, downloads: 4200 },
		{ username: "KevinLemak", aliases: ["ChumKevin"], creatorName: "Chum Kevin", uuid: "c4bf8ecca8654eb1bf5fd1e6b9225c70", verifiedHandle: "KevinLemak", verifiedIgn: true, group: "YouTuber Indonesia", subCategory: "Laper Gang", rating: 4.8, downloads: 7800 },
		{ username: "Azrealon", creatorName: "Azrealon", verifiedHandle: "Azrealon", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Gang", rating: 4.8, downloads: 7500 },
		{ username: "CorazonID", aliases: ["Corazon"], creatorName: "Corazon", verifiedHandle: "CorazonID", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Gang", rating: 4.7, downloads: 5600 },
		{ username: "AYON_", aliases: ["Ayon"], creatorName: "Ayon", verifiedHandle: "ayoncakra", verifiedIgn: true, group: "YouTuber Indonesia", subCategory: "Laper Gang", rating: 4.7, downloads: 4800 },
		{ username: "LEDIB_", aliases: ["Yuda"], creatorName: "Yuda / Wahyuda Wijaya", verifiedHandle: "wahyudawijayaa", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Gang", rating: 4.7, downloads: 4500 },
		{ username: "SamsulCH", creatorName: "Samsul CH", verifiedHandle: "SamsulCH", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Gang", rating: 4.6, downloads: 4100 },
		{ username: "SCORTCH_", creatorName: "SCORTCH", verifiedHandle: "SCORTCH", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Gang", rating: 4.6, downloads: 4000 },

		// --- 5. Laper Hardcore (Server Hardcore 2026) ---
		{ username: "ElestialNdut", aliases: ["ElestialHD"], creatorName: "ElestialHD", verifiedHandle: "ElestialNdut", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.9, downloads: 9600 },
		{ username: "NevinGaming", creatorName: "NevinGaming", verifiedHandle: "NevinGaming", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.6, downloads: 4200 },
		{ username: "KevinLemak", aliases: ["ChumKevin"], creatorName: "Chum Kevin", uuid: "c4bf8ecca8654eb1bf5fd1e6b9225c70", verifiedHandle: "KevinLemak", verifiedIgn: true, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.8, downloads: 7800 },
		{ username: "Azrealon", creatorName: "Azrealon", verifiedHandle: "Azrealon", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.8, downloads: 7500 },
		{ username: "CorazonID", aliases: ["Corazon"], creatorName: "Corazon", verifiedHandle: "CorazonID", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.7, downloads: 5600 },
		{ username: "ayoncakra", aliases: ["Ayon"], creatorName: "Ayon", verifiedHandle: "ayoncakra", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.7, downloads: 4800 },
		{ username: "wahyudawijayaa", aliases: ["Yuda"], creatorName: "Yuda / Wahyuda Wijaya", verifiedHandle: "wahyudawijayaa", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.7, downloads: 4500 },
		{ username: "Erpan1140", creatorName: "Erpan1140", verifiedHandle: "Erpan1140", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.9, downloads: 10900 },
		{ username: "Mefelz", creatorName: "Mefelz", verifiedHandle: "Mefelz", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.8, downloads: 8200 },
		{ username: "MoenD", creatorName: "MoenD", verifiedHandle: "MoenD", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.8, downloads: 7100 },
		{ username: "GemmaD", aliases: ["Genah"], creatorName: "GemmaD", verifiedHandle: "GemmaD", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.7, downloads: 5800 },
		{ username: "Megane", creatorName: "Megane", verifiedHandle: "Megane", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.7, downloads: 5400 },
		{ username: "Akari", creatorName: "Akari", verifiedHandle: "Akari", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.7, downloads: 4700 },
		{ username: "MichanAngel", creatorName: "MichanAngel", verifiedHandle: "MichanAngel", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.6, downloads: 4100 },
		{ username: "Aspect30", creatorName: "Aspect30", verifiedHandle: "Aspect30", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.7, downloads: 5400 },
		{ username: "Daazan", creatorName: "Daazan", verifiedHandle: "Daazan", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.6, downloads: 3900 },
		{ username: "FirmanGG", creatorName: "FirmanGG", verifiedHandle: "FirmanGG", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.6, downloads: 4300 },
		{ username: "Kaguma", creatorName: "Kaguma", verifiedHandle: "Kaguma", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.7, downloads: 5200 },
		{ username: "MatemJohnStones", creatorName: "Matem John Stones", verifiedHandle: "MatemJohnStones", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.6, downloads: 3800 },
		{ username: "Nakki", creatorName: "Nakki", verifiedHandle: "Nakki", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.7, downloads: 5700 },
		{ username: "TapacHotama", creatorName: "TapacHotama", verifiedHandle: "TapacHotama", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.6, downloads: 3700 },
		{ username: "UrekanFaiz", creatorName: "UrekanFaiz", verifiedHandle: "UrekanFaiz", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.6, downloads: 3800 },
		{ username: "Wortelemes", creatorName: "Wortelemes", verifiedHandle: "Wortelemes", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.7, downloads: 5300 },
		{ username: "Bluekun", creatorName: "Bluekun", verifiedHandle: "Bluekun", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.6, downloads: 3600 },
		{ username: "ClinkzForce", creatorName: "ClinkzForce", verifiedHandle: "ClinkzForce", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.6, downloads: 3600 },
		{ username: "DayD", creatorName: "DayD", verifiedHandle: "DayD", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.6, downloads: 3500 },
		{ username: "DreyN", creatorName: "DreyN", verifiedHandle: "DreyN", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.6, downloads: 3500 },
		{ username: "DwSkuy", creatorName: "Dw Skuy", verifiedHandle: "DwSkuy", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.6, downloads: 3400 },
		{ username: "ErakEriq", creatorName: "Erak eriq", verifiedHandle: "ErakEriq", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.6, downloads: 3400 },
		{ username: "Fimauu", aliases: ["Fimau"], creatorName: "Fimau", verifiedHandle: "Fimauu", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.6, downloads: 3600 },
		{ username: "Furerefu", aliases: ["Fure"], creatorName: "Fure", verifiedHandle: "Furerefu", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.6, downloads: 3500 },
		{ username: "FreezeMay", creatorName: "FreezeMay", verifiedHandle: "FreezeMay", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.6, downloads: 3400 },
		{ username: "Gwaleru", creatorName: "Gwaleru", verifiedHandle: "Gwaleru", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.6, downloads: 3400 },
		{ username: "JollerMC", creatorName: "JollerMC", verifiedHandle: "JollerMC", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.6, downloads: 3400 },
		{ username: "Jorge", creatorName: "Jorge", verifiedHandle: "Jorge", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.6, downloads: 3500 },
		{ username: "Kaira", creatorName: "Kaira", verifiedHandle: "Kaira", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.6, downloads: 3400 },
		{ username: "Kuwanz", creatorName: "Kuwanz", verifiedHandle: "Kuwanz", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.6, downloads: 3300 },
		{ username: "Levemoore", creatorName: "Levemoore", verifiedHandle: "Levemoore", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.6, downloads: 3300 },
		{ username: "Nadhil", creatorName: "Nadhil", verifiedHandle: "Nadhil", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.6, downloads: 3300 },
		{ username: "Paupau", creatorName: "Paupau", verifiedHandle: "Paupau", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.6, downloads: 3500 },
		{ username: "Ridotaka", creatorName: "Ridotaka", verifiedHandle: "Ridotaka", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.6, downloads: 3300 },
		{ username: "TicoVlame", creatorName: "TicoVlame", verifiedHandle: "TicoVlame", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Laper Hardcore", rating: 4.6, downloads: 3300 },

		// --- 6. Brutal Entertainment & Brutal Hardcore ---
		{ username: "GemmaD", aliases: ["Genah"], creatorName: "GemmaD", verifiedHandle: "GemmaD", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.7, downloads: 5800 },
		{ username: "ElestialNdut", aliases: ["ElestialHD"], creatorName: "ElestialHD", verifiedHandle: "ElestialNdut", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.9, downloads: 9600 },
		{ username: "PepPey", creatorName: "PepPey", verifiedHandle: "PepPey", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.7, downloads: 4900 },
		{ username: "UrekanFaiz", creatorName: "UrekanFaiz", verifiedHandle: "UrekanFaiz", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.6, downloads: 3800 },
		{ username: "MiiReal", creatorName: "MiiReal", verifiedHandle: "MiiReal", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.6, downloads: 3600 },
		{ username: "Yazan", creatorName: "Yazan", verifiedHandle: "Yazan", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.6, downloads: 3600 },
		{ username: "NevinGaming", creatorName: "NevinGaming", verifiedHandle: "NevinGaming", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.6, downloads: 4200 },
		{ username: "Azrealon", creatorName: "Azrealon", verifiedHandle: "Azrealon", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.8, downloads: 7500 },
		{ username: "CorazonID", aliases: ["Corazon"], creatorName: "Corazon", verifiedHandle: "CorazonID", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.7, downloads: 5600 },
		{ username: "KevinLemak", aliases: ["ChumKevin"], creatorName: "Chum Kevin", uuid: "c4bf8ecca8654eb1bf5fd1e6b9225c70", verifiedHandle: "KevinLemak", verifiedIgn: true, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.8, downloads: 7800 },
		{ username: "SamsulCH", creatorName: "Samsul CH", verifiedHandle: "SamsulCH", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.6, downloads: 4100 },
		{ username: "ayoncakra", aliases: ["Ayon"], creatorName: "Ayon", verifiedHandle: "ayoncakra", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.7, downloads: 4800 },
		{ username: "LordIndra", creatorName: "Lord Indra", verifiedHandle: "LordIndra", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.6, downloads: 3900 },
		{ username: "GizanG15", creatorName: "GizanG15", verifiedHandle: "GizanG15", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.6, downloads: 3700 },
		{ username: "Aspect30", creatorName: "Aspect30", verifiedHandle: "Aspect30", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.7, downloads: 5400 },
		{ username: "Nakki", creatorName: "Nakki", verifiedHandle: "Nakki", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.7, downloads: 5700 },
		{ username: "Wortelemes", creatorName: "Wortelemes", verifiedHandle: "Wortelemes", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.7, downloads: 5300 },
		{ username: "NightD", creatorName: "NightD", verifiedHandle: "NightD", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.8, downloads: 7900 },
		{ username: "BeaconCream", aliases: ["BluzeOG"], creatorName: "BeaconCream", verifiedHandle: "BeaconCream", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.9, downloads: 11800 },
		{ username: "MoenD", creatorName: "MoenD", verifiedHandle: "MoenD", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.8, downloads: 7100 },
		{ username: "Akari", creatorName: "Akari", verifiedHandle: "Akari", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.7, downloads: 4700 },
		{ username: "Kaguma", creatorName: "Kaguma", verifiedHandle: "Kaguma", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.7, downloads: 5200 },
		{ username: "FirmanGG", creatorName: "FirmanGG", verifiedHandle: "FirmanGG", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.6, downloads: 4300 },
		{ username: "MatemJohnStones", creatorName: "Matem John Stones", verifiedHandle: "MatemJohnStones", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.6, downloads: 3800 },
		{ username: "TapacHotama", creatorName: "TapacHotama", verifiedHandle: "TapacHotama", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.6, downloads: 3700 },
		{ username: "Watchout", creatorName: "Watchout", verifiedHandle: "Watchout", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.6, downloads: 3600 },
		{ username: "Ledib", creatorName: "Ledib", verifiedHandle: "Ledib", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.6, downloads: 3500 },
		{ username: "Megane", creatorName: "Megane", verifiedHandle: "Megane", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.7, downloads: 5400 },
		{ username: "MichanAngel", creatorName: "MichanAngel", verifiedHandle: "MichanAngel", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.6, downloads: 4100 },
		{ username: "Kiitsunee", aliases: ["MyuMou"], creatorName: "Kiitsunee / Myu Mou", verifiedHandle: "Kiitsunee", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.6, downloads: 3700 },
		{ username: "Amarynn", creatorName: "Amarynn", verifiedHandle: "Amarynn", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.6, downloads: 4100 },
		{ username: "LilyIfeta", creatorName: "Lily Ifeta", verifiedHandle: "LilyIfeta", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.6, downloads: 3700 },
		{ username: "NekoyamaSena", creatorName: "Nekoyama Sena", verifiedHandle: "NekoyamaSena", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.6, downloads: 3900 },
		{ username: "VaniaDelicia", creatorName: "Vania Delicia", verifiedHandle: "VaniaDelicia", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.6, downloads: 3500 },
		{ username: "MichelleMCL", creatorName: "MichelleMCL", verifiedHandle: "MichelleMCL", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.6, downloads: 3400 },
		{ username: "ArvanS", creatorName: "Arvan'S", verifiedHandle: "ArvanS", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.6, downloads: 3400 },
		{ username: "KenDoy", creatorName: "KenDoy", verifiedHandle: "KenDoy", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.6, downloads: 3300 },
		{ username: "Kloits", creatorName: "Kloits", verifiedHandle: "Kloits", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.6, downloads: 3300 },
		{ username: "MeongCat", creatorName: "Meong Cat", verifiedHandle: "MeongCat", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.6, downloads: 3300 },
		{ username: "Bluekun", creatorName: "Bluekun", verifiedHandle: "Bluekun", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.6, downloads: 3600 },
		{ username: "Alwisusilo", creatorName: "Alwisusilo", verifiedHandle: "Alwisusilo", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.6, downloads: 3300 },
		{ username: "Rianiayan", creatorName: "Rianiayan", verifiedHandle: "Rianiayan", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.6, downloads: 3400 },
		{ username: "IniAgil", creatorName: "IniAgil", verifiedHandle: "IniAgil", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.6, downloads: 3400 },
		{ username: "Clementdav", creatorName: "Clementdav", verifiedHandle: "Clementdav", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.6, downloads: 3300 },
		{ username: "Servasius", creatorName: "Servasius", verifiedHandle: "Servasius", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.6, downloads: 3300 },
		{ username: "ArkaZelaphiel", creatorName: "Arka Zelaphiel", verifiedHandle: "ArkaZelaphiel", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Brutal Entertainment & Brutal Hardcore", rating: 4.6, downloads: 3300 },

		// --- 7. Viva Fantasy ---
		{ username: "ElestialNdut", aliases: ["ElestialHD"], creatorName: "ElestialHD", verifiedHandle: "ElestialNdut", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.9, downloads: 9600 },
		{ username: "PepPey", creatorName: "PepPey", verifiedHandle: "PepPey", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.7, downloads: 4900 },
		{ username: "SamsulCH", creatorName: "Samsul CH", verifiedHandle: "SamsulCH", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.6, downloads: 4100 },
		{ username: "Genah", aliases: ["GemmaD"], creatorName: "GemmaD", verifiedHandle: "Genah", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.7, downloads: 5800 },
		{ username: "Azrealon", creatorName: "Azrealon", verifiedHandle: "Azrealon", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.8, downloads: 7500 },
		{ username: "Amarynn", creatorName: "Amarynn", verifiedHandle: "Amarynn", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.6, downloads: 4100 },
		{ username: "RafelAlvaRhea", creatorName: "Rafel AlvaRhea", verifiedHandle: "RafelAlvaRhea", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.6, downloads: 3600 },
		{ username: "GizanG15", creatorName: "GizanG15", verifiedHandle: "GizanG15", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.6, downloads: 3700 },
		{ username: "Rianiayan", creatorName: "Rianiayan", verifiedHandle: "Rianiayan", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.6, downloads: 3400 },
		{ username: "NevinGaming", creatorName: "NevinGaming", verifiedHandle: "NevinGaming", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.6, downloads: 4200 },
		{ username: "DiditArt", creatorName: "Didit Art", verifiedHandle: "DiditArt", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.6, downloads: 3600 },
		{ username: "Watchout", creatorName: "Watchout", verifiedHandle: "Watchout", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.6, downloads: 3600 },
		{ username: "BeaconCream", aliases: ["BluzeOG"], creatorName: "BeaconCream", verifiedHandle: "BeaconCream", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.9, downloads: 11800 },
		{ username: "NightD", creatorName: "NightD", verifiedHandle: "NightD", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.8, downloads: 7900 },
		{ username: "PakGM", creatorName: "Pak GM", verifiedHandle: "PakGM", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.6, downloads: 3500 },
		{ username: "BuGM", creatorName: "Bu GM", verifiedHandle: "BuGM", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.6, downloads: 3500 },
		{ username: "ayoncakra", aliases: ["Ayon"], creatorName: "Ayon", verifiedHandle: "ayoncakra", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.7, downloads: 4800 },
		{ username: "LordIndra", creatorName: "Lord Indra", verifiedHandle: "LordIndra", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.6, downloads: 3900 },
		{ username: "Kaguma", creatorName: "Kaguma", verifiedHandle: "Kaguma", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.7, downloads: 5200 },
		{ username: "FirmanGG", creatorName: "FirmanGG", verifiedHandle: "FirmanGG", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.6, downloads: 4300 },
		{ username: "Jorge", creatorName: "Jorge", verifiedHandle: "Jorge", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.6, downloads: 3500 },
		{ username: "MABROS", creatorName: "MABROS", verifiedHandle: "MABROS", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.6, downloads: 3500 },
		{ username: "Akari", creatorName: "Akari", verifiedHandle: "Akari", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.7, downloads: 4700 },
		{ username: "KevinLemak", aliases: ["ChumKevin"], creatorName: "Chum Kevin", uuid: "c4bf8ecca8654eb1bf5fd1e6b9225c70", verifiedHandle: "KevinLemak", verifiedIgn: true, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.8, downloads: 7800 },
		{ username: "CalvinRusli", creatorName: "Calvin Rusli", verifiedHandle: "CalvinRusli", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.6, downloads: 3500 },
		{ username: "XReenn", creatorName: "XReenn", verifiedHandle: "XReenn", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.6, downloads: 3400 },
		{ username: "BlaNeMistID", creatorName: "BlaNeMistID", verifiedHandle: "BlaNeMistID", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.6, downloads: 3400 },
		{ username: "Liuverdea", creatorName: "Liuverdea", verifiedHandle: "Liuverdea", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.6, downloads: 3400 },
		{ username: "Saryu", creatorName: "Saryu", verifiedHandle: "Saryu", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.6, downloads: 3400 },
		{ username: "VaniaDelicia", creatorName: "Vania Delicia", verifiedHandle: "VaniaDelicia", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.6, downloads: 3500 },
		{ username: "IniAgil", creatorName: "IniAgil", verifiedHandle: "IniAgil", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.6, downloads: 3400 },
		{ username: "Kiitsunee", creatorName: "Kiitsunee", verifiedHandle: "Kiitsunee", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.6, downloads: 3700 },
		{ username: "MichanAngel", creatorName: "MichanAngel", verifiedHandle: "MichanAngel", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.6, downloads: 4100 },
		{ username: "LilyIfeta", creatorName: "Lily Ifeta", verifiedHandle: "LilyIfeta", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.6, downloads: 3700 },
		{ username: "SarahViloid", creatorName: "Sarah Viloid", verifiedHandle: "SarahViloid", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.7, downloads: 4800 },
		{ username: "CorazonID", aliases: ["Corazon"], creatorName: "Corazon", verifiedHandle: "CorazonID", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Viva Fantasy", rating: 4.7, downloads: 5600 },

		// --- 8. Komunitas / Geng Lainnya: 4Brothers ---
		{ username: "BeaconCream", aliases: ["BluzeOG"], creatorName: "BeaconCream", verifiedHandle: "BeaconCream", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "4Brothers", rating: 4.9, downloads: 11800 },
		{ username: "Erpan1140", creatorName: "Erpan1140", verifiedHandle: "Erpan1140", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "4Brothers", rating: 4.9, downloads: 10900 },
		{ username: "Zenmatho", creatorName: "Zenmatho", verifiedHandle: "Zenmatho", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "4Brothers", rating: 4.9, downloads: 10200 },
		{ username: "TheDreamCraft", creatorName: "The Dream Craft", verifiedHandle: "TheDreamCraft", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "4Brothers", rating: 4.8, downloads: 8400 },

		// --- 8. Komunitas / Geng Lainnya: 4 Father ---
		{ username: "OdoKentang", creatorName: "Odo Kentang", verifiedHandle: "OdoKentang", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "4 Father", rating: 4.7, downloads: 5600 },
		{ username: "Stresmen", creatorName: "Stresmen", verifiedHandle: "Stresmen", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "4 Father", rating: 4.8, downloads: 8900 },
		{ username: "Mefelz", creatorName: "Mefelz", verifiedHandle: "Mefelz", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "4 Father", rating: 4.8, downloads: 8200 },
		{ username: "GemmaD", aliases: ["Genah"], creatorName: "GemmaD", verifiedHandle: "GemmaD", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "4 Father", rating: 4.7, downloads: 5800 },

		// --- 8. Komunitas / Geng Lainnya: Dopamine ---
		{ username: "BeaconCream", aliases: ["BluzeOG"], creatorName: "BeaconCream", verifiedHandle: "BeaconCream", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Dopamine", rating: 4.9, downloads: 11800 },
		{ username: "NightD", creatorName: "NightD", verifiedHandle: "NightD", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Dopamine", rating: 4.8, downloads: 7900 },
		{ username: "Mefelz", creatorName: "Mefelz", verifiedHandle: "Mefelz", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Dopamine", rating: 4.8, downloads: 8200 },
		{ username: "MoenD", creatorName: "MoenD", verifiedHandle: "MoenD", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Dopamine", rating: 4.8, downloads: 7100 },
		{ username: "Kazera", creatorName: "Kazera", verifiedHandle: "Kazera", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Dopamine", rating: 4.6, downloads: 4200 },
		{ username: "Frederett", creatorName: "Frederett", verifiedHandle: "Frederett", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Dopamine", rating: 4.6, downloads: 4200 },
		{ username: "Otodamsh", creatorName: "Otodamsh", verifiedHandle: "Otodamsh", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Dopamine", rating: 4.7, downloads: 5500 },
		{ username: "Exelicks", creatorName: "Exelicks Gaming", verifiedHandle: "Exelicks", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Dopamine", rating: 4.7, downloads: 4900 },
		{ username: "ArethaKirana", creatorName: "Aretha Kirana", verifiedHandle: "ArethaKirana", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Dopamine", rating: 4.6, downloads: 4000 },
		{ username: "JellyKukis", creatorName: "JellyKukis", verifiedHandle: "JellyKukis", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Dopamine", rating: 4.7, downloads: 5300 },
		{ username: "Hx7e", creatorName: "Hx7e", verifiedHandle: "Hx7e", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Dopamine", rating: 4.7, downloads: 5000 },
		{ username: "Peywish", creatorName: "Peywish", verifiedHandle: "Peywish", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Dopamine", rating: 4.6, downloads: 4100 },
		{ username: "Rolfeey", creatorName: "Rolfeey", verifiedHandle: "Rolfeey", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Dopamine", rating: 4.6, downloads: 4200 },
		{ username: "Shanon", aliases: ["Shinon", "ShanShine"], creatorName: "ShanShine", verifiedHandle: "Shanon", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Dopamine", rating: 4.7, downloads: 4800 },
		{ username: "VeraDinita", creatorName: "VeraDinita", verifiedHandle: "VeraDinita", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Dopamine", rating: 4.7, downloads: 4600 },
		{ username: "KaranimueYumi", creatorName: "Karanimue Yumi", verifiedHandle: "KaranimueYumi", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Dopamine", rating: 4.6, downloads: 3700 },
		{ username: "Furerefu", aliases: ["Fure"], creatorName: "Fure", verifiedHandle: "Furerefu", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Dopamine", rating: 4.6, downloads: 3500 },

		// --- 8. Komunitas / Geng Lainnya: BungulGank ---
		{ username: "Blueriq78", creatorName: "Blueriq78", verifiedHandle: "Blueriq78", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "BungulGank", rating: 4.6, downloads: 3600 },
		{ username: "Cepe", creatorName: "Cepe", verifiedHandle: "Cepe", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "BungulGank", rating: 4.6, downloads: 3500 },
		{ username: "Fimauu", aliases: ["Fimau"], creatorName: "Fimauu", verifiedHandle: "Fimauu", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "BungulGank", rating: 4.6, downloads: 3600 },
		{ username: "GELOO", creatorName: "GELOO!", verifiedHandle: "GELOO", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "BungulGank", rating: 4.6, downloads: 3500 },
		{ username: "ItsSandwich", creatorName: "ItsSandwich", verifiedHandle: "ItsSandwich", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "BungulGank", rating: 4.6, downloads: 3400 },
		{ username: "Kaishi", creatorName: "Kaishi", verifiedHandle: "Kaishi", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "BungulGank", rating: 4.6, downloads: 3400 },
		{ username: "Kenjokk", creatorName: "Kenjokk", verifiedHandle: "Kenjokk", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "BungulGank", rating: 4.6, downloads: 3400 },
		{ username: "Noire", creatorName: "Noire", verifiedHandle: "Noire", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "BungulGank", rating: 4.6, downloads: 3400 },
		{ username: "Pabiyan", creatorName: "Pabiyan", verifiedHandle: "Pabiyan", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "BungulGank", rating: 4.6, downloads: 3400 },
		{ username: "Paupau", creatorName: "Paupau", verifiedHandle: "Paupau", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "BungulGank", rating: 4.6, downloads: 3500 },

		// --- 8. Komunitas / Geng Lainnya: Tomodaki ---
		{ username: "AceAnthem", creatorName: "Ace Anthem", verifiedHandle: "AceAnthem", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Tomodaki", rating: 4.6, downloads: 3500 },
		{ username: "Even1344", creatorName: "Even 1344", verifiedHandle: "Even1344", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Tomodaki", rating: 4.6, downloads: 3400 },
		{ username: "FebriNyanko", creatorName: "Febri Nyanko", verifiedHandle: "FebriNyanko", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Tomodaki", rating: 4.6, downloads: 3400 },
		{ username: "JinMondy", creatorName: "Jin Mondy", verifiedHandle: "JinMondy", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Tomodaki", rating: 4.6, downloads: 3400 },
		{ username: "Nandayonima", creatorName: "Nandayonima", verifiedHandle: "Nandayonima", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Tomodaki", rating: 4.6, downloads: 3400 },
		{ username: "Nyomanuk", creatorName: "Nyomanuk", verifiedHandle: "Nyomanuk", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Tomodaki", rating: 4.6, downloads: 3400 },
		{ username: "Rep", creatorName: "Rep", verifiedHandle: "Rep", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Tomodaki", rating: 4.6, downloads: 3400 },
		{ username: "TurGuntur", creatorName: "Tur Guntur", verifiedHandle: "TurGuntur", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Tomodaki", rating: 4.6, downloads: 3400 },
		{ username: "WielinoINO", creatorName: "Wielino INO", verifiedHandle: "WielinoINO", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Tomodaki", rating: 4.6, downloads: 3400 },
		{ username: "Yaps", creatorName: "Yaps", verifiedHandle: "Yaps", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Tomodaki", rating: 4.6, downloads: 3400 },

		// --- 8. Komunitas / Geng Lainnya: Senyawa SMP ---
		{ username: "Akagim", creatorName: "Akagim", verifiedHandle: "Akagim", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Senyawa SMP", rating: 4.6, downloads: 3400 },
		{ username: "BoluJeruk", creatorName: "BoluJeruk", verifiedHandle: "BoluJeruk", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Senyawa SMP", rating: 4.6, downloads: 3400 },
		{ username: "Dainveil", creatorName: "Dainveil", verifiedHandle: "Dainveil", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Senyawa SMP", rating: 4.6, downloads: 3400 },
		{ username: "DopYamada", creatorName: "DopYamada", verifiedHandle: "DopYamada", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Senyawa SMP", rating: 4.6, downloads: 3400 },
		{ username: "Dzake", creatorName: "Dzake", verifiedHandle: "Dzake", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Senyawa SMP", rating: 4.6, downloads: 3400 },
		{ username: "Ermalio", creatorName: "Ermalio", verifiedHandle: "Ermalio", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Senyawa SMP", rating: 4.6, downloads: 3400 },
		{ username: "IkiApid", creatorName: "IkiApid", verifiedHandle: "IkiApid", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Senyawa SMP", rating: 4.6, downloads: 3400 },
		{ username: "Nijar", creatorName: "Nijar", verifiedHandle: "Nijar", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Senyawa SMP", rating: 4.6, downloads: 3400 },
		{ username: "RealDevGM", creatorName: "RealDev GM", verifiedHandle: "RealDevGM", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Senyawa SMP", rating: 4.6, downloads: 3400 },
		{ username: "RefaMC", creatorName: "RefaMC", verifiedHandle: "RefaMC", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Senyawa SMP", rating: 4.6, downloads: 3400 },
		{ username: "Reinwal", creatorName: "Reinwal", verifiedHandle: "Reinwal", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Senyawa SMP", rating: 4.6, downloads: 3400 },
		{ username: "Sasera", creatorName: "Sasera", verifiedHandle: "Sasera", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Senyawa SMP", rating: 4.6, downloads: 3400 },
		{ username: "Shato", creatorName: "Shato", verifiedHandle: "Shato", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Senyawa SMP", rating: 4.6, downloads: 3400 },
		{ username: "Trindz", creatorName: "Trindz", verifiedHandle: "Trindz", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Senyawa SMP", rating: 4.6, downloads: 3400 },
		{ username: "Ulerr", creatorName: "Ulerr", verifiedHandle: "Ulerr", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Senyawa SMP", rating: 4.6, downloads: 3400 },
		{ username: "Zabiz", creatorName: "Zabiz", verifiedHandle: "Zabiz", verifiedIgn: false, group: "YouTuber Indonesia", subCategory: "Senyawa SMP", rating: 4.6, downloads: 3400 },
	],
};

export const CATEGORIES = ["Semua", ...Object.keys(CUSTOM_SKIN_LIST)];
export const YOUTUBER_SUBCATEGORIES = [
	"Semua",
	"Bakwan Gang / Bakwan SMP",
	"Bakwan: Fight Back",
	"Bakwan: Afterfall",
	"Laper Gang",
	"Laper Hardcore",
	"Brutal Entertainment & Brutal Hardcore",
	"Viva Fantasy",
	"4Brothers",
	"4 Father",
	"Dopamine",
	"BungulGank",
	"Tomodaki",
	"Senyawa SMP",
];

function computeCatalogHash() {
	const raw = JSON.stringify(CUSTOM_SKIN_LIST);
	let hash = 2166136261;
	for (let i = 0; i < raw.length; i += 1) {
		hash ^= raw.charCodeAt(i);
		hash = Math.imul(hash, 16777619);
	}
	return (hash >>> 0).toString(36);
}

const LIVE_CACHE_KEY = `${LIVE_CACHE_PREFIX}_${computeCatalogHash()}`;

function getCustomSkinEntries() {
	const seen = new Set();
	return Object.entries(CUSTOM_SKIN_LIST)
		.flatMap(([category, skins]) =>
			skins.map((skin) => ({ ...skin, category, group: skin.group || category }))
		)
		.filter((skin) => {
			const scope = `${skin.category}:${skin.subCategory || ""}:`;
			const identities = getSkinIdentityKeys(skin);
			if (identities.some((identity) => seen.has(scope + identity))) return false;
			identities.forEach((identity) => seen.add(scope + identity));
			return true;
		});
}

function getSkinIdentityKeys(skin) {
	return [
		...new Set(
			[
				skin.uuid && `uuid:${skin.uuid.replace(/-/g, "").toLowerCase()}`,
				skin.username && `name:${skin.username.trim().toLowerCase()}`,
				skin.verifiedHandle && `name:${skin.verifiedHandle.trim().toLowerCase()}`,
				...(Array.isArray(skin.aliases)
					? skin.aliases.map((alias) => `name:${alias.trim().toLowerCase()}`)
					: []),
			].filter(Boolean)
		),
	];
}

export function dedupeSkinProfiles(items) {
	const seen = new Set();
	return items.filter((skin) => {
		const identities = getSkinIdentityKeys(skin);
		if (identities.some((identity) => seen.has(identity))) return false;
		identities.forEach((identity) => seen.add(identity));
		return true;
	});
}

const uuidPattern = /^(?:[0-9a-f]{32}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

function randomUploadDate() {
	const daysAgo = Math.floor(Math.random() * 730);
	const date = new Date();
	date.setDate(date.getDate() - daysAgo);
	return date.toISOString().slice(0, 10);
}

function anonymizeLegacySkin(skin) {
	if (skin.metadataVersion === 2) return skin;
	return {
		...skin,
		uploadedBy: "Anonymous",
		uploadedAt: randomUploadDate(),
		model: skin.model || "Classic",
		metadataVersion: 2,
	};
}

function readSaved() {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		const parsed = raw ? JSON.parse(raw) : [];
		if (!Array.isArray(parsed)) return [];
		const skins = parsed.filter((item) => item && typeof item === "object").map(anonymizeLegacySkin);
		if (skins.some((skin, index) => skin !== parsed[index])) {
			try {
				localStorage.setItem(STORAGE_KEY, JSON.stringify(skins));
			} catch (error) {
				console.warn("Tidak dapat memperbarui metadata skin tersimpan.", error);
			}
		}
		return skins;
	} catch (error) {
		console.warn("Tidak dapat membaca skin tersimpan dari localStorage.", error);
		return [];
	}
}

function readRecent() {
	try {
		const raw = localStorage.getItem(RECENT_STORAGE_KEY);
		const parsed = raw ? JSON.parse(raw) : [];
		if (!Array.isArray(parsed)) return [];
		const skins = parsed.filter((item) => item && typeof item === "object").map(anonymizeLegacySkin);
		if (skins.some((skin, index) => skin !== parsed[index])) {
			try {
				localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(skins));
			} catch (error) {
				console.warn("Tidak dapat memperbarui metadata riwayat skin.", error);
			}
		}
		return skins;
	} catch (error) {
		console.warn("Tidak dapat membaca riwayat pencarian skin.", error);
		return [];
	}
}

function rememberSkin(skin) {
	const recent = [
		{ ...skin, lastSearchedAt: new Date().toISOString() },
		...readRecent().filter(
			(item) => item.id !== skin.id && item.username?.toLowerCase() !== skin.username.toLowerCase()
		),
	];
	try {
		localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(recent));
	} catch (error) {
		console.warn("Tidak dapat menyimpan riwayat pencarian skin.", error);
	}
	return recent;
}

function writeSaved(items) {
	localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function buildSkinUrls(identifier) {
	const clean = encodeURIComponent((identifier || "MHF_Steve").trim());
	const providers = [
		{
			avatar: `https://minotar.net/avatar/${clean}/128`,
			preview: `https://minotar.net/armor/body/${clean}/200.png`,
			skin: `https://minotar.net/skin/${clean}`,
		},
		{
			avatar: `https://mineatar.io/head/${clean}?scale=6`,
			preview: `https://crafatar.com/renders/body/${clean}?scale=6&overlay`,
			skin: `https://mineatar.io/skin/${clean}`,
		},
		{
			avatar: `https://crafatar.com/avatars/${clean}?size=128&overlay`,
			preview: `https://mineatar.io/body/full/${clean}?scale=6`,
			skin: `https://crafatar.com/skins/${clean}`,
		},
	];
	const fallbackProviders = [
		`https://minotar.net/skin/MHF_Steve`,
		`https://mineatar.io/skin/MHF_Steve`,
		`https://crafatar.com/skins/MHF_Steve`,
	];

	return {
		avatarUrls: providers.map((provider) => provider.avatar),
		previewUrls: providers.map((provider) => provider.preview),
		skinUrls: [...providers.map((provider) => provider.skin), ...fallbackProviders],
	};
}

function normalizeSkin({
	username,
	uuid = "",
	category = "Creator",
	rating = 4.7,
	downloads = 1200,
	uploadedBy = "Anonymous",
	uploadedAt = randomUploadDate(),
	tag = "",
	model = "Classic",
	group = "",
	subCategory = "",
	creatorName = "",
	aliases = [],
	verifiedHandle = "",
	verifiedIgn = false,
	isLiveVerified = false,
}) {
	const cleanName = (username || "").trim();
	const cleanUuid = (uuid || "").replace(/-/g, "");
	const identifier = cleanUuid || cleanName;
	const urls = buildSkinUrls(identifier);

	return {
		id: `${cleanUuid || cleanName.toLowerCase()}-${subCategory || category}`,
		username: cleanName || identifier,
		uuid: cleanUuid,
		category,
		rating,
		downloads,
		uploadedBy,
		uploadedAt,
		tag,
		metadataVersion: 2,
		model,
		group,
		subCategory,
		creatorName: creatorName || cleanName,
		aliases: Array.isArray(aliases) ? aliases : [],
		verifiedHandle,
		verifiedIgn,
		isLiveVerified,
		...urls,
		skinUrl: urls.skinUrls[0],
	};
}

async function lookupPlayerDb(query) {
	const response = await playerDbClient.get(`/${encodeURIComponent(query)}`);
	const player = response.data?.data?.player;
	if (!response.data?.success || !player) {
		throw new Error("PlayerDB tidak menemukan player tersebut.");
	}
	return player;
}

export const skinService = {
	getFeatured() {
		return getCustomSkinEntries().map((item) =>
			normalizeSkin({
				username: item.username,
				uuid: item.uuid || "",
				category: item.category,
				rating: item.rating,
				downloads: item.downloads,
				uploadedBy: "Anonymous",
				uploadedAt: randomUploadDate(),
				group: item.group,
				subCategory: item.subCategory,
				creatorName: item.creatorName,
				aliases: item.aliases,
				verifiedHandle: item.verifiedHandle || item.username,
				verifiedIgn: item.verifiedIgn || false,
				isLiveVerified: item.isLiveVerified || false,
			})
		);
	},

	async lookup(query, { remember = true } = {}) {
		const clean = (query || "").trim();
		if (!clean) {
			throw new Error("Username atau UUID wajib diisi.");
		}

		const isUuid = uuidPattern.test(clean);
		let username = clean;
		let uuid = isUuid ? clean.replace(/-/g, "") : "";
		let profileResolved = false;

		if (!isUuid) {
			try {
				const playerDbPlayer = await lookupPlayerDb(clean);
				username = playerDbPlayer.username || clean;
				uuid = playerDbPlayer.raw_id || playerDbPlayer.id || "";
				profileResolved = Boolean(playerDbPlayer.username && uuid);
			} catch {
				throw new Error("Player tidak ditemukan. Periksa username atau UUID lalu coba lagi.");
			}
		}

		if (isUuid && !profileResolved) {
			try {
				const player = await lookupPlayerDb(clean);
				if (player.username) {
					username = player.username;
					uuid = player.raw_id || player.id || uuid;
					profileResolved = true;
				}
			} catch {
				throw new Error("Player tidak ditemukan. Periksa username atau UUID lalu coba lagi.");
			}
		}

		if (!profileResolved) {
			throw new Error("Player tidak ditemukan. Periksa username atau UUID lalu coba lagi.");
		}

		const preset = getCustomSkinEntries().find(
			(item) =>
				item.username.toLowerCase() === username.toLowerCase() ||
				(Array.isArray(item.aliases) &&
					item.aliases.some((alias) => alias.toLowerCase() === username.toLowerCase()))
		);
		const skin = normalizeSkin({
			username,
			uuid,
			category: preset?.category || "Creator",
			rating: preset?.rating ?? 4.7,
			downloads: preset?.downloads ?? 1200,
			uploadedBy: "Minecraft Profile Database",
			uploadedAt: new Date().toISOString().slice(0, 10),
			tag: "Verified",
			group: preset?.group || "",
			subCategory: preset?.subCategory || "",
			creatorName: preset?.creatorName || username,
			aliases: preset?.aliases || [],
			verifiedHandle: preset?.verifiedHandle || username,
			verifiedIgn: true,
			isLiveVerified: true,
		});
		if (remember) rememberSkin(skin);
		return skin;
	},

	getSaved() {
		return readSaved();
	},

	getRecent() {
		return readRecent();
	},

	toggleSaved(skin) {
		const current = readSaved();
		const exists = current.some((item) => item.id === skin.id);
		const next = exists
			? current.filter((item) => item.id !== skin.id)
			: [skin, ...current.filter((item) => item.id !== skin.id)];
		writeSaved(next);
		return next;
	},

	isSaved(id) {
		return readSaved().some((item) => item.id === id);
	},
};

function getSimilarity(query, value) {
	const candidate = (value || "").trim().toLowerCase();
	if (!candidate) return 0;
	if (candidate === query) return 1;
	if (query.length < 2) return 0;
	if (candidate.startsWith(query)) return 0.9 + (query.length / candidate.length) * 0.1;
	if (candidate.includes(query)) return 0.8 + (query.length / candidate.length) * 0.1;
	if (query.length < 3 || candidate.length < 3) return 0;

	let previous = Array.from({ length: candidate.length + 1 }, (_, index) => index);
	for (let row = 1; row <= query.length; row += 1) {
		const current = [row];
		for (let column = 1; column <= candidate.length; column += 1) {
			const substitutionCost = query[row - 1] === candidate[column - 1] ? 0 : 1;
			current[column] = Math.min(
				current[column - 1] + 1,
				previous[column] + 1,
				previous[column - 1] + substitutionCost
			);
		}
		previous = current;
	}

	const similarity = 1 - previous[candidate.length] / Math.max(query.length, candidate.length);
	return similarity >= 0.5 ? similarity * 0.8 : 0;
}

function getSkinSearchScore(query, skin) {
	const terms = [
		skin.username,
		skin.uuid,
		skin.verifiedHandle,
		skin.creatorName,
		...(Array.isArray(skin.aliases) ? skin.aliases : []),
	];
	return Math.max(0, ...terms.map((term) => getSimilarity(query, term)));
}

export function searchCatalogSkins(query) {
	const cleanQuery = (query || "").trim().toLowerCase();
	if (!cleanQuery) throw new Error("Masukkan username atau UUID Minecraft terlebih dahulu.");

	return dedupeSkinProfiles(skinService.getFeatured())
		.map((skin) => ({ skin, score: getSkinSearchScore(cleanQuery, skin) }))
		.filter((item) => item.score >= 0.5)
		.sort(
			(a, b) =>
				b.score - a.score ||
				(b.skin.downloads || 0) - (a.skin.downloads || 0) ||
				a.skin.username.localeCompare(b.skin.username)
		)
		.slice(0, 24)
		.map((item) => item.skin);
}

export async function searchSkins(query) {
	const cleanQuery = (query || "").trim().toLowerCase();
	if (!cleanQuery) throw new Error("Masukkan username atau UUID Minecraft terlebih dahulu.");

	const similarSkins = searchCatalogSkins(cleanQuery);

	let exactSkin;
	let lookupError;
	try {
		exactSkin = await skinService.lookup(query);
	} catch (error) {
		lookupError = error;
	}

	const results = dedupeSkinProfiles(exactSkin ? [exactSkin, ...similarSkins] : similarSkins)
		.slice(0, 24);
	if (results.length > 0) return results;
	if (lookupError) throw lookupError;
	throw new Error("Tidak ditemukan skin yang cocok dengan pencarian tersebut.");
}

export function clearLiveCache() {
	try {
		const keysToRemove = [];
		for (let i = 0; i < localStorage.length; i += 1) {
			const key = localStorage.key(i);
			if (key && (key.startsWith("alzskinz_live_verify_") || key === "alzskinz_live_verify_v1")) {
				keysToRemove.push(key);
			}
		}
		keysToRemove.forEach((key) => localStorage.removeItem(key));
		liveLookupRequests.clear();
	} catch (error) {
		console.warn("Tidak dapat menghapus cache verifikasi skin.", error);
	}
}

function readLiveCache() {
	try {
		const parsed = JSON.parse(localStorage.getItem(LIVE_CACHE_KEY) || "{}");
		return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
	} catch (error) {
		console.warn("Tidak dapat membaca cache verifikasi skin.", error);
		return {};
	}
}

function writeLiveCache(cache) {
	try {
		localStorage.setItem(LIVE_CACHE_KEY, JSON.stringify(cache));
	} catch (error) {
		console.warn("Tidak dapat menyimpan cache verifikasi skin.", error);
	}
}

function buildItemCacheKey(item, candidates) {
	const baseId = (item.id || item.username || "").toLowerCase();
	const sig = candidates.map((c) => c.toLowerCase()).join("|");
	return `${baseId}::${sig}`;
}

function applyLiveCache(item, entry) {
	const liveSkin = entry.skin || {};
	const hasLiveTexture = Boolean(entry.isLiveVerified && liveSkin.username);
	return {
		...item,
		...(hasLiveTexture ? liveSkin : {}),
		id: item.id,
		category: item.category,
		group: item.group,
		subCategory: item.subCategory,
		creatorName: item.creatorName,
		aliases: item.aliases,
		uploadedBy: item.uploadedBy,
		uploadedAt: item.uploadedAt,
		verifiedHandle: item.verifiedHandle,
		verifiedIgn: entry.isLiveVerified,
		isLiveVerified: entry.isLiveVerified,
	};
}

export async function resolveLiveSkins(items) {
	const cache = readLiveCache();
	const resolved = [];

	for (let index = 0; index < items.length; index += LIVE_LOOKUP_BATCH_SIZE) {
		const batch = items.slice(index, index + LIVE_LOOKUP_BATCH_SIZE);
		const batchResults = await Promise.all(
			batch.map(async (item) => {
				const candidates = [
					item.uuid,
					item.username,
					item.verifiedHandle,
					...(Array.isArray(item.aliases) ? item.aliases : []),
				]
					.map((name) => (name || "").trim())
					.filter(Boolean);

				if (candidates.length === 0) {
					return { ...item, verifiedIgn: false, isLiveVerified: false };
				}

				const key = buildItemCacheKey(item, candidates);
				const cached = cache[key];
				if (cached?.expiresAt > Date.now()) {
					return applyLiveCache(item, cached);
				}

				let request = liveLookupRequests.get(key);
				if (!request) {
					request = (async () => {
						for (const handle of candidates) {
							try {
								const skin = await skinService.lookup(handle, { remember: false });
								return {
									expiresAt: Date.now() + LIVE_CACHE_TTL,
									isLiveVerified: true,
									skin,
								};
							} catch {
								// Coba kandidat alias berikutnya jika IGN utama belum cocok.
							}
						}
						return {
							expiresAt: Date.now() + LIVE_FAILURE_TTL,
							isLiveVerified: false,
						};
					})();
					liveLookupRequests.set(key, request);
				}

				const entry = await request;
				cache[key] = entry;
				return applyLiveCache(item, entry);
			})
		);
		resolved.push(...batchResults);
		writeLiveCache(cache);
	}

	return resolved;
}
