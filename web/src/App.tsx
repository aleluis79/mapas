import { useState, useEffect, useCallback } from 'react'
import type { Node, Edge } from './types'
import * as api from './api'
import MapView from './components/MapView'
import Toolbar from './components/Toolbar'

function App() {
  const [nodes, setNodes] = useState<Node[]>([])
  const [edges, setEdges] = useState<Edge[]>([])
  const [layer, setLayer] = useState<'street' | 'satellite'>('street')
  const [edgeMode, setEdgeMode] = useState(false)
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([api.fetchNodes(), api.fetchEdges()]).then(
      ([fetchedNodes, fetchedEdges]) => {
        setNodes(fetchedNodes)
        setEdges(fetchedEdges)
      }
    )
  }, [])

  const handleMapClick = useCallback(
    async (lat: number, lng: number) => {
      if (edgeMode) return
      const label = `Nodo ${nodes.length + 1}`
      try {
        const newNode = await api.createNode({ label, lat, lng })
        setNodes((prev) => [...prev, newNode])
      } catch (err) {
        console.error('Failed to create node', err)
      }
    },
    [edgeMode, nodes.length]
  )

  const handleNodeDrag = useCallback(
    async (id: string, lat: number, lng: number) => {
      const node = nodes.find((n) => n.id === id)
      if (!node) return
      try {
        const updated = await api.updateNode({ ...node, lat, lng })
        setNodes((prev) => prev.map((n) => (n.id === id ? updated : n)))
      } catch (err) {
        console.error('Failed to update node', err)
      }
    },
    [nodes]
  )

  const handleNodeClick = useCallback(
    (id: string) => {
      if (!edgeMode) return
      if (selectedNodeId === id) {
        setSelectedNodeId(null)
      } else if (selectedNodeId === null) {
        setSelectedNodeId(id)
      } else {
        api
          .createEdge({ source: selectedNodeId, target: id })
          .then((newEdge) => {
            setEdges((prev) => [...prev, newEdge])
            setSelectedNodeId(null)
          })
          .catch((err) => console.error('Failed to create edge', err))
      }
    },
    [edgeMode, selectedNodeId]
  )

  const handleLayerChange = useCallback((newLayer: 'street' | 'satellite') => {
    setLayer(newLayer)
  }, [])

  const handleEdgeModeToggle = useCallback(() => {
    setEdgeMode((prev) => {
      if (prev) setSelectedNodeId(null)
      return !prev
    })
  }, [])

  const handleDeleteNode = useCallback(async (id: string) => {
    try {
      await api.deleteNode(id)
      setNodes((prev) => prev.filter((n) => n.id !== id))
      setEdges((prev) => prev.filter((e) => e.source !== id && e.target !== id))
      setSelectedNodeId((prev) => (prev === id ? null : prev))
    } catch (err) {
      console.error('Failed to delete node', err)
    }
  }, [])

  const handleDeleteEdge = useCallback(async (id: string) => {
    try {
      await api.deleteEdge(id)
      setEdges((prev) => prev.filter((e) => e.id !== id))
    } catch (err) {
      console.error('Failed to delete edge', err)
    }
  }, [])

  const handleRenameNode = useCallback(
    async (id: string, label: string) => {
      const node = nodes.find((n) => n.id === id)
      if (!node) return
      setNodes((prev) =>
        prev.map((n) => (n.id === id ? { ...n, label } : n))
      )
      try {
        await api.updateNode({ ...node, label })
      } catch (err) {
        console.error('Failed to rename node', err)
      }
    },
    [nodes]
  )

  return (
    <div className="relative w-full h-dvh overflow-hidden">
      <MapView
        nodes={nodes}
        edges={edges}
        layer={layer}
        edgeMode={edgeMode}
        selectedNodeId={selectedNodeId}
        onMapClick={handleMapClick}
        onNodeDrag={handleNodeDrag}
        onNodeClick={handleNodeClick}
      />
      <Toolbar
        nodes={nodes}
        edges={edges}
        layer={layer}
        edgeMode={edgeMode}
        selectedNodeId={selectedNodeId}
        onLayerChange={handleLayerChange}
        onEdgeModeToggle={handleEdgeModeToggle}
        onDeleteNode={handleDeleteNode}
        onDeleteEdge={handleDeleteEdge}
        onRenameNode={handleRenameNode}
      />
    </div>
  )
}

export default App
