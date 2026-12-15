// Marquesina de fotos y video: avanza sola y se arrastra con el dedo o el mouse.
// "archivo" es el nombre dentro de src/assets/ (sin extensión).

export interface ElementoGaleria {
  tipo: 'foto' | 'video';
  archivo: string;
  alt: string;
}

export const galeria: ElementoGaleria[] = [
  { tipo: 'foto', archivo: 'barra/barra-1', alt: 'Barra de snacks de Buena Mordida montada en un evento' },
  { tipo: 'foto', archivo: 'vasitos/vasito-cerca', alt: 'Vasito preparado de Buena Mordida visto de cerca' },
  { tipo: 'video', archivo: 'videos/montaje', alt: 'Preparando vasitos en la barra de Buena Mordida durante un evento' },
  { tipo: 'foto', archivo: 'galeria/invitados', alt: 'Invitados disfrutando sus vasitos' },
  { tipo: 'video', archivo: 'barra/barra-2', alt: 'Detalle de la barra de snacks con los vasitos listos' },
];
