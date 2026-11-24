export type PlaceLink = {
  label: string;
  url: string;
};

export type PlaceImage = {
  url: string;
  source?: string;
};

export type Place = {
  id: string;
  name: string;
  kind: 'city' | 'town' | 'place' | 'monument';
  country: string;
  lat: number;
  lon: number;
  images: PlaceImage[];
  links: PlaceLink[];
  description: string;
  tags: string[];
};
