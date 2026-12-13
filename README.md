# LinkTrack

A privacy-conscious URL shortener and click analytics MVP built with React, Vercel serverless functions, and Upstash Redis.

## Stack
- React + Vite + TypeScript dashboard
- Vercel serverless API routes
- Upstash Redis storage
- 302 redirects with approximate IP-based location analytics

## Setup
See [SETUP.md](./SETUP.md) for deployment and environment configuration.

## Important
This is an MVP scaffold, not a production-ready multi-user SaaS. Configure secrets in Vercel; never commit `.env` files. Location is approximate and depends on Vercel geolocation headers. No raw IP addresses are stored.
