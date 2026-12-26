// Package gmail sends mail from the wedding's Gmail account with an app password.
package gmail

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"mime"
	"net/smtp"
	"strings"

	"github.com/edgorman/wedding/services/backend/internal/entity"
	"github.com/edgorman/wedding/services/backend/internal/repository"
)

// Config is the JSON held in the gift-mail secret (docs/getting-started.md).
type Config struct {
	Address  string   `json:"address"`
	Password string   `json:"password"`
	To       []string `json:"to"`
}

var _ repository.Mailer = (*Mailer)(nil)

type Mailer struct {
	config Config
	send   func(addr string, a smtp.Auth, from string, to []string, msg []byte) error
}

// New answers nil, nil while the secret is still empty, which keeps the gift list closed.
func New(secret string) (*Mailer, error) {
	var config Config
	if secret == "" {
		return nil, nil
	}
	if err := json.Unmarshal([]byte(secret), &config); err != nil {
		// The parse error can quote the secret, so it is not passed on.
		return nil, errors.New("the gift mail secret is not valid JSON")
	}
	if config.Address == "" && config.Password == "" && len(config.To) == 0 {
		return nil, nil
	}
	if config.Address == "" || config.Password == "" || len(config.To) == 0 {
		return nil, errors.New("the gift mail secret needs address, password and to")
	}
	return &Mailer{config: config, send: smtp.SendMail}, nil
}

// SendGiftClaim ignores ctx: net/smtp takes none, and the server's write timeout bounds the request.
func (m *Mailer) SendGiftClaim(_ context.Context, x entity.GiftClaim, resetURL string) error {
	gift := entity.Gifts[x.Gift]
	if x.Amount > 0 {
		gift = fmt.Sprintf("£%d to the honeymoon fund", x.Amount)
	}
	note := ""
	if x.Message != "" {
		// SMTP wants CRLF line ends.
		note = "\r\nTheir message:\r\n" + strings.ReplaceAll(strings.ReplaceAll(x.Message, "\r\n", "\n"), "\n", "\r\n") + "\r\n"
	}
	message := strings.Join([]string{
		"From: " + m.config.Address,
		"To: " + strings.Join(m.config.To, ", "),
		"Subject: " + mime.QEncoding.Encode("utf-8", "Gift to check: "+gift),
		"MIME-Version: 1.0",
		"Content-Type: text/plain; charset=utf-8",
		"",
		fmt.Sprintf("%s (%s) says they have paid for: %s", x.Name, x.Email, gift) + "\r\n" + note,
		"If this looks wrong, open this link to release it:",
		resetURL,
		"",
	}, "\r\n")
	auth := smtp.PlainAuth("", m.config.Address, m.config.Password, "smtp.gmail.com")
	return m.send("smtp.gmail.com:587", auth, m.config.Address, m.config.To, []byte(message))
}
