package entity

import (
	"strings"
	"time"
	"unicode/utf8"
)

const RsvpNameMaxLength = 100

// Rsvp is one guest's answer.
type Rsvp struct {
	Name      string
	Attending bool
	CreatedAt time.Time
}

// NewRsvp validates what a guest typed; answer is "yes" or "no".
func NewRsvp(name, answer string) (Rsvp, error) {
	name = strings.TrimSpace(name)
	if name == "" {
		return Rsvp{}, ValidationError{Field: "name", Message: "is required"}
	}
	if utf8.RuneCountInString(name) > RsvpNameMaxLength {
		return Rsvp{}, ValidationError{Field: "name", Message: lengthMessage(RsvpNameMaxLength)}
	}
	if answer != "yes" && answer != "no" {
		return Rsvp{}, ValidationError{Field: "attending", Message: `must be "yes" or "no"`}
	}
	return Rsvp{Name: name, Attending: answer == "yes"}, nil
}
