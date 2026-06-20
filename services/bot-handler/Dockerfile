FROM python:3.12-slim AS base

WORKDIR /app

# Install uv for fast dependency installation
COPY --from=ghcr.io/astral-sh/uv:latest /uv /usr/local/bin/uv

# Install dependencies (build context is this service directory)
COPY requirements.txt /app/requirements.txt
RUN uv pip install --system --no-cache -r requirements.txt

# Copy application code + system prompt
COPY app/ /app/app/
COPY system-prompt.md /app/system-prompt.md

# Create non-root user for security
RUN adduser --disabled-password --no-create-home botuser
USER botuser

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --retries=3 --start-period=15s \
    CMD python -c "import httpx; httpx.get('http://localhost:8000/health').raise_for_status()"

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1"]
