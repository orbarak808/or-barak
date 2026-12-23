import { PhotographyImage } from "@/lib/types/photography";
import { PhotoTag } from "../enums/photo-tags.enum";

// The photographs live in public/images/photography/, each in two WebP sizes:
// `src` (900px wide) for the grids and `largeSrc` (2400px wide) for the
// lightbox. `width` and `height` are the large file's; the gallery lays its
// rows out from them. To add a photo, run scripts/photos.mjs on it: it
// writes the files and prints the dimensions.

const catalogImages: PhotographyImage[] = [
  {
    id: "catalog-2",
    src: "/images/photography/catalog-2-900.webp",
    largeSrc: "/images/photography/catalog-2-2400.webp",
    width: 2400,
    height: 1600,
    alt: "Catalog image 2",
    title: "Catalog image 2",
    category: PhotoTag.ART
  },

  {
    id: "catalog-3",
    src: "/images/photography/catalog-3-900.webp",
    largeSrc: "/images/photography/catalog-3-2400.webp",
    width: 2400,
    height: 1762,
    alt: "Catalog image 3",
    title: "Catalog image 3",
    category: PhotoTag.ART
  },
  {
    id: "catalog-4",
    src: "/images/photography/catalog-4-900.webp",
    largeSrc: "/images/photography/catalog-4-2400.webp",
    width: 2400,
    height: 1600,
    alt: "Catalog image 4",
    title: "Image 4",
    category: PhotoTag.ART
  },
  {
    id: "catalog-5",
    src: "/images/photography/catalog-5-900.webp",
    largeSrc: "/images/photography/catalog-5-2400.webp",
    width: 2400,
    height: 1600,
    alt: "Catalog image 5",
    title: "Image 5",
    category: PhotoTag.ART
  },
  {
    id: "catalog-6",
    src: "/images/photography/catalog-6-900.webp",
    largeSrc: "/images/photography/catalog-6-2400.webp",
    width: 2400,
    height: 1600,
    alt: "Catalog image 6",
    title: "Image 6",
    category: PhotoTag.ART
  },
  {
    id: "catalog-7",
    src: "/images/photography/catalog-7-900.webp",
    largeSrc: "/images/photography/catalog-7-2400.webp",
    width: 2400,
    height: 1600,
    alt: "Catalog image 7",
    title: "Image 7",
    category: PhotoTag.ART
  },
  {
    id: "catalog-8",
    src: "/images/photography/catalog-8-900.webp",
    largeSrc: "/images/photography/catalog-8-2400.webp",
    width: 2400,
    height: 1600,
    alt: "Catalog image 8",
    title: "Image 8",
    category: PhotoTag.ART
  },
  {
    id: "catalog-9",
    src: "/images/photography/catalog-9-900.webp",
    largeSrc: "/images/photography/catalog-9-2400.webp",
    width: 2400,
    height: 1600,
    alt: "Catalog image 9",
    title: "Image 9",
    category: PhotoTag.ART
  },
  {
    id: "catalog-10",
    src: "/images/photography/catalog-10-900.webp",
    largeSrc: "/images/photography/catalog-10-2400.webp",
    width: 2400,
    height: 1905,
    alt: "Catalog image 10",
    title: "Image 10",
    category: PhotoTag.ART
  },
  {
    id: "catalog-11",
    src: "/images/photography/catalog-11-900.webp",
    largeSrc: "/images/photography/catalog-11-2400.webp",
    width: 2400,
    height: 3451,
    alt: "Catalog image 11",
    title: "Image 11",
    category: PhotoTag.ART
  },
  {
    id: "catalog-12",
    src: "/images/photography/catalog-12-900.webp",
    largeSrc: "/images/photography/catalog-12-2400.webp",
    width: 2400,
    height: 1600,
    alt: "Catalog image 12",
    title: "Image 12",
    category: PhotoTag.ART
  },
  {
    id: "catalog-13",
    src: "/images/photography/catalog-13-900.webp",
    largeSrc: "/images/photography/catalog-13-2400.webp",
    width: 2400,
    height: 1600,
    alt: "Catalog image 13",
    title: "Image 13",
    category: PhotoTag.ART
  },
  {
    id: "catalog-14",
    src: "/images/photography/catalog-14-900.webp",
    largeSrc: "/images/photography/catalog-14-2400.webp",
    width: 2400,
    height: 1600,
    alt: "Catalog image 14",
    title: "Image 14",
    category: PhotoTag.ART
  },
  {
    id: "catalog-15",
    src: "/images/photography/catalog-15-900.webp",
    largeSrc: "/images/photography/catalog-15-2400.webp",
    width: 2400,
    height: 1600,
    alt: "Catalog image 15",
    title: "Image 15",
    category: PhotoTag.ART
  },
  {
    id: "catalog-16",
    src: "/images/photography/catalog-16-900.webp",
    largeSrc: "/images/photography/catalog-16-2400.webp",
    width: 2400,
    height: 1600,
    alt: "Catalog image 16",
    title: "Image 16",
    category: PhotoTag.ART
  },
  {
    id: "catalog-19",
    src: "/images/photography/catalog-19-900.webp",
    largeSrc: "/images/photography/catalog-19-2400.webp",
    width: 2400,
    height: 1600,
    alt: "Catalog image 19",
    title: "Image 19",
    category: PhotoTag.ART
  },
  {
    id: "catalog-18",
    src: "/images/photography/catalog-18-900.webp",
    largeSrc: "/images/photography/catalog-18-2400.webp",
    width: 2400,
    height: 1279,
    alt: "Catalog image 18",
    title: "Image 18",
    category: PhotoTag.ART
  },
  {
    id: "catalog-taxi",
    src: "/images/photography/catalog-taxi-900.webp",
    largeSrc: "/images/photography/catalog-taxi-2400.webp",
    width: 2400,
    height: 3105,
    alt: "Selected work 4",
    title: "Architecture",
    category: PhotoTag.ARCHITECTURE
  },
  {
    id: "catalog-20",
    src: "/images/photography/catalog-20-900.webp",
    largeSrc: "/images/photography/catalog-20-2400.webp",
    width: 2400,
    height: 1600,
    alt: "Catalog image 20",
    title: "Image 20",
    category: PhotoTag.ART
  }
];

