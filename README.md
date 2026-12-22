# AI Video Studio Pro

A responsive Indonesian-first workspace for multi-provider AI video generation.

## Current build
- Responsive text-to-video workspace UI
- Prompt enhancement helper (local)
- Provider configuration status endpoint
- Server-side API key detection; secrets are never sent to the browser
- Request validation and safe refusal when no verified provider adapter is configured

## Environment variables
- `MAGIC_HOUR_API_KEY` (optional)
- `FAL_KEY` (optional)

Add secrets in Vercel Project → Settings → Environment Variables. Never commit secrets to Git.

## Important
The initial build does not claim to generate video until a provider adapter and valid account credentials are configured. Free tiers, trial credits, and model availability are controlled by each provider and can change. API keys cannot legitimately be generated on behalf of an account owner.

## Deploy
Connect this repository to Vercel. Framework preset: Other; output directory: leave blank. API routes are Vercel Node.js Functions.
