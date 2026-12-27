package service

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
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
	var rec *httptest.ResponseRecorder
	var gifts *fakeGiftRepository
	var mailer *fakeMailer
	sc.Before(func(ctx context.Context, _ *godog.Scenario) (context.Context, error) {
		gifts, mailer = &fakeGiftRepository{stored: map[string]entity.GiftClaim{}}, &fakeMailer{}
		return ctx, nil
	})

	sc.Step(`^a guest answers "([^"]*)" as "([^"]*)"$`, func(answer, name string) error {
		body, err := json.Marshal(map[string]string{"name": name, "attending": answer})
		if err != nil {
			return err
		}
		rec = post(mailer, string(body))
		return nil
	})
	sc.Step(`^a guest answers "([^"]*)" as "([^"]*)" needing "([^"]*)"$`, func(answer, name, dietary string) error {
		body, err := json.Marshal(map[string]string{"name": name, "attending": answer, "dietary": dietary})
		if err != nil {
			return err
		}
		rec = post(mailer, string(body))
		return nil
	})
	sc.Step(`^the couple are told "([^"]*)" needs "([^"]*)"$`, func(name, dietary string) error {
		if len(mailer.rsvps) != 1 || mailer.rsvps[0].Name != name || mailer.rsvps[0].Dietary != dietary {
			return fmt.Errorf("mailed %+v, want %s needing %q", mailer.rsvps, name, dietary)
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
	sc.Step(`^the couple are told "([^"]*)" is (coming|not coming)$`, func(name, answer string) error {
		want := entity.Rsvp{Name: name, Attending: answer == "coming"}
		if len(mailer.rsvps) != 1 || mailer.rsvps[0] != want {
			return fmt.Errorf("mailed %+v, want %+v", mailer.rsvps, want)
		}
		return nil
	})
	sc.Step(`^no RSVP is sent$`, func() error {
		if len(mailer.rsvps) != 0 {
			return fmt.Errorf("mailed %+v", mailer.rsvps)
		}
		return nil
	})

	claim := func(name, gift string, amount int) {
		body := fmt.Sprintf(`{"name":%q,"email":"guest@example.com","amount":%d}`, name, amount)
		if amount == 0 {
			body = fmt.Sprintf(`{"name":%q,"email":"guest@example.com"}`, name)
		}
		rec = call(giftService(gifts, mailer), http.MethodPost, "/gifts/"+gift+"/claims", body)
	}
	paid := func(name, gift string, amount int) error {
		claim(name, gift, amount)
		if rec.Code != http.StatusNoContent {
			return fmt.Errorf("got %d %s", rec.Code, rec.Body)
		}
		return nil
	}
	sc.Step(`^"([^"]*)" has paid for the "([^"]*)"$`, func(name, gift string) error { return paid(name, gift, 0) })
	sc.Step(`^"([^"]*)" has paid £(\d+) to the honeymoon fund$`, func(name string, amount int) error {
		return paid(name, entity.HoneymoonFund, amount)
	})
	sc.Step(`^"([^"]*)" says they have paid for the "([^"]*)"$`, func(name, gift string) { claim(name, gift, 0) })
	sc.Step(`^"([^"]*)" says they have paid £(\d+) to the honeymoon fund$`, func(name string, amount int) {
		claim(name, entity.HoneymoonFund, amount)
	})
	sc.Step(`^email is failing$`, func() { mailer.err = errors.New("smtp down") })
	sc.Step(`^the reserved gifts are "([^"]*)"$`, func(want string) error {
		var body api.GiftListResponse
		res := call(giftService(gifts, mailer), http.MethodGet, "/gifts", "")
		if err := json.Unmarshal(res.Body.Bytes(), &body); err != nil {
			return err
		}
		if got := strings.Join(body.Reserved, ","); got != want {
			return fmt.Errorf("reserved %q, want %q", got, want)
		}
		return nil
	})
	sc.Step(`^the couple are emailed about "([^"]*)"$`, func(name string) error {
		if len(mailer.claims) != 1 || mailer.claims[0].Name != name {
			return fmt.Errorf("mailed %+v", mailer.claims)
		}
		return nil
	})
	sc.Step(`^"([^"]*)" is emailed a receipt$`, func(name string) error {
		if len(mailer.receipts) != 1 || mailer.receipts[0].Name != name || mailer.receipts[0].Email != "guest@example.com" {
			return fmt.Errorf("receipts %+v", mailer.receipts)
		}
		return nil
	})
	sc.Step(`^no receipt is sent$`, func() error {
		if len(mailer.receipts) != 0 {
			return fmt.Errorf("receipts %+v", mailer.receipts)
		}
		return nil
	})
	sc.Step(`^receipts are failing$`, func() { mailer.receiptErr = errors.New("bad address") })
	follow := func(method string) error {
		if len(mailer.links) == 0 {
			return errors.New("no email was sent")
		}
		// The Worker strips /api before the request reaches the backend.
		target := strings.TrimPrefix(mailer.links[0], "https://example.com/api")
		if got := call(giftService(gifts, mailer), method, target, "").Code; got != http.StatusOK {
			return fmt.Errorf("got %d", got)
		}
		return nil
	}
	sc.Step(`^the link in the email is opened$`, func() error { return follow(http.MethodGet) })
	sc.Step(`^the release is confirmed$`, func() error { return follow(http.MethodPost) })
}
