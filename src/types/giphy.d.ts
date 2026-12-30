export interface GifImage {
  url: string;
  webp?: string;
  height?: number | string;
  width?: number | string;
}

export interface IGif {
  id: string;
  images: {
    downsized?: GifImage;
    downsized_medium?: GifImage;
    fixed_height_small?: GifImage;
    fixed_width?: GifImage;
    fixed_width_small?: GifImage;
    original: GifImage;
    original_still?: GifImage;
    preview_gif?: GifImage;
  };
  slug: string;
  title: string;
}

export interface Category {
  gif: IGif;
  name: string;
  name_encoded: string;
}
