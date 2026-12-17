package rpc

import (
	"context"

	"github.com/newt239/chat/internal/domain/service"
	chatv1 "github.com/newt239/chat/internal/gen/chat/v1"
	"github.com/newt239/chat/internal/interfaces/presenter"
)

type LinkServer struct {
	OGP service.OGPService
}

func (s *LinkServer) FetchOgp(ctx context.Context, req *chatv1.FetchOgpRequest) (*chatv1.FetchOgpResponse, error) {
	out, err := s.OGP.FetchOGP(ctx, req.Url)
	if err != nil {
		return nil, err
	}
	return &chatv1.FetchOgpResponse{Ogp: presenter.OGPData(*out)}, nil
}
