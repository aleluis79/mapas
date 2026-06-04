export interface Node {
  id: string
  label: string
  lat: number
  lng: number
}

export interface Edge {
  id: string
  source: string
  target: string
}