// Selected Works - First section (smaller images)
export const selectedWorks: PhotographyImage[] = [
  {
    id: "selected-10",
    featured: true,
    src: "/images/photography/selected-10-900.webp",
    largeSrc: "/images/photography/selected-10-2400.webp",
    width: 2400,
    height: 1560,
    alt: "Selected work 10",
    title: "10",
    category: PhotoTag.PERSON
  },
  {
    id: "selected-11",
    src: "/images/photography/selected-11-900.webp",
    largeSrc: "/images/photography/selected-11-2400.webp",
    width: 2400,
    height: 1600,
    alt: "Selected work 11",
    title: "11",
    category: PhotoTag.NATURE
  },
  {
    id: "selected-3",
    featured: true,
    src: "/images/photography/selected-3-900.webp",
    largeSrc: "/images/photography/selected-3-2400.webp",
    width: 2400,
    height: 1384,
    alt: "Selected work 3",
    title: "Neon Sign",
    category: PhotoTag.NATURE
  },
  {
    id: "selected-1",
    src: "/images/photography/selected-1-900.webp",
    largeSrc: "/images/photography/selected-1-2400.webp",
    width: 2400,
    height: 3600,
    alt: "Selected work 1",
    title: "The Set",
    category: PhotoTag.PRODUCTION
  },
  {
    id: "selected-2",
    src: "/images/photography/selected-2-900.webp",
    largeSrc: "/images/photography/selected-2-2400.webp",
    width: 2400,
    height: 1600,
    alt: "Selected work 2",
    title: "Street Photography",
    category: PhotoTag.STREET
  },
  {
    id: "selected-5",
    src: "/images/photography/selected-5-900.webp",
    largeSrc: "/images/photography/selected-5-2400.webp",
    width: 2400,
    height: 1600,
    alt: "Selected work 5",
    title: "Landscape",
    category: PhotoTag.LANDSCAPE
  },
  {
    id: "selected-6",
    src: "/images/photography/selected-6-900.webp",
    largeSrc: "/images/photography/selected-6-2400.webp",
    width: 2400,
    height: 1936,
    alt: "Selected work 6",
    title: "Architecture",
    category: PhotoTag.ARCHITECTURE
  },
  {
    id: "selected-7",
    src: "/images/photography/selected-7-900.webp",
    largeSrc: "/images/photography/selected-7-2400.webp",
    width: 2400,
    height: 1349,
    alt: "Selected work 7",
    title: "Nature",
    category: PhotoTag.NATURE
  },
  {
    id: "selected-8",
    src: "/images/photography/selected-8-900.webp",
    largeSrc: "/images/photography/selected-8-2400.webp",
    width: 2400,
    height: 1349,
    alt: "Selected work 8",
    title: "Architecture",
    category: PhotoTag.ARCHITECTURE
  },
  {
    id: "selected-9",
    featured: true,
    src: "/images/photography/selected-9-900.webp",
    largeSrc: "/images/photography/selected-9-2400.webp",
    width: 2400,
    height: 1600,
    alt: "Selected work 9",
    title: "Architecture",
    category: PhotoTag.ARCHITECTURE
  },
  {
    id: "selected-12",
    featured: true,
    src: "/images/photography/selected-12-900.webp",
    largeSrc: "/images/photography/selected-12-2400.webp",
    width: 2400,
    height: 1600,
    alt: "Selected work 12",
    title: "12",
    category: PhotoTag.ARCHITECTURE
  },
  {
    id: "selected-13",
    src: "/images/photography/selected-13-900.webp",
    largeSrc: "/images/photography/selected-13-2400.webp",
    width: 2400,
    height: 1600,
    alt: "Selected work 13",
    title: "13",
    category: PhotoTag.ARCHITECTURE
  }
];

