package database

import (
	"context"
	"embed"
	"fmt"
	"os"

	"github.com/jackc/pgx/v5/pgxpool"
)

//go:embed schema.sql
var schemaSQL embed.FS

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

type DB struct {
	pool *pgxpool.Pool
}

func NewDB() (*DB, error) {
	connStr := fmt.Sprintf(
		"host=%s port=%s dbname=%s user=%s password=%s sslmode=disable",
		getEnv("DB_HOST", "localhost"),
		getEnv("DB_PORT", "5432"),
		getEnv("DB_NAME", "mapas"),
		getEnv("DB_USER", "postgres"),
		getEnv("DB_PASSWORD", "postgres"),
	)

	pool, err := pgxpool.New(context.Background(), connStr)
	if err != nil {
		return nil, fmt.Errorf("failed to connect to database: %w", err)
	}

	return &DB{pool: pool}, nil
}

func getEnv(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}

func (db *DB) Close() {
	db.pool.Close()
}

func (db *DB) Init() error {
	schema, err := schemaSQL.ReadFile("schema.sql")
	if err != nil {
		return fmt.Errorf("failed to read embedded schema: %w", err)
	}

	_, err = db.pool.Exec(context.Background(), string(schema))
	if err != nil {
		return fmt.Errorf("failed to execute schema: %w", err)
	}

	return nil
}

func (db *DB) ListNodes(ctx context.Context) ([]Node, error) {
	query := "SELECT id, label, lat, lng FROM nodes ORDER BY id"
	rows, err := db.pool.Query(ctx, query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	nodes := make([]Node, 0)
	for rows.Next() {
		var n Node
		if err := rows.Scan(&n.ID, &n.Label, &n.Lat, &n.Lng); err != nil {
			return nil, err
		}
		nodes = append(nodes, n)
	}
	return nodes, nil
}

func (db *DB) CreateNode(ctx context.Context, node *Node) error {
	query := "INSERT INTO nodes (id, label, lat, lng) VALUES ($1, $2, $3, $4)"
	_, err := db.pool.Exec(ctx, query, node.ID, node.Label, node.Lat, node.Lng)
	return err
}

func (db *DB) UpdateNode(ctx context.Context, id string, node *Node) error {
	query := "UPDATE nodes SET label = $1, lat = $2, lng = $3 WHERE id = $4"
	_, err := db.pool.Exec(ctx, query, node.Label, node.Lat, node.Lng, id)
	return err
}

func (db *DB) DeleteNode(ctx context.Context, id string) error {
	query := "DELETE FROM nodes WHERE id = $1"
	_, err := db.pool.Exec(ctx, query, id)
	return err
}

func (db *DB) ListEdges(ctx context.Context) ([]Edge, error) {
	query := "SELECT id, source, target FROM edges ORDER BY id"
	rows, err := db.pool.Query(ctx, query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	edges := make([]Edge, 0)
	for rows.Next() {
		var e Edge
		if err := rows.Scan(&e.ID, &e.Source, &e.Target); err != nil {
			return nil, err
		}
		edges = append(edges, e)
	}
	return edges, nil
}

func (db *DB) CreateEdge(ctx context.Context, edge *Edge) error {
	query := "INSERT INTO edges (id, source, target) VALUES ($1, $2, $3)"
	_, err := db.pool.Exec(ctx, query, edge.ID, edge.Source, edge.Target)
	return err
}

func (db *DB) DeleteEdge(ctx context.Context, id string) error {
	query := "DELETE FROM edges WHERE id = $1"
	_, err := db.pool.Exec(ctx, query, id)
	return err
}
