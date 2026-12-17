package safehttp

import (
	"context"
	"errors"
	"fmt"
	"net"
	"net/http"
	"slices"
	"time"
)

// ErrBlockedAddress は内部ネットワーク宛のリクエストを拒否したことを表します
var ErrBlockedAddress = errors.New("内部ネットワーク宛の URL には接続できません")

// 標準ライブラリの判定にない、公開インターネットではない範囲
var blockedNetworks = func() []*net.IPNet {
	var networks []*net.IPNet
	for _, cidr := range []string{
		"0.0.0.0/8",     // このネットワーク
		"100.64.0.0/10", // CGNAT
		"192.0.0.0/24",  // IETF プロトコル割り当て
		"198.18.0.0/15", // ベンチマーク用
		"240.0.0.0/4",   // 予約済み
		"64:ff9b::/96",  // NAT64。IPv4 の内部アドレスへ変換される
	} {
		_, network, _ := net.ParseCIDR(cidr)
		networks = append(networks, network)
	}
	return networks
}()

// isBlockedIP はループバック・プライベート・リンクローカル（クラウドのメタデータ含む）・CGNAT などを弾きます
func isBlockedIP(ip net.IP) bool {
	return ip.IsLoopback() || ip.IsPrivate() || ip.IsLinkLocalUnicast() ||
		ip.IsLinkLocalMulticast() || ip.IsUnspecified() || ip.IsMulticast() ||
		slices.ContainsFunc(blockedNetworks, func(n *net.IPNet) bool { return n.Contains(ip) })
}

// NewClient は内部ネットワーク宛の接続を拒否する HTTP クライアントを作ります
func NewClient(timeout time.Duration, maxRedirects int) *http.Client {
	dialer := &net.Dialer{Timeout: 5 * time.Second}
	return &http.Client{
		Timeout: timeout,
		CheckRedirect: func(req *http.Request, via []*http.Request) error {
			if len(via) >= maxRedirects {
				return fmt.Errorf("リダイレクトが多すぎます")
			}
			if req.URL.Scheme != "http" && req.URL.Scheme != "https" {
				return fmt.Errorf("unsupported URL scheme: %s", req.URL.Scheme)
			}
			return nil
		},
		// 名前解決後のアドレスを検証し、DNS リバインディングによる迂回も防ぐ
		Transport: &http.Transport{
			DialContext: func(ctx context.Context, network, addr string) (net.Conn, error) {
				host, port, err := net.SplitHostPort(addr)
				if err != nil {
					return nil, err
				}
				ips, err := net.DefaultResolver.LookupIP(ctx, "ip", host)
				if err != nil {
					return nil, err
				}
				for _, ip := range ips {
					if isBlockedIP(ip) {
						return nil, ErrBlockedAddress
					}
				}
				return dialer.DialContext(ctx, network, net.JoinHostPort(ips[0].String(), port))
			},
		},
	}
}