// Top 20 - Second section (bigger images)
export const topImages: PhotographyImage[] = [
  {
    id: "top-1",
    src: "/images/photography/top-1-900.webp",
    largeSrc: "/images/photography/top-1-2400.webp",
    width: 2400,
    height: 1620,
    alt: "Top image 1",
    title: "Portrait Series"
  },
  {
    id: "top-2",
    src: "/images/photography/top-2-900.webp",
    largeSrc: "/images/photography/top-2-2400.webp",
    width: 2400,
    height: 1600,
    alt: "Top image 2",
    title: "Urban Life"
  },
  {
    id: "top-3",
    src: "/images/photography/top-3-900.webp",
    largeSrc: "/images/photography/top-3-2400.webp",
    width: 2400,
    height: 1600,
    alt: "Basketball Game",
    title: "Basketball Game"
  },
  {
    id: "top-4",
    src: "/images/photography/top-4-900.webp",
    largeSrc: "/images/photography/top-4-2400.webp",
    width: 2400,
    height: 1767,
    alt: "Top image 4",
    title: "City Lights"
  },
  {
    id: "top-5",
    featured: true,
    src: "/images/photography/top-5-900.webp",
    largeSrc: "/images/photography/top-5-2400.webp",
    width: 2400,
    height: 1696,
    alt: "Top image 5",
    title: "Ocean View"
  },
  {
    id: "top-6",
    src: "/images/photography/top-6-900.webp",
    largeSrc: "/images/photography/top-6-2400.webp",
    width: 2400,
    height: 1736,
    alt: "Top image 6",
    title: "Forest Path"
  },
  {
    id: "top-7",
    src: "/images/photography/top-7-900.webp",
    largeSrc: "/images/photography/top-7-2400.webp",
    width: 2400,
    height: 1600,
    alt: "Top image 7",
    title: "Desert Sunset"
  },
  {
    id: "top-8",
    src: "/images/photography/top-8-900.webp",
    largeSrc: "/images/photography/top-8-2400.webp",
    width: 2400,
    height: 1600,
    alt: "Top image 8",
    title: "Abstract Forms"
  },
  {
    id: "top-9",
    src: "/images/photography/top-9-900.webp",
    largeSrc: "/images/photography/top-9-2400.webp",
    width: 2400,
    height: 1399,
    alt: "Top image 9",
    title: "Minimalist"
  },
  {
    id: "top-10",
    src: "/images/photography/top-10-900.webp",
    largeSrc: "/images/photography/top-10-2400.webp",
    width: 2400,
    height: 1422,
    alt: "Top image 10",
    title: "Textures"
  },
  {
    id: "top-11",
    src: "/images/photography/top-11-900.webp",
    largeSrc: "/images/photography/top-11-2400.webp",
    width: 2400,
    height: 1349,
    alt: "Top image 11",
    title: "Portrait Study"
  },
  {
    id: "top-12",
    src: "/images/photography/top-12-900.webp",
    largeSrc: "/images/photography/top-12-2400.webp",
    width: 2400,
    height: 1349,
    alt: "Top image 12",
    title: "Street Scene"
  },
  {
    id: "top-13",
    src: "/images/photography/top-13-900.webp",
    largeSrc: "/images/photography/top-13-2400.webp",
    width: 2384,
    height: 4240,
    alt: "Top image 13",
    title: "Mountain Peak"
  },
  {
    id: "top-14",
    featured: true,
    src: "/images/photography/top-14-900.webp",
    largeSrc: "/images/photography/top-14-2400.webp",
    width: 2400,
    height: 1349,
    alt: "Top image 14",
    title: "Night City"
  },
  {
    id: "top-15",
    src: "/images/photography/top-15-900.webp",
    largeSrc: "/images/photography/top-15-2400.webp",
    width: 2400,
    height: 1635,
    alt: "Top image 15",
    title: "Coastal"
  },
  {
    id: "top-16",
    src: "/images/photography/top-16-900.webp",
    largeSrc: "/images/photography/top-16-2400.webp",
    width: 2400,
    height: 1600,
    alt: "Top image 16",
    title: "Golden Hour"
  },
  {
    id: "top-17",
    src: "/images/photography/top-17-900.webp",
    largeSrc: "/images/photography/top-17-2400.webp",
    width: 2400,
    height: 1600,
    alt: "Top image 17",
    title: "Urban Geometry"
  },
  {
    id: "top-18",
    src: "/images/photography/top-18-900.webp",
    largeSrc: "/images/photography/top-18-2400.webp",
    width: 2400,
    height: 1600,
    alt: "Top image 18",
    title: "Serenity"
  },
  {
    id: "top-19",
    src: "/images/photography/top-19-900.webp",
    largeSrc: "/images/photography/top-19-2400.webp",
    width: 2400,
    height: 1600,
    alt: "Top image 19",
    title: "Dramatic Light"
  },
  {
    id: "top-20",
    src: "/images/photography/top-20-900.webp",
    largeSrc: "/images/photography/top-20-2400.webp",
    width: 2400,
    height: 1600,
    alt: "Top image 20",
    title: "Wilderness"
  }
];

