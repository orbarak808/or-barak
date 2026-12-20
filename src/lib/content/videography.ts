import { VideoRole } from "@/lib/enums/video-role.enum";
import { VideoItem } from "@/lib/types/videography";

// Order matters: every list renders in file order.
//
// comingSoon: held back for a later release. The film shows as a locked
// card (its local poster and title only); its url never leaves the server.
// To release one, delete its `comingSoon: true` line.
//
// series: the slug of a FilmSeries below. A series lists its films in
// episode order; each of those films points back at it.

/**
 * A named series of films, announced together on the homepage. To add one
 * (e.g. Vol. 2): add an entry here, set `series` on its films, and add its
 * tagline to src/messages/en.json and he.json under `taglineKey`.
 */
export interface FilmSeries {
  slug: string;
  /** Kept in English in every language */
  title: string;
  /** Kept in English in every language, set in the heading's italic accent */
  volume: string;
  /** Message key for the one-line tagline */
  taglineKey: string;
  /** Film titles, in episode order */
  films: string[];
}

export const filmSeries: FilmSeries[] = [
  {
    slug: "road-trip-vol-1",
    title: "Road Trip",
    volume: "Vol. 1",
    taglineKey: "series_road_trip_vol_1_tagline",
    films: [
      "Academic Bridge Fellowship",
      "Nia Therapeutics",
      "Joe McGovern",
      "Magic",
      "Save Cinema",
      "The Booklady"
    ]
  }
];

