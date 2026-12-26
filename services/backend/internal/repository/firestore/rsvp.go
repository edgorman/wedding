package firestore

import (
	"context"
	"time"

	fs "cloud.google.com/go/firestore"

	"github.com/edgorman/wedding/services/backend/internal/entity"
	"github.com/edgorman/wedding/services/backend/internal/repository"
)

type rsvpDocument struct {
	Name      string    `firestore:"name"`
	Attending bool      `firestore:"attending"`
	Dietary   string    `firestore:"dietary"`
	CreatedAt time.Time `firestore:"createdAt"`
}

var _ repository.RsvpRepository = (*RsvpRepository)(nil)

type RsvpRepository struct {
	collection *fs.CollectionRef
}

func NewRsvpRepository(client *fs.Client) *RsvpRepository {
	return &RsvpRepository{collection: client.Collection("rsvps")}
}

func (r *RsvpRepository) Create(ctx context.Context, x entity.Rsvp) error {
	_, _, err := r.collection.Add(ctx, rsvpDocument{Name: x.Name, Attending: x.Attending, Dietary: x.Dietary, CreatedAt: time.Now().UTC()})
	return err
}
