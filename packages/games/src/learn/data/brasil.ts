// Estados do Brasil: sigla, nome, capital, região e posição no mapa de ladrilhos
// (coluna, linha), usado pelo visual `map` e pelos jogos de geografia.
export type Region = 'Norte' | 'Nordeste' | 'Centro-Oeste' | 'Sudeste' | 'Sul';
export type State = { uf: string; name: string; capital: string; region: Region; tile: [number, number] };

export const STATES: State[] = [
  { uf: 'RR', name: 'Roraima', capital: 'Boa Vista', region: 'Norte', tile: [2, 0] },
  { uf: 'AP', name: 'Amapá', capital: 'Macapá', region: 'Norte', tile: [4, 0] },
  { uf: 'AM', name: 'Amazonas', capital: 'Manaus', region: 'Norte', tile: [1, 1] },
  { uf: 'PA', name: 'Pará', capital: 'Belém', region: 'Norte', tile: [3, 1] },
  { uf: 'MA', name: 'Maranhão', capital: 'São Luís', region: 'Nordeste', tile: [5, 1] },
  { uf: 'CE', name: 'Ceará', capital: 'Fortaleza', region: 'Nordeste', tile: [6, 1] },
  { uf: 'RN', name: 'Rio Grande do Norte', capital: 'Natal', region: 'Nordeste', tile: [7, 1] },
  { uf: 'AC', name: 'Acre', capital: 'Rio Branco', region: 'Norte', tile: [0, 2] },
  { uf: 'RO', name: 'Rondônia', capital: 'Porto Velho', region: 'Norte', tile: [1, 2] },
  { uf: 'TO', name: 'Tocantins', capital: 'Palmas', region: 'Norte', tile: [4, 2] },
  { uf: 'PI', name: 'Piauí', capital: 'Teresina', region: 'Nordeste', tile: [5, 2] },
  { uf: 'PE', name: 'Pernambuco', capital: 'Recife', region: 'Nordeste', tile: [6, 2] },
  { uf: 'PB', name: 'Paraíba', capital: 'João Pessoa', region: 'Nordeste', tile: [7, 2] },
  { uf: 'MT', name: 'Mato Grosso', capital: 'Cuiabá', region: 'Centro-Oeste', tile: [2, 3] },
  { uf: 'GO', name: 'Goiás', capital: 'Goiânia', region: 'Centro-Oeste', tile: [3, 3] },
  { uf: 'DF', name: 'Distrito Federal', capital: 'Brasília', region: 'Centro-Oeste', tile: [4, 3] },
  { uf: 'BA', name: 'Bahia', capital: 'Salvador', region: 'Nordeste', tile: [5, 3] },
  { uf: 'SE', name: 'Sergipe', capital: 'Aracaju', region: 'Nordeste', tile: [6, 3] },
  { uf: 'AL', name: 'Alagoas', capital: 'Maceió', region: 'Nordeste', tile: [7, 3] },
  { uf: 'MS', name: 'Mato Grosso do Sul', capital: 'Campo Grande', region: 'Centro-Oeste', tile: [2, 4] },
  { uf: 'MG', name: 'Minas Gerais', capital: 'Belo Horizonte', region: 'Sudeste', tile: [4, 4] },
  { uf: 'ES', name: 'Espírito Santo', capital: 'Vitória', region: 'Sudeste', tile: [5, 4] },
  { uf: 'SP', name: 'São Paulo', capital: 'São Paulo', region: 'Sudeste', tile: [3, 5] },
  { uf: 'RJ', name: 'Rio de Janeiro', capital: 'Rio de Janeiro', region: 'Sudeste', tile: [4, 5] },
  { uf: 'PR', name: 'Paraná', capital: 'Curitiba', region: 'Sul', tile: [3, 6] },
  { uf: 'SC', name: 'Santa Catarina', capital: 'Florianópolis', region: 'Sul', tile: [3, 7] },
  { uf: 'RS', name: 'Rio Grande do Sul', capital: 'Porto Alegre', region: 'Sul', tile: [3, 8] },
];

export const REGION_COLOR: Record<Region, string> = {
  Norte: '#2f9e44',
  Nordeste: '#f08c00',
  'Centro-Oeste': '#c2255c',
  Sudeste: '#1c7ed6',
  Sul: '#7048e8',
};
