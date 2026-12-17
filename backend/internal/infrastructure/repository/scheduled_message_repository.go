package repository

import (
	"context"
	"time"

	"github.com/newt239/chat/ent"
	"github.com/newt239/chat/ent/channel"
	"github.com/newt239/chat/ent/scheduledmessage"
	"github.com/newt239/chat/internal/domain/entity"
	domerr "github.com/newt239/chat/internal/domain/errors"
	domainrepository "github.com/newt239/chat/internal/domain/repository"
	"github.com/newt239/chat/internal/infrastructure/transaction"
	"github.com/newt239/chat/internal/slicex"
)

// 期限の来た予約を他のワーカーがロック中のものを飛ばして取り出し、同じ文で送信中にする
const claimDueSQL = `
	UPDATE scheduled_message SET status = 'sending', updated_at = $1
	WHERE id IN (
		SELECT id FROM scheduled_message
		WHERE status = 'scheduled' AND scheduled_at <= $1
		ORDER BY scheduled_at
		LIMIT $2
		FOR UPDATE SKIP LOCKED
	)
	RETURNING id`

// 送信中のまま残った予約を失敗にする ($1: 現在時刻, $2: これより前から送信中なら止まったとみなす時刻)
const failStaleSendingSQL = `
	UPDATE scheduled_message SET status = 'failed', failure_reason = '送信が中断されました', updated_at = $1
	WHERE status = 'sending' AND updated_at < $2`

type scheduledMessageRepository struct {
	client *ent.Client
}

func NewScheduledMessageRepository(client *ent.Client) domainrepository.ScheduledMessageRepository {
	return &scheduledMessageRepository{client: client}
}

func (r *scheduledMessageRepository) Create(ctx context.Context, m *entity.ScheduledMessage) error {
	userID, err := parseUUID(m.UserID, "user ID")
	if err != nil {
		return err
	}
	channelID, err := parseUUID(m.ChannelID, "channel ID")
	if err != nil {
		return err
	}
	builder := transaction.ResolveClient(ctx, r.client).ScheduledMessage.Create().
		SetUserID(userID).
		SetChannelID(channelID).
		SetNillableParentID(parseUUIDPtr(m.ParentID)).
		SetBody(m.Body).
		SetAttachmentIds(m.AttachmentIDs).
		SetScheduledAt(m.ScheduledAt)
	if loc := m.Location; loc != nil {
		builder.
			SetLocationLatitude(loc.Latitude).
			SetLocationLongitude(loc.Longitude).
			SetNillableLocationAccuracy(loc.AccuracyMeters).
			SetNillableLocationLabel(loc.Label)
	}
	saved, err := builder.Save(ctx)
	if err != nil {
		return err
	}
	*m = *scheduledMessageToEntity(saved)
	return nil
}

func (r *scheduledMessageRepository) FindByID(ctx context.Context, id string) (*entity.ScheduledMessage, error) {
	sid, err := parseUUID(id, "scheduled message ID")
	if err != nil {
		return nil, err
	}
	m, err := orNil(transaction.ResolveClient(ctx, r.client).ScheduledMessage.Get(ctx, sid))
	if m == nil {
		return nil, err
	}
	return scheduledMessageToEntity(m), nil
}

func (r *scheduledMessageRepository) FindByWorkspace(ctx context.Context, userID string, workspaceID string) ([]*entity.ScheduledMessage, error) {
	uid, err := parseUUID(userID, "user ID")
	if err != nil {
		return nil, err
	}
	messages, err := transaction.ResolveClient(ctx, r.client).ScheduledMessage.Query().
		Where(scheduledmessage.UserID(uid), scheduledmessage.HasChannelWith(channel.WorkspaceID(workspaceID))).
		Order(ent.Asc(scheduledmessage.FieldScheduledAt)).
		All(ctx)
	if err != nil {
		return nil, err
	}
	return slicex.Map(messages, scheduledMessageToEntity), nil
}

