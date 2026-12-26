package service

import (
	"net/http"

	"github.com/edgorman/wedding/services/backend/internal/api"
	"github.com/edgorman/wedding/services/backend/internal/entity"
)

func (s *Service) CreateRsvp(w http.ResponseWriter, r *http.Request) {
	var request api.RsvpRequest
	if !readJSON(w, r, &request) {
		return
	}
	dietary := ""
	if request.Dietary != nil {
		dietary = *request.Dietary
	}
	rsvp, err := entity.NewRsvp(request.Name, string(request.Attending), dietary)
	if err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	// The email is the only record, so an answer that can't be sent is refused.
	if s.mailer == nil {
		writeError(w, http.StatusServiceUnavailable, "RSVPs are not open yet")
		return
	}
	if err := s.mailer.SendRsvp(r.Context(), rsvp); err != nil {
		s.internalError(w, r, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
