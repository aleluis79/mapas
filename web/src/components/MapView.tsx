import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { Node, Edge } from '../types'

delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
})

interface MapViewProps {
  nodes: Node[]
  edges: Edge[]
  layer: 'street' | 'satellite'
  edgeMode: boolean
  selectedNodeId: string | null
  onMapClick: (lat: number, lng: number) => void
  onNodeDrag: (id: string, lat: number, lng: number) => void
  onNodeClick: (id: string) => void
}

const selectedIcon = L.divIcon({
  className: '',
  html: `<div style="width: 28px; height: 28px; background: #3b82f6; border: 3px solid #1e40af; border-radius: 50%; box-shadow: 0 0 12px rgba(59,130,246,0.6); cursor: grab;"></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
})

const defaultIcon = L.divIcon({
  className: '',
  html: `<div style="width: 20px; height: 20px; background: #ef4444; border: 2px solid #fff; border-radius: 50%; box-shadow: 0 2px 6px rgba(0,0,0,0.3); cursor: grab;"></div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
})

export default function MapView({
  nodes,
  edges,
  layer,
  edgeMode,
  selectedNodeId,
  onMapClick,
  onNodeDrag,
  onNodeClick,
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const streetLayerRef = useRef<L.TileLayer | null>(null)
  const satelliteLayerRef = useRef<L.TileLayer | null>(null)
  const markersRef = useRef<Map<string, L.Marker>>(new Map())
  const polylinesRef = useRef<Map<string, L.Polyline>>(new Map())

  const onMapClickRef = useRef(onMapClick)
  const onNodeDragRef = useRef(onNodeDrag)
  const onNodeClickRef = useRef(onNodeClick)
  const edgeModeRef = useRef(edgeMode)

  onMapClickRef.current = onMapClick
  onNodeDragRef.current = onNodeDrag
  onNodeClickRef.current = onNodeClick
  edgeModeRef.current = edgeMode

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const map = L.map(containerRef.current, {
      center: [-34.92, -57.95],
      zoom: 13,
      zoomControl: true,
    })

    const street = L.tileLayer(
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://openstreetmap.org/copyright">OpenStreetMap</a>',
      }
    )
    const satellite = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 19,
        attribution: '&copy; <a href="https://esri.com">Esri</a>',
      }
    )

    street.addTo(map)

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (edgeModeRef.current) return
      onMapClickRef.current(e.latlng.lat, e.latlng.lng)
    })

    mapRef.current = map
    streetLayerRef.current = street
    satelliteLayerRef.current = satellite

    return () => {
      map.remove()
      mapRef.current = null
      streetLayerRef.current = null
      satelliteLayerRef.current = null
      markersRef.current.clear()
      polylinesRef.current.clear()
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    const street = streetLayerRef.current
    const satellite = satelliteLayerRef.current
    if (!map || !street || !satellite) return

    if (layer === 'street') {
      if (map.hasLayer(satellite)) map.removeLayer(satellite)
      if (!map.hasLayer(street)) map.addLayer(street)
    } else {
      if (map.hasLayer(street)) map.removeLayer(street)
      if (!map.hasLayer(satellite)) map.addLayer(satellite)
    }
  }, [layer])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    const markerMap = markersRef.current
    const nodeIds = new Set(nodes.map((n) => n.id))

    for (const [id, marker] of markerMap) {
      if (!nodeIds.has(id)) {
        marker.remove()
        markerMap.delete(id)
      }
    }

    for (const node of nodes) {
      const existing = markerMap.get(node.id)
      if (existing) {
        existing.setLatLng([node.lat, node.lng])
        existing.setIcon(
          node.id === selectedNodeId ? selectedIcon : defaultIcon
        )
        existing.setTooltipContent(node.label)
      } else {
        const marker = L.marker([node.lat, node.lng], {
          draggable: true,
          icon: node.id === selectedNodeId ? selectedIcon : defaultIcon,
        })
          .addTo(map)
          .bindTooltip(node.label, { permanent: false, direction: 'top' })

        marker.on('dragend', () => {
          const pos = marker.getLatLng()
          onNodeDragRef.current(node.id, pos.lat, pos.lng)
        })

        marker.on('click', (e) => {
          L.DomEvent.stopPropagation(e)
          onNodeClickRef.current(node.id)
        })

        markerMap.set(node.id, marker)
      }
    }
  }, [nodes, selectedNodeId])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    const lineMap = polylinesRef.current
    const edgeIds = new Set(edges.map((e) => e.id))

    for (const [id, polyline] of lineMap) {
      if (!edgeIds.has(id)) {
        polyline.remove()
        lineMap.delete(id)
      }
    }

    for (const edge of edges) {
      const source = nodes.find((n) => n.id === edge.source)
      const target = nodes.find((n) => n.id === edge.target)
      if (!source || !target) {
        const existing = lineMap.get(edge.id)
        if (existing) {
          existing.remove()
          lineMap.delete(edge.id)
        }
        continue
      }

      const existing = lineMap.get(edge.id)
      if (existing) {
        existing.setLatLngs([
          [source.lat, source.lng],
          [target.lat, target.lng],
        ])
      } else {
        const polyline = L.polyline(
          [
            [source.lat, source.lng],
            [target.lat, target.lng],
          ],
          {
            color: '#6366f1',
            weight: 3,
            opacity: 0.8,
          }
        ).addTo(map)
        lineMap.set(edge.id, polyline)
      }
    }
  }, [nodes, edges])

  return (
    <div
      ref={containerRef}
      className="absolute inset-0"
      style={{ cursor: edgeMode ? 'crosshair' : undefined }}
    />
  )
}