// Full Catalog - Third section (varied sizes)
export const fullCatalog: PhotographyImage[] = catalogImages;

// Get all images for lightbox navigation (includes all sections without duplicates)
export function getAllPhotographyImages(): PhotographyImage[] {
  return [...selectedWorks, ...topImages, ...fullCatalog];
}

// Landing page photography teaser — any image from any group can be featured.
// Display order is set here, independent of array order; a featured image
// missing from this list sorts to the end.
const featuredPhotoOrder = [
  "selected-3",
  "top-5",
  "selected-10",
  "selected-9",
  "selected-12",
  "top-14"
];

const featuredRank = (image: PhotographyImage): number => {
  const rank = featuredPhotoOrder.indexOf(image.id);
  return rank === -1 ? featuredPhotoOrder.length : rank;
};

export const featuredPhotos: PhotographyImage[] = getAllPhotographyImages()
  .filter((image) => image.featured === true)
  .sort((a, b) => featuredRank(a) - featuredRank(b));

// Frames printed on the contact section's film strips. Each also has a
// 240px file for its small frame: run scripts/photos.mjs with --strip.
const filmStripPhotoIds = [
  ...featuredPhotoOrder,
  "selected-1",
  "selected-2",
  "selected-6",
  "top-1"
];

export const filmStripPhotos: PhotographyImage[] = filmStripPhotoIds
  .map((id) => getAllPhotographyImages().find((image) => image.id === id))
  .filter((image): image is PhotographyImage => !!image);

export const filmStripSrc = (image: PhotographyImage): string =>
  `/images/photography/${image.id}-240.webp`;
