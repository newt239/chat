package redis

import (
	"context"
	"log/slog"
	"strconv"
	"strings"
	"time"

	goredis "github.com/redis/go-redis/v9"

	domainrepository "github.com/newt239/chat/internal/domain/repository"
	authuc "github.com/newt239/chat/internal/usecase/auth"
)

// RevokingSessionRepository はセッションの失効を Redis にも記録し、アクセストークンの有効期間内でも失効を反映できるようにします
type RevokingSessionRepository struct {
	domainrepository.SessionRepository
	client *goredis.Client
}

func NewRevokingSessionRepository(inner domainrepository.SessionRepository, client *goredis.Client) *RevokingSessionRepository {
	return &RevokingSessionRepository{SessionRepository: inner, client: client}
}

func (r *RevokingSessionRepository) Revoke(ctx context.Context, id string) error {
	if err := r.SessionRepository.Revoke(ctx, id); err != nil {
		return err
	}
	r.mark(ctx, "chat:revoked:session:"+id, "1")
	return nil
}

// RevokeAllByUserID は失効した時刻を残し、それより前に発行したトークンを拒否できるようにします
func (r *RevokingSessionRepository) RevokeAllByUserID(ctx context.Context, userID string) error {
	if err := r.SessionRepository.RevokeAllByUserID(ctx, userID); err != nil {
		return err
	}
	r.mark(ctx, "chat:revoked:user:"+userID, strconv.FormatInt(time.Now().Unix(), 10))
	return nil
}

// RevokeOthersByUserID は失効時刻に残すセッション ID を添え、そのセッションのトークンだけ受け付けられるようにします
func (r *RevokingSessionRepository) RevokeOthersByUserID(ctx context.Context, userID, keepSessionID string) error {
	if err := r.SessionRepository.RevokeOthersByUserID(ctx, userID, keepSessionID); err != nil {
		return err
	}
	r.mark(ctx, "chat:revoked:user:"+userID, strconv.FormatInt(time.Now().Unix(), 10)+":"+keepSessionID)
	return nil
}

func (r *RevokingSessionRepository) mark(ctx context.Context, key, value string) {
	if err := r.client.Set(ctx, key, value, authuc.AccessTokenTTL).Err(); err != nil {
		slog.WarnContext(ctx, "セッションの失効を Redis に記録できません", "error", err)
	}
}

// IsRevoked は Redis に届かないときは失効していないものとして扱います
func (r *RevokingSessionRepository) IsRevoked(ctx context.Context, claims authuc.TokenClaims) bool {
	values, err := r.client.MGet(ctx, "chat:revoked:session:"+claims.SessionID, "chat:revoked:user:"+claims.UserID).Result()
	if err != nil || len(values) != 2 {
		slog.WarnContext(ctx, "セッションの失効を Redis で確認できないため受け付けます", "error", err)
		return false
	}
	if values[0] != nil {
		return true
	}
	text, ok := values[1].(string)
	if !ok {
		return false
	}
	timestamp, keepSessionID, _ := strings.Cut(text, ":")
	revokedAt, err := strconv.ParseInt(timestamp, 10, 64)
	return err == nil && claims.SessionID != keepSessionID && claims.IssuedAt.Unix() < revokedAt
}
