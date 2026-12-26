package service

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http/httptest"
	"testing"

	"github.com/cucumber/godog"

	"github.com/edgorman/wedding/services/backend/internal/api"
	"github.com/edgorman/wedding/services/backend/internal/entity"
)

func TestFeatures(t *testing.T) {
	// Run reports a feature file it can't find or parse only in its status, not to t.
	status := godog.TestSuite{
		ScenarioInitializer: defineSteps,
		Options:             &godog.Options{Format: "progress", Strict: true, TestingT: t, Paths: []string{"../../features"}},
	}.Run()
	if status != 0 {
		t.Fatalf("godog exited with status %d", status)
	}
}

func defineSteps(sc *godog.ScenarioContext) {
	var rsvps *fakeRsvpRepository
	var rec *httptest.ResponseRecorder
	sc.Before(func(ctx context.Context, _ *godog.Scenario) (context.Context, error) {
		rsvps = &fakeRsvpRepository{}
		return ctx, nil
	})

	sc.Step(`^a guest answers "([^"]*)" as "([^"]*)"$`, func(answer, name string) error {
		body, err := json.Marshal(map[string]string{"name": name, "attending": answer})
		if err != nil {
			return err
		}
		rec = post(rsvps, string(body))
		return nil
	})
	sc.Step(`^a guest answers "([^"]*)" as "([^"]*)" needing "([^"]*)"$`, func(answer, name, dietary string) error {
		body, err := json.Marshal(map[string]string{"name": name, "attending": answer, "dietary": dietary})
		if err != nil {
			return err
		}
		rec = post(rsvps, string(body))
		return nil
	})
	sc.Step(`^"([^"]*)" is recorded as needing "([^"]*)"$`, func(name, dietary string) error {
		if len(rsvps.stored) != 1 || rsvps.stored[0].Name != name || rsvps.stored[0].Dietary != dietary {
			return fmt.Errorf("stored %+v, want %s needing %q", rsvps.stored, name, dietary)
		}
		return nil
	})
	sc.Step(`^the response is (\d+)$`, func(want int) error {
		if rec.Code != want {
			return fmt.Errorf("got %d %s, want %d", rec.Code, rec.Body, want)
		}
		return nil
	})
	sc.Step(`^the response is (\d+) "(.*)"$`, func(want int, message string) error {
		var body api.ErrorResponse
		if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
			return err
		}
		if rec.Code != want || body.Error != message {
			return fmt.Errorf("got %d %q, want %d %q", rec.Code, body.Error, want, message)
		}
		return nil
	})
	sc.Step(`^"([^"]*)" is recorded as (coming|not coming)$`, func(name, answer string) error {
		want := entity.Rsvp{Name: name, Attending: answer == "coming"}
		if len(rsvps.stored) != 1 || rsvps.stored[0] != want {
			return fmt.Errorf("stored %+v, want %+v", rsvps.stored, want)
		}
		return nil
	})
	sc.Step(`^nothing is recorded$`, func() error {
		if len(rsvps.stored) != 0 {
			return fmt.Errorf("stored %+v", rsvps.stored)
		}
		return nil
	})
}
