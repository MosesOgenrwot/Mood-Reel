export type Service = "netflix" | "prime" | "hulu" | "disney" | "paramount";
export type Mood = "happy" | "sad" | "angry" | "anxious" | "excited" | "calm" | "romantic" | "nostalgic" | "curious";
export interface Movie { id: string; title: string; year: number; runtime: number; rating: number; genres: string[]; moods: Mood[]; services: Service[]; overview: string; poster?: string | null; }

export const SERVICES: Record<Service, { name: string; color: string; url: string }> = {
  netflix: { name: "Netflix", color: "#e50914", url: "https://www.netflix.com" },
  prime: { name: "Prime Video", color: "#00a8e1", url: "https://www.primevideo.com" },
  hulu: { name: "Hulu", color: "#1ce783", url: "https://www.hulu.com" },
  disney: { name: "Disney+", color: "#113ccf", url: "https://www.disneyplus.com" },
  paramount: { name: "Paramount+", color: "#0064ff", url: "https://www.paramountplus.com" },
};

// Sample catalogue. Availability is illustrative: replace with TMDB watch-provider data (see docs/ARCHITECTURE.md).
const m = (id: string, title: string, year: number, runtime: number, rating: number, genres: string, moods: string, services: string, overview: string): Movie =>
  ({ id, title, year, runtime, rating, genres: genres.split(","), moods: moods.split(",") as Mood[], services: services.split(",") as Service[], overview });

