package firestore

import (
	"context"
	"time"

	fs "cloud.google.com/go/firestore"
	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"

	"github.com/edgorman/wedding/services/backend/internal/entity"
	"github.com/edgorman/wedding/services/backend/internal/repository"
)

type giftDocument struct {
	Gift      string    `firestore:"gift"`
	Name      string    `firestore:"name"`
	Email     string    `firestore:"email"`
	Amount    int       `firestore:"amount"`
	Message   string    `firestore:"message"`
	Token     string    `firestore:"token"`
	CreatedAt time.Time `firestore:"createdAt"`
}

var _ repository.GiftRepository = (*GiftRepository)(nil)

type GiftRepository struct {
	collection *fs.CollectionRef
}

func NewGiftRepository(client *fs.Client) *GiftRepository {
	return &GiftRepository{collection: client.Collection("gifts")}
}

func (r *GiftRepository) Create(ctx context.Context, x entity.GiftClaim) error {
	_, err := r.collection.Doc(x.ID).Create(ctx, giftDocument{
		Gift: x.Gift, Name: x.Name, Email: x.Email, Amount: x.Amount, Message: x.Message, Token: x.Token, CreatedAt: x.CreatedAt,
	})
	if status.Code(err) == codes.AlreadyExists {
		return repository.ErrExists
	}
	return err
}

func (r *GiftRepository) Get(ctx context.Context, id string) (entity.GiftClaim, error) {
	snapshot, err := r.collection.Doc(id).Get(ctx)
	if status.Code(err) == codes.NotFound {
		return entity.GiftClaim{}, repository.ErrNotFound
	}
	if err != nil {
		return entity.GiftClaim{}, err
	}
	return claim(snapshot)
}

func (r *GiftRepository) Delete(ctx context.Context, id string) error {
	_, err := r.collection.Doc(id).Delete(ctx)
	return err
}

func (r *GiftRepository) List(ctx context.Context) ([]entity.GiftClaim, error) {
	snapshots, err := r.collection.Documents(ctx).GetAll()
	if err != nil {
		return nil, err
	}
	claims := make([]entity.GiftClaim, 0, len(snapshots))
	for _, snapshot := range snapshots {
		x, err := claim(snapshot)
		if err != nil {
			return nil, err
		}
		claims = append(claims, x)
	}
	return claims, nil
}

func claim(snapshot *fs.DocumentSnapshot) (entity.GiftClaim, error) {
	var d giftDocument
	if err := snapshot.DataTo(&d); err != nil {
		return entity.GiftClaim{}, err
	}
	return entity.GiftClaim{
		ID: snapshot.Ref.ID, Gift: d.Gift, Name: d.Name, Email: d.Email, Amount: d.Amount, Message: d.Message, Token: d.Token, CreatedAt: d.CreatedAt,
	}, nil
}
