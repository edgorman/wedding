package repository

import (
	"context"
	"errors"

	"github.com/edgorman/wedding/services/backend/internal/entity"
)

var (
	ErrExists   = errors.New("already exists")
	ErrNotFound = errors.New("not found")
)

type GiftRepository interface {
	// Create stores a claim, or answers ErrExists if its ID is taken.
	Create(ctx context.Context, x entity.GiftClaim) error
	// Get answers ErrNotFound for an unknown ID.
	Get(ctx context.Context, id string) (entity.GiftClaim, error)
	Delete(ctx context.Context, id string) error
	List(ctx context.Context) ([]entity.GiftClaim, error)
}

// Mailer tells Ed and Katie what guests send: each RSVP, and each gift claim with the link that releases it.
// It also sends the guest a receipt for their claim.
type Mailer interface {
	SendRsvp(ctx context.Context, x entity.Rsvp) error
	SendGiftClaim(ctx context.Context, x entity.GiftClaim, resetURL string) error
	SendGiftReceipt(ctx context.Context, x entity.GiftClaim) error
}
