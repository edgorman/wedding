package firestore

import (
	"context"
	"errors"
	"fmt"
	"os"
	"testing"
	"time"

	fs "cloud.google.com/go/firestore"

	"github.com/edgorman/wedding/services/backend/internal/entity"
	"github.com/edgorman/wedding/services/backend/internal/repository"
)

func TestEmulatorGift(t *testing.T) {
	if os.Getenv("FIRESTORE_EMULATOR_HOST") == "" {
		t.Skip("FIRESTORE_EMULATOR_HOST is unset; see AGENTS.md to run these")
	}
	ctx := context.Background()
	client, err := fs.NewClient(ctx, fmt.Sprintf("test-%d", time.Now().UnixNano()))
	if err != nil {
		t.Fatalf("firestore client: %v", err)
	}
	t.Cleanup(func() { client.Close() })

	gifts := NewGiftRepository(client)
	want := entity.GiftClaim{ID: "tree", Gift: "tree", Name: "Ann", Email: "ann@example.com", Token: "t"}
	if err := gifts.Create(ctx, want); err != nil {
		t.Fatalf("Create: %v", err)
	}
	if err := gifts.Create(ctx, want); !errors.Is(err, repository.ErrExists) {
		t.Errorf("second Create = %v, want ErrExists", err)
	}
	if got, err := gifts.Get(ctx, "tree"); err != nil || got.Email != want.Email || got.Token != "t" {
		t.Errorf("Get = %+v, %v", got, err)
	}
	if all, err := gifts.List(ctx); err != nil || len(all) != 1 {
		t.Errorf("List = %+v, %v", all, err)
	}
	if err := gifts.Delete(ctx, "tree"); err != nil {
		t.Fatalf("Delete: %v", err)
	}
	if _, err := gifts.Get(ctx, "tree"); !errors.Is(err, repository.ErrNotFound) {
		t.Errorf("Get after Delete = %v, want ErrNotFound", err)
	}
}
