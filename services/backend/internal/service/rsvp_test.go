package service

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/edgorman/wedding/services/backend/internal/api"
	"github.com/edgorman/wedding/services/backend/internal/entity"
)

type fakeRsvpRepository struct {
	stored []entity.Rsvp
	err    error
}

func (f *fakeRsvpRepository) Create(_ context.Context, x entity.Rsvp) error {
	if f.err != nil {
		return f.err
	}
	f.stored = append(f.stored, x)
	return nil
}

func post(rsvps *fakeRsvpRepository, body string) *httptest.ResponseRecorder {
	rec := httptest.NewRecorder()
	handler := New(Config{Logger: slog.New(slog.DiscardHandler)}, rsvps, nil, nil).Handler()
	handler.ServeHTTP(rec, httptest.NewRequest(http.MethodPost, "/rsvps", strings.NewReader(body)))
	return rec
}

func TestCreateRsvp_Refusals(t *testing.T) {
	long := strings.Repeat("a", entity.RsvpNameMaxLength+1)
	for name, c := range map[string]struct {
		body string
		err  error
		want int
	}{
		"not JSON":      {body: "yes", want: http.StatusBadRequest},
		"name too long": {body: `{"name":"` + long + `","attending":"yes"}`, want: http.StatusBadRequest},
		"body too big":  {body: strings.Repeat(" ", maxRequestBody+1), want: http.StatusRequestEntityTooLarge},
		"store failure": {body: `{"name":"Ann","attending":"yes"}`, err: errors.New("down"), want: http.StatusInternalServerError},
	} {
		if got := post(&fakeRsvpRepository{err: c.err}, c.body).Code; got != c.want {
			t.Errorf("%s: status %d, want %d", name, got, c.want)
		}
	}
}

func TestSpec_IsValid(t *testing.T) {
	spec, err := api.GetSwagger()
	if err != nil {
		t.Fatal(err)
	}
	if err := spec.Validate(t.Context()); err != nil {
		t.Errorf("packages/api/openapi.yaml is not a valid OpenAPI document: %v", err)
	}
}