export const videographyVideos: VideoItem[] = [
  {
    role: VideoRole.Directed_Filmed_Edited,
    title: "The Booklady",
    url: "https://youtu.be/vOPwA3h1hss",
    comingSoon: true,
    series: "road-trip-vol-1",
    poster: "/images/films/the-booklady.jpg",
    category: "Short Film"
  },
  {
    role: VideoRole.Directed_Filmed_Edited,
    title: "Magic",
    url: "https://youtu.be/djaIqqFDX6U",
    comingSoon: true,
    series: "road-trip-vol-1",
    poster: "/images/films/magic.jpg",
    category: "Short Film"
  },
  {
    role: VideoRole.Directed_Filmed_Edited,
    title: "Save Cinema",
    url: "https://youtu.be/OxPKrjwFD3w",
    comingSoon: true,
    series: "road-trip-vol-1",
    poster: "/images/films/save-cinema.jpg"
  },
  {
    role: VideoRole.Directed_Filmed_Edited,
    title: "Joe McGovern",
    url: "https://youtu.be/mUhTr9D3nIk",
    comingSoon: true,
    series: "road-trip-vol-1",
    poster: "/images/films/joe-mcgovern.jpg"
  },
  {
    role: VideoRole.Directed_Filmed_Edited,
    title: "Nia Therapeutics",
    url: "https://youtu.be/_NRFxVC78-Q",
    comingSoon: true,
    series: "road-trip-vol-1",
    poster: "/images/films/nia-therapeutics.jpg"
  },
  {
    role: VideoRole.Directed_Filmed_Edited,
    title: "Academic Bridge Fellowship",
    url: "https://youtu.be/Cj4F1seMxMA",
    comingSoon: true,
    series: "road-trip-vol-1",
    poster: "/images/films/academic-bridge-fellowship.jpg",
    thumbnailVersion: 2
  },
  {
    role: VideoRole.Directed_Filmed_Edited,
    title: "Chabad of Tiburon",
    url: "https://youtu.be/5DFiiIYycUs"
  },
  {
    role: VideoRole.Directed_Filmed_Edited,
    title: "Boundaries (Short Film)",
    url: "https://youtu.be/8AteGtAEHI8",
    thumbnailVersion: 2
  },
  {
    role: VideoRole.Directed_Filmed_Edited,
    title: "Chabad of Sonoma County",
    url: "https://youtu.be/NwjSxRFWY_o"
  },
  {
    role: VideoRole.Directed_Filmed_Edited,
    title: "Whole Time (Music Video)",
    url: "https://youtu.be/0B4ZbF_Gw3c"
  },
  {
    role: VideoRole.Directed_Filmed_Edited,
    title: "Israel Deep Dive",
    url: "https://youtu.be/9nq_QBjySag"
  },
  {
    role: VideoRole.Directed_Filmed_Edited,
    title: "Ahavti Otah (Music Video)",
    url: "https://www.youtube.com/watch?v=Veqxwphnsjg&list=RDVeqxwphnsjg&start_radio=1"
  },
  {
    role: VideoRole.Directed_Filmed_Edited,
    title: "Hillel NSO (Short Documentary)",
    url: "https://youtu.be/ty-NHGnAsWk"
  },
  {
    role: VideoRole.Directed_Filmed_Edited,
    title: "Ben Adam (Music Video)",
    url: "https://youtu.be/U1DDEjH66jE"
  },
  {
    role: VideoRole.Directed_Filmed_Edited,
    title: "Nes & Stilla (Tour Show)",
    url: "https://youtu.be/FgfBbW-q2uM"
  },
  {
    role: VideoRole.Directed_Filmed_Edited,
    title: "Dorin Or (Musical Show)",
    url: "https://youtu.be/zvIZPNiIOEk"
  },
  {
    role: VideoRole.Directed_Filmed_Edited,
    title: "Matan Levi (Wedding Song)",
    url: "https://youtu.be/EdPTFuQu-4k"
  },
  {
    role: VideoRole.Directed_Filmed_Edited,
    title: "Barel & Sele (Odem - Music Video)",
    url: "https://www.youtube.com/watch?v=qrDvVaY3HsA&list=RDqrDvVaY3HsA&start_radio=1"
  },
  {
    role: VideoRole.Directed_Filmed_Edited,
    title: "Hod Segev (Live Session)",
    url: "https://youtu.be/22N0hm8e6eI"
  },
  {
    role: VideoRole.Directed_Filmed_Edited,
    title: "DoP Reel (Short Film)",
    url: "https://youtu.be/jQqvYsPlRik"
  },
  {
    role: VideoRole.Directed_Filmed_Edited,
    title: "Same old story (Short Film)",
    url: "https://youtu.be/WA9YKAIh0ZY"
  },
  {
    role: VideoRole.Directed_Filmed_Edited,
    title: "Stephan Legar (BTS)",
    url: "https://youtu.be/IvNEbaLxmY8"
  },
  {
    role: VideoRole.Directed_Filmed_Edited,
    title: "Ballerina (Vibe Video)",
    url: "https://youtu.be/HG_IXNlaHAA"
  },
  {
    role: VideoRole.Head_Producer,
    title: "Amir Dadon (Brit Olam - Music Video)",
    url: "https://www.youtube.com/watch?v=88P9rPT5ogs"
  },
  {
    role: VideoRole.Head_Producer,
    title: "Lihi Toledano (Amor Shalom - Music Video)",
    url: "https://www.youtube.com/watch?v=zCmBYYg45Ek"
  },
  {
    role: VideoRole.Head_Producer,
    title: "Fultrunk (Bereshit - Music Video)",
    url: "https://www.youtube.com/watch?v=ECyHvyvt_mI"
  },
  {
    role: VideoRole.Head_Producer,
    title: "Alma Gov (If its love - Music Video)",
    url: "https://www.youtube.com/watch?v=KWQhXxYZDA8"
  },
  {
    role: VideoRole.Head_Producer,
    title: "Elai Botner & The Outside Kids (The Day Will Come - Music Video)",
    url: "https://www.youtube.com/watch?v=5dHnSP5-NuE"
  },
  {
    role: VideoRole.Head_Producer,
    title: "Avner Gadassi (Keyword - Music Video)",
    url: "https://www.youtube.com/watch?v=ByLkKe0tlRo"
  },
  {
    role: VideoRole.Head_Producer,
    title: "Osher Cohen (Next Year - Music Video)",
    url: "https://www.youtube.com/watch?v=GZkZwT-VzR8"
  },
  {
    role: VideoRole.Head_Producer,
    title: "Lil Koko (I Did It - Music Video)",
    url: "https://www.youtube.com/watch?v=9XzL9zYmbbs&list=RD9XzL9zYmbbs&start_radio=1"
  },
  {
    role: VideoRole.Head_Producer,
    title: "Barel & Sela (Glasses - Music Video)",
    url: "https://www.youtube.com/watch?v=MSfzJLyMhWQ&list=RDMSfzJLyMhWQ&start_radio=1"
  },
  {
    role: VideoRole.Executive_Producer,
    title: "Static (Federer - Music Video)",
    url: "https://www.youtube.com/watch?v=pQTkDVohdnc&list=RDpQTkDVohdnc&start_radio=1"
  },
  {
    role: VideoRole.Executive_Producer,
    title: "Benaia Barabi (Pure Soul - Music Video)",
    url: "https://www.youtube.com/watch?v=7ctqHiZigxU&list=RD7ctqHiZigxU&start_radio=1"
  },
  {
    role: VideoRole.Executive_Producer,
    title: "Noam Betan (Madame - Music Video)",
    url: "https://www.youtube.com/watch?v=rqs8NZusLj8&list=RDrqs8NZusLj8&start_radio=1"
  },
  {
    role: VideoRole.Executive_Producer,
    title: "Stephane Legar & Shahar Saul (Scooter Braun - Music Video)",
    url: "https://www.youtube.com/watch?v=S8ja1LyiwcQ&list=RDS8ja1LyiwcQ&start_radio=1"
  },
  {
    role: VideoRole.Executive_Producer,
    title: "Ofek Adanek (Fucking Mad - Music Video)",
    url: "https://www.youtube.com/watch?v=rbp1TEAHqsM&list=RDrbp1TEAHqsM&start_radio=1"
  },
  {
    role: VideoRole.Executive_Producer,
    title: "Stephane Legar (Step4Step - Music Video)",
    url: "https://www.youtube.com/watch?v=7SBcmWZ-KFY"
  },
  {
    role: VideoRole.Executive_Producer,
    title: "Duda (Shalem - Music Video)",
    url: "http://youtube.com/watch?v=wciPERUuPa4"
  },
  {
    role: VideoRole.Executive_Producer,
    title: "Duda (Rappers - Music Video)",
    url: "https://www.youtube.com/watch?v=vWg-hiTB35w"
  },
  {
    role: VideoRole.Executive_Producer,
    title: "Kaveret (Kan 11 - Music Video)",
    url: "https://www.youtube.com/watch?v=6PXRMvZF19I"
  },
  {
    role: VideoRole.BTS_PA,
    title: "Ness & Stilla (Bumpers - Music Video)",
    url: "https://www.youtube.com/watch?v=_I56eDHwQr8&list=RD_I56eDHwQr8&start_radio=1"
  },
  {
    role: VideoRole.BTS_PA,
    title: "Stephane Legar (Before, After - Music Video)",
    url: "https://www.youtube.com/watch?v=IvWYSE23-bs&list=RDIvWYSE23-bs&start_radio=1"
  },
  {
    role: VideoRole.BTS_PA,
    title: "Ofek Adanek (Haters - Music Video)",
    url: "https://www.youtube.com/watch?v=375kmG8S_a8&list=RD375kmG8S_a8&start_radio=1"
  },
  {
    role: VideoRole.BTS_PA,
    title: "LSKV (Mi Ani - Music Video)",
    url: "https://www.youtube.com/watch?v=QqzGk1eRXZw&list=RDQqzGk1eRXZw&start_radio=1"
  },
  {
    role: VideoRole.BTS_PA,
    title: "Ofek Adanek (That's How It Is - Music Video)",
    url: "https://www.youtube.com/watch?v=mYzZsc5weyg&list=RDmYzZsc5weyg&start_radio=1"
  },
  {
    role: VideoRole.BTS_PA,
    title: "Enshanilo (The Whole World & His Wife - Music Video)",
    url: "https://www.youtube.com/watch?v=Anx_juuCWwY"
  }
];

