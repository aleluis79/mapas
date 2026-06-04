import type { Node, Edge } from './types'

const BASE = '/api'

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`)
  }
  if (res.status === 204) return undefined as T
  return res.json()
}

export function fetchNodes(): Promise<Node[]> {
  return request('/nodes')
}

export function createNode(data: Omit<Node, 'id'>): Promise<Node> {
  return request('/nodes', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function updateNode(data: Node): Promise<Node> {
  return request(`/nodes/${data.id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export function deleteNode(id: string): Promise<void> {
  return request(`/nodes/${id}`, { method: 'DELETE' })
}

export function fetchEdges(): Promise<Edge[]> {
  return request('/edges')
}

export function createEdge(data: Omit<Edge, 'id'>): Promise<Edge> {
  return request('/edges', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function deleteEdge(id: string): Promise<void> {
  return request(`/edges/${id}`, { method: 'DELETE' })
}
