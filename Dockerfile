FROM golang:1.26-alpine AS builder

WORKDIR /build

COPY api/go.mod api/go.sum ./
RUN go mod download

COPY api/ .

RUN go build -o /mapas-api

FROM alpine:latest

WORKDIR /app

COPY --from=builder /mapas-api /mapas-api

EXPOSE 3001

CMD ["/mapas-api"]
