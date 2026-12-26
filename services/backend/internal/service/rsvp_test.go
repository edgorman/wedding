package service

import (
	"errors"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/edgorman/wedding/services/backend/internal/api"
	"github.com/edgorman/wedding/services/backend/internal/entity"
	"github.com/edgorman/wedding/services/backend/internal/repository"
)

func post(mailer repository.Mailer, body string) *httptest.ResponseRecorder {
	rec := httptest.NewRecorder()
	handler := New(Config{Logger: slog.New(slog.DiscardHandler)}, nil, mailer).Handler()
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
		"email failure": {body: `{"name":"Ann","attending":"yes"}`, err: errors.New("down"), want: http.StatusInternalServerError},
	} {
		if got := post(&fakeMailer{err: c.err}, c.body).Code; got != c.want {
			t.Errorf("%s: status %d, want %d", name, got, c.want)
		}
	}
}

func TestCreateRsvp_ClosedWithoutMail(t *testing.T) {
	if got := post(nil, `{"name":"Ann","attending":"yes"}`).Code; got != http.StatusServiceUnavailable {
		t.Errorf("status %d, want %d", got, http.StatusServiceUnavailable)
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
