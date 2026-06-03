# Multi-stage for Notification Service (Go 1.26 + Fiber + Redis)
# Hexagonal, idempotent consumer of all events

FROM golang:1.26-alpine AS builder
WORKDIR /app
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -o /notification ./cmd/server

FROM alpine:latest
WORKDIR /root/
COPY --from=builder /notification .
EXPOSE 8080
CMD ["./notification"]
