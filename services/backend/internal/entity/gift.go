package entity

import (
	"net/mail"
	"strings"
	"time"
	"unicode"
	"unicode/utf8"
)

// HoneymoonFund is the one gift any number of guests can give to.
const HoneymoonFund = "honeymoon"

const (
	GiftEmailMaxLength = 200
	HoneymoonMin       = 10
	HoneymoonMax       = 10000
)

// Gifts names each gift on the list. The frontend's content.ts uses the same ids.
var Gifts = map[string]string{
	HoneymoonFund: "Honeymoon fund",
	"casserole":   "A very good casserole dish",
	"plates":      "Dinner plates",
	"tree":        "A tree for the garden",
	"blanket":     "Picnic blanket",
	"treats":      "Treats for Dolly",
}

// GiftClaim is a guest saying they have paid for a gift.
type GiftClaim struct {
	// ID is the gift's id, so a gift can only be claimed once; honeymoon claims add a random suffix.
	ID     string
	Gift   string
	Name   string
	Email  string
	Amount int
	// Token lets whoever holds the email release the claim.
	Token     string
	CreatedAt time.Time
}

// NewGiftClaim validates what a guest typed. amount counts only for the honeymoon fund, in pounds.
func NewGiftClaim(gift, name, email string, amount int) (GiftClaim, error) {
	name, email = strings.TrimSpace(name), strings.TrimSpace(email)
	// Both end up in an email, so neither may hold a line break.
	if name == "" || strings.ContainsFunc(name, unicode.IsControl) {
		return GiftClaim{}, ValidationError{Field: "name", Message: "is required"}
	}
	if utf8.RuneCountInString(name) > RsvpNameMaxLength {
		return GiftClaim{}, ValidationError{Field: "name", Message: lengthMessage(RsvpNameMaxLength)}
	}
	if address, err := mail.ParseAddress(email); err != nil || address.Address != email || len(email) > GiftEmailMaxLength {
		return GiftClaim{}, ValidationError{Field: "email", Message: "must be an email address"}
	}
	if gift != HoneymoonFund {
		amount = 0
	} else if amount < HoneymoonMin || amount > HoneymoonMax {
		return GiftClaim{}, ValidationError{Field: "amount", Message: "must be between 10 and 10000"}
	}
	return GiftClaim{ID: gift, Gift: gift, Name: name, Email: email, Amount: amount}, nil
}