/** A locked film as the browser sees it: no url, no YouTube id */
export interface LockedFilm {
  title: string;
  poster: string;
  /** Its number within its series, from 1 */
  episode?: number;
}

const lock = ({ title, poster }: VideoItem, episode?: number): LockedFilm => {
  if (!poster) throw new Error(`"${title}" is comingSoon but has no poster`);
  return episode ? { title, poster, episode } : { title, poster };
};

/** A series as the browser sees it: its locked films, numbered */
export interface SeriesView extends Omit<FilmSeries, "films"> {
  films: LockedFilm[];
}

export const seriesViews: SeriesView[] = filmSeries.map(({ films, ...series }) => ({
  ...series,
  films: films.map((title, index) => {
    const video = videographyVideos.find((v) => v.title === title);
    if (!video) throw new Error(`Series ${series.slug} lists "${title}", which is not in videographyVideos`);
    if (video.series !== series.slug) throw new Error(`"${title}" is listed in ${series.slug} but its series field says ${video.series ?? "nothing"}`);
    return { video, episode: index + 1 };
  })
    // A released film leaves the locked row; it plays under Earlier work
    .filter(({ video }) => video.comingSoon)
    .map(({ video, episode }) => lock(video, episode))
}));

for (const video of videographyVideos) {
  if (video.series && !filmSeries.some((s) => s.slug === video.series && s.films.includes(video.title))) {
    throw new Error(`"${video.title}" points at series ${video.series}, which does not list it`);
  }
}

/** Locked films outside any series, stripped to title and poster */
export const comingSoonFilms: LockedFilm[] = videographyVideos
  .filter((video) => video.comingSoon && !video.series)
  .map((video) => lock(video));

/** Everything that may reach the browser with its url */
const releasedVideos = videographyVideos.filter((video) => !video.comingSoon);

export const headProducerVideos = releasedVideos.filter(
  (video) => video.role === VideoRole.Head_Producer
);

export const executiveProducerVideos = releasedVideos.filter(
  (video) => video.role === VideoRole.Executive_Producer
);

export const btsPaVideos = releasedVideos.filter(
  (video) => video.role === VideoRole.BTS_PA
);

export const directedFilmedAndEdited = releasedVideos.filter(
  (video) => video.role === VideoRole.Directed_Filmed_Edited
);
