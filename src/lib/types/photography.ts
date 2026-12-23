export interface PhotographyImage {
  id: string;
  /** The 900px-wide file, for grids */
  src: string;
  /** The 2400px-wide file, for the lightbox */
  largeSrc: string;
  alt: string;
  title?: string;
  category?: string;
  /** Dimensions of the large file */
  width: number;
  height: number;
  /** Shown in the landing page's photography teaser */
  featured?: boolean;
}

export interface PhotographySection {
  id: string;
  title: string;
  images: PhotographyImage[];
}

