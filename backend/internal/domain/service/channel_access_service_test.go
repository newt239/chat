package service

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/newt239/chat/internal/domain/entity"
	domerr "github.com/newt239/chat/internal/domain/errors"
	domainrepository "github.com/newt239/chat/internal/domain/repository"
)

type accessMessageRepo struct {
	domainrepository.MessageRepository
	msg *entity.Message
}

func (r accessMessageRepo) FindByID(context.Context, string) (*entity.Message, error) {
	return r.msg, nil
}

type accessChannelRepo struct {
	domainrepository.ChannelRepository
}

func (accessChannelRepo) FindByID(_ context.Context, id string) (*entity.Channel, error) {
	return &entity.Channel{ID: id, WorkspaceID: "ws", Type: entity.ChannelTypePublic}, nil
}

type accessWorkspaceRepo struct {
	domainrepository.WorkspaceRepository
}

func (accessWorkspaceRepo) FindMember(_ context.Context, workspaceID, userID string) (*entity.WorkspaceMember, error) {
	return &entity.WorkspaceMember{WorkspaceID: workspaceID, UserID: userID}, nil
}

func TestEnsureMessageAccessHidesDeletedMessages(t *testing.T) {
	deletedAt := time.Now()
	svc := NewChannelAccessService(accessMessageRepo{msg: &entity.Message{ID: "m1", ChannelID: "c1", DeletedAt: &deletedAt}}, accessChannelRepo{}, nil, accessWorkspaceRepo{})

	if _, _, err := svc.EnsureMessageAccess(context.Background(), "m1", "u1"); !errors.Is(err, domerr.ErrMessageNotFound) {
		t.Errorf("削除済みメッセージは見つからないはず: %v", err)
	}
	if msg, _, err := svc.EnsureMessageAccessIncludingDeleted(context.Background(), "m1", "u1"); err != nil || msg.DeletedAt == nil {
		t.Errorf("削除済みメッセージも返すはず: %v", err)
	}
}
