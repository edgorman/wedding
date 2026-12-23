package repository

import (
	"context"

	"github.com/edgorman/wedding/services/backend/internal/entity"
)

type RsvpRepository interface {
	Create(ctx context.Context, x entity.Rsvp) error
}
