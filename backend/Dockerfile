# Stage 1: Build dependencies in a temporary builder image
FROM python:3.12-slim-bookworm AS builder-stage

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1

WORKDIR /app

# Install build dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    gcc \
    && rm -rf /var/lib/apt-get/lists/*

# Create and populate virtual environment
RUN python -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt gunicorn

# Stage 2: Create the final lean runtime image
FROM python:3.12-slim-bookworm AS production-stage

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    IN_DOCKER=1 \
    PATH="/opt/venv/bin:$PATH"

WORKDIR /app

# Copy virtual environment from builder stage
COPY --from=builder-stage /opt/venv /opt/venv

# Install minimal runtime OS dependencies (no compilers)
RUN apt-get update && apt-get install -y --no-install-recommends \
    postgresql-client \
    curl \
    && rm -rf /var/lib/apt-get/lists/*

# Create non-root user and group
RUN groupadd -g 10001 appgroup && \
    useradd -u 10001 -g appgroup -m -s /bin/bash appuser

# Copy application source code
COPY . .

# Pre-create folders and adjust permissions before volume definition
RUN mkdir -p /app/media /app/staticfiles && \
    chown -R appuser:appgroup /app && \
    chmod +x /app/docker-entrypoint.sh

# Declare volumes to inherit appuser ownership
VOLUME ["/app/media", "/app/staticfiles"]

# Switch to unprivileged user
USER appuser

EXPOSE 8000

# Container healthcheck targeting Django DB health view
HEALTHCHECK --interval=10s --timeout=5s --start-period=5s --retries=3 \
  CMD curl --fail http://localhost:8000/api/health/ || exit 1

ENTRYPOINT ["/app/docker-entrypoint.sh"]
CMD ["gunicorn", "config.wsgi:application", "--bind", "0.0.0.0:8000", "--workers", "3", "--timeout", "120"]
