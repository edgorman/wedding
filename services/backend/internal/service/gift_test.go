package service

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"slices"
	"strings"
	"testing"

	"github.com/edgorman/wedding/services/backend/internal/entity"
	"github.com/edgorman/wedding/services/backend/internal/repository"
)

type fakeGiftRepository struct{ stored map[string]entity.GiftClaim }

func (f *fakeGiftRepository) Create(_ context.Context, x entity.GiftClaim) error {
	if _, ok := f.stored[x.ID]; ok {
		return repository.ErrExists
	}
	f.stored[x.ID] = x
	return nil
}

func (f *fakeGiftRepository) Get(_ context.Context, id string) (entity.GiftClaim, error) {
	x, ok := f.stored[id]
	if !ok {
		return x, repository.ErrNotFound
	}
	return x, nil
}

func (f *fakeGiftRepository) Delete(_ context.Context, id string) error {
	delete(f.stored, id)
	return nil
}

func (f *fakeGiftRepository) List(context.Context) ([]entity.GiftClaim, error) {
	var all []entity.GiftClaim
	for _, x := range f.stored {
		all = append(all, x)
	}
	slices.SortFunc(all, func(a, b entity.GiftClaim) int { return strings.Compare(a.ID, b.ID) })
	return all, nil
}

type fakeMailer struct {
	rsvps      []entity.Rsvp
	claims     []entity.GiftClaim
	links      []string
	err        error
	receipts   []entity.GiftClaim
	receiptErr error
}

func (f *fakeMailer) SendGiftReceipt(_ context.Context, x entity.GiftClaim) error {
	if f.receiptErr != nil {
		return f.receiptErr
	}
	f.receipts = append(f.receipts, x)
	return nil
}

func (f *fakeMailer) SendRsvp(_ context.Context, x entity.Rsvp) error {
	if f.err != nil {
		return f.err
	}
	f.rsvps = append(f.rsvps, x)
	return nil
}

func (f *fakeMailer) SendGiftClaim(_ context.Context, x entity.GiftClaim, link string) error {
	if f.err != nil {
		return f.err
	}
	f.claims, f.links = append(f.claims, x), append(f.links, link)
	return nil
}

func giftService(gifts *fakeGiftRepository, mailer repository.Mailer) http.Handler {
	config := Config{Logger: slog.New(slog.DiscardHandler), SiteURL: "https://example.com"}
	return New(config, gifts, mailer).Handler()
}

func call(h http.Handler, method, target, body string) *httptest.ResponseRecorder {
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest(method, target, strings.NewReader(body)))
	return rec
}

func TestGiftClaim_Refusals(t *testing.T) {
	gifts := &fakeGiftRepository{stored: map[string]entity.GiftClaim{}}
	open := giftService(gifts, &fakeMailer{})
	for name, c := range map[string]struct {
		handler      http.Handler
		target, body string
		want         int
	}{
		"unknown gift": {open, "/gifts/yacht/claims", `{}`, http.StatusNotFound},
		"no name":      {open, "/gifts/tree/claims", `{"email":"a@example.com"}`, http.StatusBadRequest},
		"bad email":    {open, "/gifts/tree/claims", `{"name":"Ann","email":"nope"}`, http.StatusBadRequest},
		"line break":   {open, "/gifts/tree/claims", `{"name":"Ann\nBcc: x","email":"a@example.com"}`, http.StatusBadRequest},
		"list closed": {
			giftService(gifts, nil), "/gifts/tree/claims", `{"name":"Ann","email":"a@example.com"}`, http.StatusServiceUnavailable,
		},
	} {
		if got := call(c.handler, http.MethodPost, c.target, c.body).Code; got != c.want {
			t.Errorf("%s: status %d, want %d", name, got, c.want)
		}
	}
	if len(gifts.stored) != 0 {
		t.Errorf("stored %+v", gifts.stored)
	}
}

func TestGiftList_ClosedWithoutMail(t *testing.T) {
	gifts := &fakeGiftRepository{stored: map[string]entity.GiftClaim{}}
	if body := call(giftService(gifts, nil), http.MethodGet, "/gifts", "").Body.String(); !strings.Contains(body, `"open":false`) {
		t.Errorf("body = %s", body)
	}
}

func TestGiftReset_WrongToken(t *testing.T) {
	gifts := &fakeGiftRepository{stored: map[string]entity.GiftClaim{"tree": {ID: "tree", Gift: "tree", Token: "right"}}}
	h := giftService(gifts, &fakeMailer{err: errors.New("unused")})
	if got := call(h, http.MethodPost, "/gifts/reset?claim=tree&token=wrong", "").Code; got != http.StatusNotFound || len(gifts.stored) != 1 {
		t.Errorf("status %d, stored %+v", got, gifts.stored)
	}
}
