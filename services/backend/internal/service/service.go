package service

import (
	"log/slog"
	"net/http"

	"github.com/edgorman/wedding/services/backend/internal/api"
	"github.com/edgorman/wedding/services/backend/internal/repository"
)

type Config struct {
	Environment string
	Commit      string
	Logger      *slog.Logger
}

type Service struct {
	cfg   Config
	rsvps repository.RsvpRepository
}

func New(cfg Config, rsvps repository.RsvpRepository) *Service {
	return &Service{cfg: cfg, rsvps: rsvps}
}

func (s *Service) logger() *slog.Logger {
	if s.cfg.Logger != nil {
		return s.cfg.Logger
	}
	return slog.Default()
}

// internalError hides the cause from the caller and logs it, which is where the 5xx alert points.
func (s *Service) internalError(w http.ResponseWriter, r *http.Request, err error) {
	s.logger().Error("request failed", "route", r.Pattern, "error", err)
	writeError(w, http.StatusInternalServerError, "internal error")
}

func (s *Service) Handler() http.Handler {
	mux := http.NewServeMux()
	// Requests arrive only through the frontend's Worker, on the site's own origin, which also
	// rate-limits them (docs/decisions/0003-backend.md).
	api.HandlerWithOptions(s, api.StdHTTPServerOptions{BaseRouter: mux})
	return mux
}
