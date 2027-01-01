package main

import (
	"context"
	"encoding/json"
	"errors"
	"flag"
	"io/fs"
	"log"
	"net/http"
	"os"
	"os/signal"
	"path"
	"path/filepath"
	"slices"
	"strings"
	"syscall"
	"time"
)

type projectVersionMeta struct {
	LatestVersion string   `json:"latestVersion"`
	DefaultSlug   string   `json:"defaultSlug"`
	Versions      []string `json:"versions"`
}

func loadLatestVersions(absRoot string) map[string]projectVersionMeta {
	data, err := os.ReadFile(filepath.Join(absRoot, "latest-versions.json"))
	if err != nil {
		return nil
	}
	var out map[string]projectVersionMeta
	if err := json.Unmarshal(data, &out); err != nil {
		log.Printf("warn: failed to parse latest-versions.json: %v", err)
		return nil
	}
	return out
}

func main() {
	healthcheck := flag.Bool("healthcheck", false, "run HTTP healthcheck against local server and exit")
	addr := flag.String("addr", envOrDefault("APP_ADDR", ":8080"), "listen address")
	root := flag.String("root", envOrDefault("STATIC_ROOT", "/srv/www"), "static files directory")
	flag.Parse()

	if *healthcheck {
		client := &http.Client{Timeout: 2 * time.Second}
		resp, err := client.Get("http://127.0.0.1:8080/health")
		if err != nil {
			os.Exit(1)
		}
		defer resp.Body.Close()
		if resp.StatusCode != http.StatusOK {
			os.Exit(1)
		}
		os.Exit(0)
	}

	absRoot, err := filepath.Abs(*root)
	if err != nil {
		log.Fatalf("resolve static root: %v", err)
	}
	staticFS := os.DirFS(absRoot)
	fileServer := http.FileServer(http.FS(staticFS))
	latestVersions := loadLatestVersions(absRoot)

	mux := http.NewServeMux()
	mux.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		w.Header().Set("Cache-Control", "no-store")
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte(`{"status":"ok","service":"nvclab-docs"}`))
	})

	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet && r.Method != http.MethodHead {
			http.Error(w, "Method Not Allowed", http.StatusMethodNotAllowed)
			return
		}

		setSecurityHeaders(w, r)

		cleanPath := strings.TrimPrefix(path.Clean("/"+r.URL.Path), "/")
		if cleanPath == "" {
			w.Header().Set("Cache-Control", "no-cache")
			http.ServeFile(w, r, filepath.Join(absRoot, "index.html"))
			return
		}

		// Automatic latest-version redirect for /<project> and /<project>/<slug>
		if len(latestVersions) > 0 {
			parts := strings.Split(cleanPath, "/")
			if meta, ok := latestVersions[parts[0]]; ok {
				if len(parts) == 1 {
					target := "/" + parts[0] + "/" + meta.LatestVersion + "/" + meta.DefaultSlug
					http.Redirect(w, r, target, http.StatusFound)
					return
				}
				if !slices.Contains(meta.Versions, parts[1]) {
					rest := strings.Join(parts[1:], "/")
					target := "/" + parts[0] + "/" + meta.LatestVersion + "/" + rest
					http.Redirect(w, r, target, http.StatusFound)
					return
				}
			}
		}

		if info, err := fs.Stat(staticFS, cleanPath); err == nil && !info.IsDir() {
			switch {
			case strings.HasPrefix(cleanPath, "_astro/"):
				w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
			case strings.HasSuffix(cleanPath, ".md"):
				w.Header().Set("Content-Type", "text/markdown; charset=utf-8")
				w.Header().Set("Cache-Control", "public, max-age=300")
			case cleanPath == "llms.txt" || cleanPath == "llms-full.txt":
				w.Header().Set("Content-Type", "text/plain; charset=utf-8")
				w.Header().Set("Cache-Control", "public, max-age=300")
			default:
				w.Header().Set("Cache-Control", "public, max-age=3600")
			}
			fileServer.ServeHTTP(w, r)
			return
		}

		nestedIndex := path.Join(cleanPath, "index.html")
		if info, err := fs.Stat(staticFS, nestedIndex); err == nil && !info.IsDir() {
			w.Header().Set("Cache-Control", "no-cache")
			http.ServeFile(w, r, filepath.Join(absRoot, filepath.FromSlash(nestedIndex)))
			return
		}

		notFoundPage := filepath.Join(absRoot, "404.html")
		if _, err := os.Stat(notFoundPage); err == nil {
			w.Header().Set("Content-Type", "text/html; charset=utf-8")
			w.Header().Set("Cache-Control", "no-cache")
			w.WriteHeader(http.StatusNotFound)
			if data, readErr := os.ReadFile(notFoundPage); readErr == nil {
				_, _ = w.Write(data)
				return
			}
		}
		http.NotFound(w, r)
	})

	srv := &http.Server{
		Addr:              *addr,
		Handler:           mux,
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       10 * time.Second,
		WriteTimeout:      15 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGTERM, syscall.SIGINT)
	defer stop()

	go func() {
		log.Printf("nvclab-docs listening on %s (root=%s)", *addr, absRoot)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatalf("server error: %v", err)
		}
	}()

	<-ctx.Done()
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := srv.Shutdown(shutdownCtx); err != nil {
		log.Printf("graceful shutdown error: %v", err)
	}
}

func setSecurityHeaders(w http.ResponseWriter, r *http.Request) {
	h := w.Header()
	h.Set("X-Content-Type-Options", "nosniff")
	h.Set("X-Frame-Options", "DENY")
	h.Set("Referrer-Policy", "strict-origin-when-cross-origin")
	h.Set("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
	h.Set("Cross-Origin-Opener-Policy", "same-origin")
	isHTTPS := r.TLS != nil || strings.EqualFold(strings.TrimSpace(strings.Split(r.Header.Get("X-Forwarded-Proto"), ",")[0]), "https")
	csp := "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
	if isHTTPS {
		h.Set("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
		csp += "; upgrade-insecure-requests"
	}
	h.Set("Content-Security-Policy", csp)
}

func envOrDefault(key, fallback string) string {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		return v
	}
	return fallback
}
