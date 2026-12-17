package redis

import (
	"context"
	"testing"
	"time"

	domainrepository "github.com/newt239/chat/internal/domain/repository"
	authuc "github.com/newt239/chat/internal/usecase/auth"
)

type noopSessionRepo struct {
	domainrepository.SessionRepository
}

func (noopSessionRepo) Revoke(context.Context, string) error            { return nil }
func (noopSessionRepo) RevokeAllByUserID(context.Context, string) error { return nil }
func (noopSessionRepo) RevokeOthersByUserID(context.Context, string, string) error {
	return nil
}

func TestRevokingSessionRepository(t *testing.T) {
	ctx := t.Context()
	repo := NewRevokingSessionRepository(noopSessionRepo{}, newTestClient(t))
	old := authuc.TokenClaims{UserID: "u1", SessionID: "s1", IssuedAt: time.Now().Add(-time.Minute)}

	if repo.IsRevoked(ctx, old) {
		t.Fatal("失効していないセッションは拒否しないはず")
	}
	if err := repo.Revoke(ctx, "s1"); err != nil {
		t.Fatal(err)
	}
	if !repo.IsRevoked(ctx, old) || repo.IsRevoked(ctx, authuc.TokenClaims{UserID: "u1", SessionID: "s2", IssuedAt: old.IssuedAt}) {
		t.Fatal("失効したセッションのトークンだけ拒否するはず")
	}

	if err := repo.RevokeAllByUserID(ctx, "u2"); err != nil {
		t.Fatal(err)
	}
	if !repo.IsRevoked(ctx, authuc.TokenClaims{UserID: "u2", SessionID: "s3", IssuedAt: old.IssuedAt}) {
		t.Fatal("全セッションの失効より前に発行したトークンは拒否するはず")
	}
	if repo.IsRevoked(ctx, authuc.TokenClaims{UserID: "u2", SessionID: "s4", IssuedAt: time.Now().Add(time.Minute)}) {
		t.Fatal("失効後に発行したトークンは受け付けるはず")
	}

	if err := repo.RevokeOthersByUserID(ctx, "u3", "keep"); err != nil {
		t.Fatal(err)
	}
	if repo.IsRevoked(ctx, authuc.TokenClaims{UserID: "u3", SessionID: "keep", IssuedAt: old.IssuedAt}) {
		t.Fatal("残したセッションのトークンは受け付けるはず")
	}
	if !repo.IsRevoked(ctx, authuc.TokenClaims{UserID: "u3", SessionID: "other", IssuedAt: old.IssuedAt}) {
		t.Fatal("他のセッションのトークンは拒否するはず")
	}
}
