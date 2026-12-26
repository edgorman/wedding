package entity

import (
	"strings"
	"unicode"
	"unicode/utf8"
)

const (
	RsvpNameMaxLength    = 100
	RsvpDietaryMaxLength = 500
)

// Rsvp is one guest's answer.
type Rsvp struct {
	Name      string
	Attending bool
	Dietary   string
}

// NewRsvp validates what a guest typed; answer is "yes" or "no", and dietary may be empty.
func NewRsvp(name, answer, dietary string) (Rsvp, error) {
	name = strings.TrimSpace(name)
	// The name goes into an email subject, so it may not hold a line break.
	if name == "" || strings.ContainsFunc(name, unicode.IsControl) {
		return Rsvp{}, ValidationError{Field: "name", Message: "is required"}
	}
	if utf8.RuneCountInString(name) > RsvpNameMaxLength {
		return Rsvp{}, ValidationError{Field: "name", Message: lengthMessage(RsvpNameMaxLength)}
	}
	if answer != "yes" && answer != "no" {
		return Rsvp{}, ValidationError{Field: "attending", Message: `must be "yes" or "no"`}
	}
	dietary = strings.TrimSpace(dietary)
	if utf8.RuneCountInString(dietary) > RsvpDietaryMaxLength {
		return Rsvp{}, ValidationError{Field: "dietary", Message: lengthMessage(RsvpDietaryMaxLength)}
	}
	return Rsvp{Name: name, Attending: answer == "yes", Dietary: dietary}, nil
}
