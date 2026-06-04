import type { Node, Edge } from '../types'

interface ToolbarProps {
  nodes: Node[]
  edges: Edge[]
  layer: 'street' | 'satellite'
  edgeMode: boolean
  selectedNodeId: string | null
  onLayerChange: (layer: 'street' | 'satellite') => void
  onEdgeModeToggle: () => void
  onDeleteNode: (id: string) => void
  onDeleteEdge: (id: string) => void
  onRenameNode: (id: string, label: string) => void
}

export default function Toolbar({
  nodes,
  edges,
  layer,
  edgeMode,
  onLayerChange,
  onEdgeModeToggle,
  onDeleteNode,
  onDeleteEdge,
  onRenameNode,
}: ToolbarProps) {
  return (
    <div className="absolute top-4 left-4 z-[1000] flex flex-col gap-2 w-64">
      <div className="bg-white rounded-lg shadow-lg p-3 flex flex-col gap-2">
        <div className="flex gap-1">
          <button
            onClick={() => onLayerChange('street')}
            className={`flex-1 px-3 py-1.5 text-sm rounded-md transition-colors ${
              layer === 'street'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Calles
          </button>
          <button
            onClick={() => onLayerChange('satellite')}
            className={`flex-1 px-3 py-1.5 text-sm rounded-md transition-colors ${
              layer === 'satellite'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Satélite
          </button>
        </div>

        <button
          onClick={onEdgeModeToggle}
          className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
            edgeMode
              ? 'bg-green-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          {edgeMode ? '▼ Enlazar nodos' : '→ Agregar enlace'}
        </button>
      </div>

      <div className="bg-white rounded-lg shadow-lg p-3 max-h-96 overflow-y-auto">
        <h3 className="text-sm font-semibold text-gray-600 mb-2">
          Nodos ({nodes.length})
        </h3>
        {nodes.length === 0 && (
          <p className="text-xs text-gray-400">
            Haz clic en el mapa para agregar nodos
          </p>
        )}
        <ul className="flex flex-col gap-1">
          {nodes.map((node) => (
            <li
              key={node.id}
              className="flex items-center gap-2 text-xs group"
            >
              <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" />
              <input
                value={node.label}
                onChange={(e) => onRenameNode(node.id, e.target.value)}
                className="flex-1 truncate bg-transparent border-b border-transparent hover:border-gray-300 focus:border-blue-500 focus:outline-none px-1 py-0.5"
              />
              <span className="text-gray-400 shrink-0">
                {node.lat.toFixed(4)}, {node.lng.toFixed(4)}
              </span>
              <button
                onClick={() => onDeleteNode(node.id)}
                className="text-red-400 hover:text-red-600 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                title="Eliminar nodo"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      </div>

      {edges.length > 0 && (
        <div className="bg-white rounded-lg shadow-lg p-3 max-h-48 overflow-y-auto">
          <h3 className="text-sm font-semibold text-gray-600 mb-2">
            Enlaces ({edges.length})
          </h3>
          <ul className="flex flex-col gap-1">
            {edges.map((edge) => {
              const source = nodes.find((n) => n.id === edge.source)
              const target = nodes.find((n) => n.id === edge.target)
              return (
                <li
                  key={edge.id}
                  className="flex items-center gap-2 text-xs group"
                >
                  <span className="w-2 h-0.5 rounded bg-indigo-400 shrink-0" />
                  <span className="flex-1 truncate text-gray-600">
                    {source?.label ?? '?'} → {target?.label ?? '?'}
                  </span>
                  <button
                    onClick={() => onDeleteEdge(edge.id)}
                    className="text-red-400 hover:text-red-600 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Eliminar enlace"
                  >
                    ✕
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
