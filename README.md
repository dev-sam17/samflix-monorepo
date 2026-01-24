# Samflix - Netflix Clone

A full-stack media streaming platform built with modern technologies, featuring automated media scanning, transcoding, and a Netflix-like user experience.

## Tech Stack

### **Frontend**

- **Next.js 15** - React framework with App Router
- **TypeScript** - Type-safe development
- **TailwindCSS** - Utility-first styling
- **Shadcn/UI** - Modern component library
- **Clerk** - Authentication & user management
- **Lucide Icons** - Icon system

### **Backend**

- **Node.js 22** - Runtime environment
- **Express.js** - REST API framework
- **TypeScript** - Type-safe server code
- **Prisma ORM** - Database management
- **MongoDB** - Primary database
- **Redis** - Caching layer

### **Media Processing**

- **FFmpeg** - Video transcoding
- **TMDB API** - Movie/TV metadata
- **Automated Scanner** - File system monitoring
- **HLS Streaming** - Adaptive bitrate streaming

### **DevOps & Infrastructure**

- **Turborepo** - Monorepo build system
- **pnpm** - Fast package manager
- **Docker** - Containerization
- **GitHub Actions** - CI/CD pipeline
- **GitHub Container Registry** - Docker image hosting
- **Tailscale** - Secure networking

### **Code Quality**

- **ESLint** - Linting with TypeScript rules
- **Prettier** - Code formatting
- **Strict TypeScript** - Explicit return types enforced

## Monorepo Structure

`samflix-monorepo/
 apps/
    samflix-frontend/    # Next.js web application
    samflix-backend/     # Express API server
    samflix-transcoder/  # Video processing service
 packages/
     prisma-client/       # Shared database client
     tsconfig/            # Shared TypeScript configs
     eslint-config/       # Shared ESLint rules
     prettier-config/     # Shared formatting rules`

## Key Features

- **Automated Media Management** - Scans local directories for movies/TV shows
- **Video Transcoding** - Converts media to web-optimized formats
- **Progress Tracking** - Resume playback across devices
- **Rich Metadata** - Fetches posters, descriptions from TMDB
- **Redis Caching** - Fast API responses
- **Secure Authentication** - Clerk-based user management
- **Responsive Design** - Works on all devices
- **CI/CD Pipeline** - Automated testing, building, and deployment

## Development

```bash

# Install dependencies

pnpm install

# Run frontend dev server

pnpm dev:frontend

# Run backend dev server

pnpm dev:backend

# Build all packages

pnpm build

# Lint all packages

pnpm lint
```

## Deployment

- **Automated CI/CD** via GitHub Actions
- **Docker containers** for consistent environments
- **Self-hosted** on homelab infrastructure
- **Zero-downtime deployments** with health checks

## License

ISC

---

**Built with ❤️ by Saurav Kumar**
