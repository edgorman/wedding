package service

import (
	"context"
	"crypto/rand"
	"crypto/subtle"
	"errors"
	"html/template"
	"net/http"
	"net/url"
	"slices"
	"strings"
	"time"

	"github.com/edgorman/wedding/services/backend/internal/api"
	"github.com/edgorman/wedding/services/backend/internal/entity"
	"github.com/edgorman/wedding/services/backend/internal/repository"
)

// The list is closed until there is somewhere to send the emails and an address to link back to.
func (s *Service) giftsOpen() bool { return s.mailer != nil && s.cfg.SiteURL != "" }

func (s *Service) ListGifts(w http.ResponseWriter, r *http.Request) {
	claims, err := s.gifts.List(r.Context())
	if err != nil {
		s.internalError(w, r, err)
		return
	}
	reserved := []string{}
	for _, c := range claims {
		if c.Gift != entity.HoneymoonFund {
			reserved = append(reserved, c.Gift)
		}
	}
	slices.Sort(reserved)
	writeJSON(w, http.StatusOK, api.GiftListResponse{Open: s.giftsOpen(), Reserved: reserved})
}

func (s *Service) CreateGiftClaim(w http.ResponseWriter, r *http.Request, gift string) {
	if _, ok := entity.Gifts[gift]; !ok {
		writeError(w, http.StatusNotFound, "no such gift")
		return
	}
	var request api.GiftClaimRequest
	if !readJSON(w, r, &request) {
		return
	}
	amount := 0
	if request.Amount != nil {
		amount = *request.Amount
	}
	message := ""
	if request.Message != nil {
		message = *request.Message
	}
	claim, err := entity.NewGiftClaim(gift, request.Name, request.Email, amount, message)
	if err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	if !s.giftsOpen() {
		writeError(w, http.StatusServiceUnavailable, "the gift list is not open yet")
		return
	}
	claim.Token, claim.CreatedAt = rand.Text(), time.Now().UTC()
	if gift == entity.HoneymoonFund {
		claim.ID = gift + "-" + rand.Text()
	}
	if err := s.gifts.Create(r.Context(), claim); errors.Is(err, repository.ErrExists) {
		writeError(w, http.StatusConflict, "someone has already reserved this gift")
		return
	} else if err != nil {
		s.internalError(w, r, err)
		return
	}
	reset := s.cfg.SiteURL + "/api/gifts/reset?" + url.Values{"claim": {claim.ID}, "token": {claim.Token}}.Encode()
	if err := s.mailer.SendGiftClaim(r.Context(), claim, reset); err != nil {
		// A claim nobody was told about would block the gift for good, so take it back.
		if undo := s.gifts.Delete(context.WithoutCancel(r.Context()), claim.ID); undo != nil {
			err = errors.Join(err, undo)
		}
		s.internalError(w, r, err)
		return
	}
	// The couple already know, so the claim stands even if the guest's receipt can't be sent.
	if err := s.mailer.SendGiftReceipt(r.Context(), claim); err != nil {
		s.logger().Error("gift receipt not sent", "error", err)
	}
	w.WriteHeader(http.StatusNoContent)
}

var resetPage = template.Must(template.New("reset").Parse(`<!doctype html>
<html lang="en-GB"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Release a gift</title>
<body style="font: 18px/1.5 Georgia, serif; max-width: 30rem; margin: 3rem auto; padding: 0 1rem">
<p>{{.Message}}</p>
{{if .Action}}<form method="post" action="{{.Action}}"><button style="font: inherit; padding: .5rem 1.5rem">Release it</button></form>{{end}}
`))

// ShowGiftReset only asks: mail scanners open links, so opening one must change nothing.
func (s *Service) ShowGiftReset(w http.ResponseWriter, r *http.Request, params api.ShowGiftResetParams) {
	claim, ok := s.claimFor(w, r, params.Claim, params.Token)
	if !ok {
		return
	}
	what := entity.Gifts[claim.Gift]
	// Relative, so it posts back through the Worker's /api.
	action := "reset?" + url.Values{"claim": {claim.ID}, "token": {claim.Token}}.Encode()
	writePage(w, http.StatusOK, claim.Name+" ("+claim.Email+") claimed: "+what+". Release it?", action)
}

func (s *Service) ResetGift(w http.ResponseWriter, r *http.Request, params api.ResetGiftParams) {
	claim, ok := s.claimFor(w, r, params.Claim, params.Token)
	if !ok {
		return
	}
	if err := s.gifts.Delete(r.Context(), claim.ID); err != nil {
		s.internalError(w, r, err)
		return
	}
	writePage(w, http.StatusOK, "Released. "+entity.Gifts[claim.Gift]+" is back on the list.", "")
}

func (s *Service) claimFor(w http.ResponseWriter, r *http.Request, id, token string) (entity.GiftClaim, bool) {
	const gone = "This link no longer works. The gift may already have been released."
	// A slash would name a different Firestore path.
	if id == "" || strings.Contains(id, "/") {
		writePage(w, http.StatusNotFound, gone, "")
		return entity.GiftClaim{}, false
	}
	claim, err := s.gifts.Get(r.Context(), id)
	if errors.Is(err, repository.ErrNotFound) || (err == nil && subtle.ConstantTimeCompare([]byte(claim.Token), []byte(token)) != 1) {
		writePage(w, http.StatusNotFound, gone, "")
		return entity.GiftClaim{}, false
	}
	if err != nil {
		s.internalError(w, r, err)
		return entity.GiftClaim{}, false
	}
	return claim, true
}

func writePage(w http.ResponseWriter, status int, message, action string) {
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("Referrer-Policy", "no-referrer")
	w.WriteHeader(status)
	_ = resetPage.Execute(w, struct{ Message, Action string }{message, action})
}
