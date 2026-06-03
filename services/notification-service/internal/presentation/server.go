package presentation

import (
	"log"

	"github.com/gofiber/fiber/v2"
	"notification-service/internal/application"
	"notification-service/internal/infrastructure"
)

type Server struct {
	app *fiber.App
	proc *application.NotificationProcessor
	log  *infrastructure.NotificationLog
}

func NewServer(proc *application.NotificationProcessor, log *infrastructure.NotificationLog) *Server {
	s := &Server{
		app:  fiber.New(),
		proc: proc,
		log:  log,
	}
	s.routes()
	return s
}

func (s *Server) routes() {
	s.app.Get("/health", func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{"status": "healthy", "service": "notification-service"})
	})

	s.app.Get("/notifications", func(c *fiber.Ctx) error {
		limit := c.QueryInt("limit", 20)
		notifs, err := s.log.GetRecent(c.Context(), limit)
		if err != nil {
			return c.Status(500).JSON(fiber.Map{"error": err.Error()})
		}
		return c.JSON(fiber.Map{"notifications": notifs})
	})

	// Optional: manual trigger for testing (not for prod)
	s.app.Post("/notify", func(c *fiber.Ctx) error {
		var evt map[string]interface{}
		if err := c.BodyParser(&evt); err != nil {
			return c.Status(400).JSON(fiber.Map{"error": err.Error()})
		}
		// Would construct CloudEvent and call proc in real
		return c.JSON(fiber.Map{"received": true})
	})
}

func (s *Server) Start(addr string) error {
	log.Printf("Notification Service (Go/Fiber) listening on %s", addr)
	return s.app.Listen(addr)
}