export const MOVIES: Movie[] = [
  m("inception", "Inception", 2010, 148, 8.8, "Sci-Fi,Thriller", "curious,excited", "netflix,prime", "A thief who steals secrets from dreams is offered one last job: planting an idea instead."),
  m("paddington2", "Paddington 2", 2017, 104, 7.8, "Comedy,Family", "happy,calm", "prime,hulu", "The polite bear is framed for a theft and sets out to clear his name."),
  m("insideout", "Inside Out", 2015, 95, 8.1, "Animation,Family", "sad,happy,nostalgic", "disney", "A girl's emotions argue over how to handle a big move to a new city."),
  m("johnwick", "John Wick", 2014, 101, 7.4, "Action,Crime", "angry,excited", "prime,paramount", "A retired hitman returns to the underworld to avenge a personal loss."),
  m("quietplace", "A Quiet Place", 2018, 90, 7.5, "Horror,Thriller", "anxious,excited", "paramount,prime", "A family survives in silence among creatures that hunt by sound."),
  m("notebook", "The Notebook", 2004, 123, 7.8, "Romance,Drama", "romantic,sad,nostalgic", "netflix,hulu", "A summer romance is tested by class, war and time."),
  m("coco", "Coco", 2017, 105, 8.4, "Animation,Family", "nostalgic,happy,sad", "disney", "A boy enters the Land of the Dead to uncover his family's musical past."),
  m("madmax", "Mad Max: Fury Road", 2015, 120, 8.1, "Action,Sci-Fi", "angry,excited", "netflix,prime", "A desert chase turns into a fight for freedom and a promised refuge."),
  m("grandbudapest", "The Grand Budapest Hotel", 2014, 99, 8.1, "Comedy,Crime", "happy,curious,nostalgic", "hulu", "A legendary concierge and his lobby boy get tangled in a stolen painting caper."),
  m("shawshank", "The Shawshank Redemption", 1994, 142, 9.3, "Drama", "sad,calm,nostalgic", "netflix,prime", "Two prisoners form a friendship across decades of hope and patience."),
  m("getout", "Get Out", 2017, 104, 7.7, "Horror,Thriller", "anxious,curious", "prime,hulu", "A weekend at his girlfriend's family estate reveals something deeply wrong."),
  m("lalaland", "La La Land", 2016, 128, 8.0, "Romance,Musical", "romantic,happy,nostalgic", "prime,hulu", "A pianist and an actress chase dreams and each other in Los Angeles."),
  m("darkknight", "The Dark Knight", 2008, 152, 9.0, "Action,Crime", "angry,anxious,excited", "netflix,prime", "Batman faces an agent of chaos who pushes Gotham to its limits."),
  m("totoro", "My Neighbor Totoro", 1988, 86, 8.1, "Animation,Family", "calm,happy,nostalgic", "netflix", "Two sisters discover gentle forest spirits near their new country home."),
  m("parasite", "Parasite", 2019, 132, 8.5, "Thriller,Drama", "anxious,curious,angry", "hulu", "A poor family schemes its way into a wealthy household with dark consequences."),
  m("topgun", "Top Gun: Maverick", 2022, 130, 8.2, "Action,Drama", "excited,nostalgic", "paramount,prime", "A veteran pilot trains a new generation for an almost impossible mission."),
  m("bigfish", "Big Fish", 2003, 125, 8.0, "Fantasy,Drama", "nostalgic,sad,calm", "netflix", "A son untangles his dying father's tall tales to find the man behind them."),
  m("superbad", "Superbad", 2007, 113, 7.6, "Comedy", "happy,excited", "netflix,prime", "Two friends try to pull off one wild night before graduation."),
  m("arrival", "Arrival", 2016, 116, 7.9, "Sci-Fi,Drama", "curious,calm,sad", "paramount,prime", "A linguist races to decode an alien language before tensions boil over."),
  m("spiderverse", "Spider-Man: Into the Spider-Verse", 2018, 117, 8.4, "Animation,Action", "excited,happy", "netflix,prime", "Miles Morales meets Spider-People from other dimensions."),
  m("eternalsunshine", "Eternal Sunshine of the Spotless Mind", 2004, 108, 8.3, "Romance,Sci-Fi", "sad,romantic,curious", "prime,hulu", "After a breakup, a couple erases each other from memory."),
  m("knivesout", "Knives Out", 2019, 130, 7.9, "Mystery,Comedy", "curious,happy,excited", "prime,hulu", "A detective investigates the death of a wealthy novelist surrounded by his family."),
  m("wallie", "WALL-E", 2008, 98, 8.4, "Animation,Sci-Fi", "calm,romantic,sad", "disney", "A lonely robot cleaning Earth finds love and a reason to save humanity."),
  m("gladiator", "Gladiator", 2000, 155, 8.5, "Action,Drama", "angry,sad,excited", "paramount,prime", "A betrayed general becomes a gladiator and seeks revenge on a corrupt emperor."),
  m("sixthsense", "The Sixth Sense", 1999, 107, 8.2, "Thriller,Mystery", "anxious,curious,sad", "hulu,prime", "A child psychologist helps a boy who says he sees the dead."),
  m("princess", "The Princess Bride", 1987, 98, 8.0, "Fantasy,Comedy", "happy,romantic,nostalgic", "disney,hulu", "A farmhand sets out to rescue his true love in a tale of swordplay and wit."),
  m("moana", "Moana", 2016, 107, 7.6, "Animation,Family", "happy,excited,calm", "disney", "A navigator sails beyond the reef to save her island."),
  m("hereditary", "Hereditary", 2018, 127, 7.3, "Horror,Drama", "anxious,sad", "prime", "A family unravels after the death of its secretive matriarch."),
  m("amelie", "Amélie", 2001, 122, 8.3, "Romance,Comedy", "romantic,happy,calm", "hulu,prime", "A shy Parisian waitress quietly improves other people's lives."),
  m("fightclub", "Fight Club", 1999, 139, 8.8, "Drama,Thriller", "angry,curious,anxious", "hulu,prime", "An insomniac office worker and a soap maker start an underground fight club."),
  m("interstellar", "Interstellar", 2014, 169, 8.7, "Sci-Fi,Drama", "curious,sad,excited", "paramount,prime", "Explorers travel through a wormhole in search of a new home for humanity."),
  m("ratatouille", "Ratatouille", 2007, 111, 8.1, "Animation,Comedy", "happy,calm,romantic", "disney", "A rat with a gift for cooking joins the kitchen of a Paris restaurant."),
];
