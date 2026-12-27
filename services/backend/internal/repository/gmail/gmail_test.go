package gmail

import (
	"context"
	"net/smtp"
	"strings"
	"testing"

	"github.com/edgorman/wedding/services/backend/internal/entity"
)

func TestNew(t *testing.T) {
	for secret, wantErr := range map[string]bool{"": false, "{}": false, "nope": true, `{"address":"a@example.com"}`: true} {
		m, err := New(secret)
		if m != nil || (err != nil) != wantErr {
			t.Errorf("New(%q) = %v, %v", secret, m, err)
		}
	}
}

func TestSendGiftClaim(t *testing.T) {
	m, err := New(`{"address":"w@example.com","password":"p","to":["a@example.com","b@example.com"]}`)
	if err != nil {
		t.Fatal(err)
	}
	var sent string
	m.send = func(_ string, _ smtp.Auth, _ string, to []string, msg []byte) error {
		sent = string(msg)
		if len(to) != 2 {
			t.Errorf("to = %v", to)
		}
		return nil
	}
	claim := entity.GiftClaim{Gift: entity.HoneymoonFund, Name: "Ann", Email: "ann@example.com", Amount: 60, Message: "Have fun!\nLove, Ann"}
	if err := m.SendGiftClaim(context.Background(), claim, "https://example.com/reset"); err != nil {
		t.Fatal(err)
	}
	for _, want := range []string{"Ann (ann@example.com)", "£60 to the honeymoon fund", "Have fun!\r\nLove, Ann", "https://example.com/reset"} {
		if !strings.Contains(sent, want) {
			t.Errorf("message lacks %q:\n%s", want, sent)
		}
	}
}

func TestSendGiftReceipt(t *testing.T) {
	m, err := New(`{"address":"w@example.com","password":"p","to":["a@example.com"]}`)
	if err != nil {
		t.Fatal(err)
	}
	var sent string
	m.send = func(_ string, _ smtp.Auth, _ string, to []string, msg []byte) error {
		sent = string(msg)
		if len(to) != 1 || to[0] != "ann@example.com" {
			t.Errorf("to = %v", to)
		}
		return nil
	}
	claim := entity.GiftClaim{Gift: entity.HoneymoonFund, Name: "Ann", Email: "ann@example.com", Amount: 60, Message: "Have fun!"}
	if err := m.SendGiftReceipt(context.Background(), claim); err != nil {
		t.Fatal(err)
	}
	for _, want := range []string{"To: ann@example.com\r\n", "£60 to the honeymoon fund"} {
		if !strings.Contains(sent, want) {
			t.Errorf("message lacks %q:\n%s", want, sent)
		}
	}
	for _, not := range []string{"Ann,", "Have fun!", "a@example.com\r\n"} {
		if strings.Contains(sent, not) {
			t.Errorf("message holds %q:\n%s", not, sent)
		}
	}
}

func TestSendRsvp(t *testing.T) {
	m, err := New(`{"address":"w@example.com","password":"p","to":["a@example.com"]}`)
	if err != nil {
		t.Fatal(err)
	}
	var sent string
	m.send = func(_ string, _ smtp.Auth, _ string, _ []string, msg []byte) error {
		sent = string(msg)
		return nil
	}
	if err := m.SendRsvp(context.Background(), entity.Rsvp{Name: "Ann", Attending: true, Dietary: "No nuts"}); err != nil {
		t.Fatal(err)
	}
	for _, want := range []string{"Subject: RSVP: Ann is coming\r\n", "Ann is coming.", "Food:\r\nNo nuts"} {
		if !strings.Contains(sent, want) {
			t.Errorf("message lacks %q:\n%s", want, sent)
		}
	}
}
