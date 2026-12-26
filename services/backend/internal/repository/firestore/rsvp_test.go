package firestore

import (
	"context"
	"fmt"
	"os"
	"testing"
	"time"

	fs "cloud.google.com/go/firestore"

	"github.com/edgorman/wedding/services/backend/internal/entity"
)

func TestEmulatorRsvp_Create(t *testing.T) {
	if os.Getenv("FIRESTORE_EMULATOR_HOST") == "" {
		t.Skip("FIRESTORE_EMULATOR_HOST is unset; see AGENTS.md to run these")
	}
	ctx := context.Background()
	client, err := fs.NewClient(ctx, fmt.Sprintf("test-%d", time.Now().UnixNano()))
	if err != nil {
		t.Fatalf("firestore client: %v", err)
	}
	t.Cleanup(func() { client.Close() })

	rsvps := NewRsvpRepository(client)
	if err := rsvps.Create(ctx, entity.Rsvp{Name: "Ann", Attending: true, Dietary: "No nuts"}); err != nil {
		t.Fatalf("Create: %v", err)
	}
	docs, err := rsvps.collection.Documents(ctx).GetAll()
	if err != nil || len(docs) != 1 {
		t.Fatalf("stored %d documents, %v; want 1", len(docs), err)
	}
	var got rsvpDocument
	if err := docs[0].DataTo(&got); err != nil || got.Name != "Ann" || !got.Attending || got.Dietary != "No nuts" || got.CreatedAt.IsZero() {
		t.Errorf("stored = %+v, %v", got, err)
	}
}
