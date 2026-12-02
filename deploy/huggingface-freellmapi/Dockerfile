# Free 24/7 Cloud Hosting for tashfeenahmed/freellmapi on Hugging Face Spaces ($0/mo)
# 1. Create a new Space on https://huggingface.co/new-space -> SDK: Docker -> Blank -> Public
# 2. Upload this Dockerfile to the Space
# 3. Add Space Secrets:
#    - ENCRYPTION_KEY = (64-char hex string)
#    - HOST_BIND = 0.0.0.0
#    - PORT = 7860
# 4. Copy your Space URL (https://<your-user>-<space-name>.hf.space/v1) into Vercel's FREELLMAPI_BASE_URL!

FROM ghcr.io/tashfeenahmed/freellmapi:latest

ENV NODE_ENV=production
ENV PORT=7860
ENV HOST=0.0.0.0

EXPOSE 7860
