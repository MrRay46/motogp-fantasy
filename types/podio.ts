export type ResultadoFinal = {
  id: number;
  usuario: string;
  posicion: number;
  puntos: number;
};

export type Podio = {
  temporada: number;
  jugadores: (ResultadoFinal & { avatar: string | null })[];
  resultadoPersonal: ResultadoFinal | null;
};