func (r *scheduledMessageRepository) Reschedule(ctx context.Context, id string, body string, scheduledAt time.Time) error {
	sid, err := parseUUID(id, "scheduled message ID")
	if err != nil {
		return err
	}
	updated, err := transaction.ResolveClient(ctx, r.client).ScheduledMessage.Update().
		Where(scheduledmessage.ID(sid), scheduledmessage.StatusIn(scheduledmessage.StatusScheduled, scheduledmessage.StatusFailed)).
		SetBody(body).
		SetScheduledAt(scheduledAt).
		SetStatus(scheduledmessage.StatusScheduled).
		ClearFailureReason().
		Save(ctx)
	if err == nil && updated == 0 {
		return domerr.ErrScheduledNotEditable
	}
	return err
}

func (r *scheduledMessageRepository) Delete(ctx context.Context, id string) error {
	sid, err := parseUUID(id, "scheduled message ID")
	if err != nil {
		return err
	}
	return transaction.ResolveClient(ctx, r.client).ScheduledMessage.DeleteOneID(sid).Exec(ctx)
}

func (r *scheduledMessageRepository) ClaimDue(ctx context.Context, now, staleBefore time.Time, limit int) ([]*entity.ScheduledMessage, error) {
	client := transaction.ResolveClient(ctx, r.client)
	if _, err := client.ExecContext(ctx, failStaleSendingSQL, now, staleBefore); err != nil {
		return nil, err
	}
	ids, err := queryUUIDs(ctx, r.client, claimDueSQL, now, limit)
	if err != nil {
		return nil, err
	}
	messages, err := client.ScheduledMessage.Query().
		Where(scheduledmessage.IDIn(ids...)).
		Order(ent.Asc(scheduledmessage.FieldScheduledAt)).
		All(ctx)
	if err != nil {
		return nil, err
	}
	return slicex.Map(messages, scheduledMessageToEntity), nil
}

func (r *scheduledMessageRepository) Claim(ctx context.Context, id string) (*entity.ScheduledMessage, error) {
	sid, err := parseUUID(id, "scheduled message ID")
	if err != nil {
		return nil, err
	}
	claimed, err := transaction.ResolveClient(ctx, r.client).ScheduledMessage.Update().
		Where(
			scheduledmessage.ID(sid),
			scheduledmessage.StatusIn(scheduledmessage.StatusScheduled, scheduledmessage.StatusFailed),
		).
		SetStatus(scheduledmessage.StatusSending).
		ClearFailureReason().
		Save(ctx)
	if err != nil || claimed == 0 {
		return nil, err
	}
	return r.FindByID(ctx, id)
}

func (r *scheduledMessageRepository) MarkSent(ctx context.Context, id string, messageID string) error {
	sid, err := parseUUID(id, "scheduled message ID")
	if err != nil {
		return err
	}
	mid, err := parseUUID(messageID, "message ID")
	if err != nil {
		return err
	}
	return transaction.ResolveClient(ctx, r.client).ScheduledMessage.UpdateOneID(sid).
		SetStatus(scheduledmessage.StatusSent).
		SetSentMessageID(mid).
		Exec(ctx)
}

func (r *scheduledMessageRepository) MarkFailed(ctx context.Context, id string, reason string) error {
	sid, err := parseUUID(id, "scheduled message ID")
	if err != nil {
		return err
	}
	return transaction.ResolveClient(ctx, r.client).ScheduledMessage.UpdateOneID(sid).
		SetStatus(scheduledmessage.StatusFailed).
		SetFailureReason(reason).
		Exec(ctx)
}

func scheduledMessageToEntity(m *ent.ScheduledMessage) *entity.ScheduledMessage {
	attachmentIDs := m.AttachmentIds
	if attachmentIDs == nil {
		attachmentIDs = []string{}
	}
	return &entity.ScheduledMessage{
		ID:            m.ID.String(),
		UserID:        m.UserID.String(),
		ChannelID:     m.ChannelID.String(),
		ParentID:      optionalString(m.ParentID),
		Body:          m.Body,
		AttachmentIDs: attachmentIDs,
		Location:      locationToEntity(m.LocationLatitude, m.LocationLongitude, m.LocationAccuracy, m.LocationLabel),
		ScheduledAt:   m.ScheduledAt,
		Status:        entity.ScheduledMessageStatus(m.Status),
		SentMessageID: optionalString(m.SentMessageID),
		FailureReason: m.FailureReason,
		UpdatedAt:     m.UpdatedAt,
	}
}
