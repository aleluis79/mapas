package main

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"log"
	"net/http"
	"sync"
)

type Node struct {
	ID    string  `json:"id"`
	Label string  `json:"label"`
	Lat   float64 `json:"lat"`
	Lng   float64 `json:"lng"`
}

type Edge struct {
	ID     string `json:"id"`
	Source string `json:"source"`
	Target string `json:"target"`
}

type Store struct {
	mu    sync.RWMutex
	nodes map[string]Node
	edges map[string]Edge
}

func NewStore() *Store {
	return &Store{
		nodes: make(map[string]Node),
		edges: make(map[string]Edge),
	}
}

func newID() string {
	b := make([]byte, 16)
	rand.Read(b)
	return hex.EncodeToString(b)
}

func cors(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusOK)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func writeJSON(w http.ResponseWriter, status int, data any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(data)
}

func (s *Store) handleGetNodes(w http.ResponseWriter, r *http.Request) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	nodes := make([]Node, 0, len(s.nodes))
	for _, n := range s.nodes {
		nodes = append(nodes, n)
	}
	writeJSON(w, http.StatusOK, nodes)
}

func (s *Store) handleCreateNode(w http.ResponseWriter, r *http.Request) {
	var node Node
	if err := json.NewDecoder(r.Body).Decode(&node); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid JSON"})
		return
	}
	node.ID = newID()
	s.mu.Lock()
	s.nodes[node.ID] = node
	s.mu.Unlock()
	writeJSON(w, http.StatusCreated, node)
}

func (s *Store) handleUpdateNode(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	var node Node
	if err := json.NewDecoder(r.Body).Decode(&node); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid JSON"})
		return
	}
	node.ID = id
	s.mu.Lock()
	if _, exists := s.nodes[id]; !exists {
		s.mu.Unlock()
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "not found"})
		return
	}
	s.nodes[id] = node
	s.mu.Unlock()
	writeJSON(w, http.StatusOK, node)
}

func (s *Store) handleDeleteNode(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	s.mu.Lock()
	delete(s.nodes, id)
	for eid, e := range s.edges {
		if e.Source == id || e.Target == id {
			delete(s.edges, eid)
		}
	}
	s.mu.Unlock()
	w.WriteHeader(http.StatusNoContent)
}

func (s *Store) handleGetEdges(w http.ResponseWriter, r *http.Request) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	edges := make([]Edge, 0, len(s.edges))
	for _, e := range s.edges {
		edges = append(edges, e)
	}
	writeJSON(w, http.StatusOK, edges)
}

func (s *Store) handleCreateEdge(w http.ResponseWriter, r *http.Request) {
	var edge Edge
	if err := json.NewDecoder(r.Body).Decode(&edge); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid JSON"})
		return
	}
	edge.ID = newID()
	s.mu.Lock()
	s.edges[edge.ID] = edge
	s.mu.Unlock()
	writeJSON(w, http.StatusCreated, edge)
}

func (s *Store) handleDeleteEdge(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	s.mu.Lock()
	delete(s.edges, id)
	s.mu.Unlock()
	w.WriteHeader(http.StatusNoContent)
}

func main() {
	store := NewStore()
	mux := http.NewServeMux()

	mux.HandleFunc("GET /api/nodes", store.handleGetNodes)
	mux.HandleFunc("POST /api/nodes", store.handleCreateNode)
	mux.HandleFunc("PUT /api/nodes/{id}", store.handleUpdateNode)
	mux.HandleFunc("DELETE /api/nodes/{id}", store.handleDeleteNode)

	mux.HandleFunc("GET /api/edges", store.handleGetEdges)
	mux.HandleFunc("POST /api/edges", store.handleCreateEdge)
	mux.HandleFunc("DELETE /api/edges/{id}", store.handleDeleteEdge)

	handler := cors(mux)
	log.Println("API server listening on :3001")
	log.Fatal(http.ListenAndServe(":3001", handler))
}
